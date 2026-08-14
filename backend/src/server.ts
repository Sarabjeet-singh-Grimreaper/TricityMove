import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import Fastify from "fastify";
import cors from "@fastify/cors";
import websocket from "@fastify/websocket";
import { checkDatabaseConnection, ensurePostGIS } from "./config/db.js";
import { checkRedisConnection, redis } from "./config/redis.js";
import { stopsRoutes } from "./routes/stops.js";
import { tripsRoutes } from "./routes/trips.js";
import { passesRoutes } from "./routes/passes.js";
import { alertsRoutes } from "./routes/alerts.js";
import { feedbackRoutes } from "./routes/feedback.js";
import { liveTrackingRoutes } from "./websockets/liveTrackingServer.js";

dotenv.config();

const PORT = Number(process.env.PORT ?? 3001);
const HOST = process.env.HOST ?? "0.0.0.0";

async function buildServer() {
  const fastify = Fastify({
    logger: process.env.NODE_ENV !== "test",
  });

  await fastify.register(cors, {
    origin: process.env.CORS_ORIGIN ?? "*",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  });

  await fastify.register(websocket);

  fastify.get("/api/health", async () => {
    const dbOk = await checkDatabaseConnection();
    const redisOk = await checkRedisConnection();
    
    let gpsFeedStatus = "not_configured";
    let lastVehicleUpdateSeconds: number | null = null;
    
    if (redisOk) {
      try {
        const feedHealthData = await redis.get("gps_feed_health:ctu");
        if (feedHealthData) {
          const feedHealth = JSON.parse(feedHealthData);
          gpsFeedStatus = feedHealth.status;
          if (feedHealth.last_success_at) {
            lastVehicleUpdateSeconds = Math.round((Date.now() - new Date(feedHealth.last_success_at).getTime()) / 1000);
          }
        }
      } catch (err) {
        gpsFeedStatus = "error";
      }
    }

    const isDegraded = !dbOk || !redisOk || gpsFeedStatus === "error";
    return {
      status: isDegraded ? "degraded" : "healthy",
      version: "1.0.0",
      timestamp: new Date().toISOString(),
      services: {
        database: dbOk ? "connected" : "disconnected",
        redis: redisOk ? "connected" : "disconnected",
      },
      gps_feed: gpsFeedStatus,
      last_gps_update_seconds: lastVehicleUpdateSeconds,
      data_mode: process.env.ALLOW_MOCK_DATA === "true" ? "simulated" : "official_live",
      environment: process.env.NODE_ENV ?? "development",
      allowMockData: process.env.ALLOW_MOCK_DATA === "true",
    };
  });

  fastify.get("/", async (request, reply) => {
    const htmlPath = path.join(process.cwd(), "public", "index.html");
    const html = fs.readFileSync(htmlPath, "utf-8");
    return reply.type("text/html").send(html);
  });

  await fastify.register(stopsRoutes);
  await fastify.register(tripsRoutes);
  await fastify.register(passesRoutes);
  await fastify.register(alertsRoutes);
  await fastify.register(feedbackRoutes);
  await fastify.register(liveTrackingRoutes);


  return fastify;
}

async function start() {
  try {
    await ensurePostGIS();

    const dbOk = await checkDatabaseConnection();
    if (!dbOk) {
      console.warn("Warning: Database not connected. Some endpoints will fail.");
    }

    const server = await buildServer();
    await server.listen({ port: PORT, host: HOST });
    console.log(`Tricity Bus API running at http://${HOST}:${PORT}`);
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

start();
