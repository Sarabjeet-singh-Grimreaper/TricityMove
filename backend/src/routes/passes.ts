import type { FastifyInstance } from "fastify";
import { db } from "../config/db.js";
import { purchasePassBodySchema } from "../schemas/index.js";
import { randomBytes } from "crypto";

const PASS_PRICES = {
  daily: 50,
  weekly: 250,
  monthly: 800,
} as const;

const PASS_DURATIONS_MS = {
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
  monthly: 30 * 24 * 60 * 60 * 1000,
} as const;

function generatePassCode(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = randomBytes(4).toString("hex").toUpperCase();
  return `CTU-${timestamp}-${random}`;
}

export async function passesRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get("/api/passes/types", async () => {
    return {
      passTypes: [
        {
          type: "daily",
          name: "Daily Pass",
          amount: PASS_PRICES.daily,
          description: "Unlimited rides for 24 hours",
        },
        {
          type: "weekly",
          name: "Weekly Pass",
          amount: PASS_PRICES.weekly,
          description: "Unlimited rides for 7 days",
        },
        {
          type: "monthly",
          name: "Monthly Pass",
          amount: PASS_PRICES.monthly,
          description: "Unlimited rides for 30 days",
        },
      ],
    };
  });

  fastify.post("/api/passes/purchase", async (request, reply) => {
    const parsed = purchasePassBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: "Invalid request body",
        details: parsed.error.flatten(),
      });
    }

    const { passType } = parsed.data;
    const now = new Date();
    const validUntil = new Date(now.getTime() + PASS_DURATIONS_MS[passType]);
    const passCode = generatePassCode();

    const [pass] = await db("passes")
      .insert({
        pass_code: passCode,
        pass_type: passType,
        amount: PASS_PRICES[passType],
        valid_from: now,
        valid_until: validUntil,
        is_active: true,
      })
      .returning("*");

    return {
      pass: {
        id: pass.id,
        passCode: pass.pass_code,
        passType: pass.pass_type,
        amount: Number(pass.amount),
        validFrom: pass.valid_from,
        validUntil: pass.valid_until,
        isActive: pass.is_active,
      },
    };
  });

  fastify.get("/api/passes/:code/verify", async (request, reply) => {
    const { code } = request.params as { code: string };

    const pass = await db("passes").where("pass_code", code).first();
    if (!pass) {
      return reply.status(404).send({ error: "Pass not found", valid: false });
    }

    const now = new Date();
    const isValid =
      pass.is_active &&
      new Date(pass.valid_from) <= now &&
      new Date(pass.valid_until) >= now;

    return {
      valid: isValid,
      pass: {
        passCode: pass.pass_code,
        passType: pass.pass_type,
        amount: Number(pass.amount),
        validFrom: pass.valid_from,
        validUntil: pass.valid_until,
        serverTime: now.toISOString(),
      },
    };
  });
}
