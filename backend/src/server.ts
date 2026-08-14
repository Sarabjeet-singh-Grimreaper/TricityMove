import dotenv from "dotenv";
import Fastify from "fastify";
import cors from "@fastify/cors";
import websocket from "@fastify/websocket";
import { checkDatabaseConnection, ensurePostGIS } from "./config/db.js";
import { checkRedisConnection } from "./config/redis.js";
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

  fastify.get("/health", async () => ({
    status: "ok",
    timestamp: new Date().toISOString(),
    services: {
      database: await checkDatabaseConnection(),
      redis: await checkRedisConnection(),
    },
  }));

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
