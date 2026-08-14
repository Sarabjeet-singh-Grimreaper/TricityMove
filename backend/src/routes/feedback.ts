import type { FastifyInstance } from "fastify";
import { db } from "../config/db.js";
import { feedbackBodySchema } from "../schemas/index.js";

export async function feedbackRoutes(fastify: FastifyInstance): Promise<void> {
  // Public Endpoint: Submit feedback report
  fastify.post("/api/feedback", async (request, reply) => {
    const parsed = feedbackBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: "Invalid request body",
        details: parsed.error.flatten(),
      });
    }

    const { category, routeId, stopId, description, photoUrl } = parsed.data;

    // Check stop or route validity if provided
    if (stopId) {
      const stopExists = await db("bus_stops").where("id", stopId).first();
      if (!stopExists) {
        return reply.status(404).send({ error: `Stop ID ${stopId} not found` });
      }
    }

    if (routeId) {
      const routeExists = await db("routes").where("id", routeId).first();
      if (!routeExists) {
        return reply.status(404).send({ error: `Route ID ${routeId} not found` });
      }
    }

    const [inserted] = await db("feedback_reports")
      .insert({
        category,
        route_id: routeId || null,
        stop_id: stopId || null,
        description,
        photo_url: photoUrl || null,
        status: "pending",
        submitted_at: new Date(),
      })
      .returning("*");

    return reply.status(201).send({
      message: "Feedback submitted successfully",
      report: {
        id: inserted.id,
        category: inserted.category,
        route_id: inserted.route_id,
        stop_id: inserted.stop_id,
        description: inserted.description,
        photo_url: inserted.photo_url,
        status: inserted.status,
        submitted_at: inserted.submitted_at,
      },
    });
  });

  // Admin Endpoint: List feedback reports
  fastify.get("/api/admin/feedback", async (request, reply) => {
    const reports = await db("feedback_reports")
      .orderBy("submitted_at", "desc")
      .limit(100);

    return { reports, count: reports.length };
  });
}
