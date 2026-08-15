import type { FastifyInstance } from "fastify";
import { db } from "../config/db.js";
import { alertQuerySchema } from "../schemas/index.js";

export async function alertsRoutes(fastify: FastifyInstance): Promise<void> {
  // Public Endpoint: List active service alerts
  fastify.get("/api/alerts", async (request, reply) => {
    const parsed = alertQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.status(400).send({
        error: "Invalid query parameters",
        details: parsed.error.flatten(),
      });
    }

    const { routeId, stopId, active } = parsed.data;

    let query = db("service_alerts");

    if (active === undefined || active === true) {
      const now = new Date();
      query = query
        .where("start_time", "<=", now)
        .andWhere((builder: any) => {
          builder.whereNull("end_time").orWhere("end_time", ">", now);
        })
        .where("status", "published");
    }

    const alerts = await query;

    // Filter programmatically due to jsonb structure of affected_routes and affected_stops
    const filteredAlerts = alerts.filter((alert: any) => {
      let matchesRoute = true;
      let matchesStop = true;

      if (routeId !== undefined) {
        let routes: number[] = [];
        try {
          routes = typeof alert.affected_routes === "string"
            ? JSON.parse(alert.affected_routes)
            : alert.affected_routes || [];
        } catch (e) {
          routes = alert.affected_routes || [];
        }
        matchesRoute = routes.includes(routeId);
      }

      if (stopId !== undefined) {
        let stops: number[] = [];
        try {
          stops = typeof alert.affected_stops === "string"
            ? JSON.parse(alert.affected_stops)
            : alert.affected_stops || [];
        } catch (e) {
          stops = alert.affected_stops || [];
        }
        matchesStop = stops.includes(stopId);
      }

      return matchesRoute && matchesStop;
    });

    // Parse JSON strings back to JSON objects for localized clients
    const parsedAlerts = filteredAlerts.map((alert: any) => {
      const isDemo = (process.env.DATA_MODE ?? "demo") === "demo";
      return {
        ...alert,
        title: typeof alert.title === "string" ? JSON.parse(alert.title) : alert.title,
        description: typeof alert.description === "string" ? JSON.parse(alert.description) : alert.description,
        affected_routes: typeof alert.affected_routes === "string" ? JSON.parse(alert.affected_routes) : alert.affected_routes,
        affected_stops: typeof alert.affected_stops === "string" ? JSON.parse(alert.affected_stops) : alert.affected_stops,
        verification_state: isDemo ? "unverified" : "verified",
        demo_live_status: isDemo ? "demo" : "live",
      };
    });

    return { alerts: parsedAlerts, count: parsedAlerts.length };
  });

  // Admin Endpoint: Create service alert
  fastify.post("/api/admin/alerts", async (request, reply) => {
    const { severity, title, description, affected_routes, affected_stops, start_time, end_time } = request.body as any;

    if (!title || !description || !severity) {
      return reply.status(400).send({ error: "Missing required fields: title, description, severity" });
    }

    const [newAlert] = await db("service_alerts")
      .insert({
        severity,
        title: typeof title === "object" ? JSON.stringify(title) : title,
        description: typeof description === "object" ? JSON.stringify(description) : description,
        affected_routes: Array.isArray(affected_routes) ? JSON.stringify(affected_routes) : affected_routes || "[]",
        affected_stops: Array.isArray(affected_stops) ? JSON.stringify(affected_stops) : affected_stops || "[]",
        start_time: start_time ? new Date(start_time) : new Date(),
        end_time: end_time ? new Date(end_time) : null,
        status: "published",
        source: "admin",
      })
      .returning("*");

    return {
      message: "Alert created successfully",
      alert: {
        ...newAlert,
        title: typeof newAlert.title === "string" ? JSON.parse(newAlert.title) : newAlert.title,
        description: typeof newAlert.description === "string" ? JSON.parse(newAlert.description) : newAlert.description,
        affected_routes: typeof newAlert.affected_routes === "string" ? JSON.parse(newAlert.affected_routes) : newAlert.affected_routes,
        affected_stops: typeof newAlert.affected_stops === "string" ? JSON.parse(newAlert.affected_stops) : newAlert.affected_stops,
      },
    };
  });
}
