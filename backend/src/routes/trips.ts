import type { FastifyInstance } from "fastify";
import { db } from "../config/db.js";
import {
  tripPlanBodySchema,
  routeIdParamSchema,
  searchQuerySchema,
} from "../schemas/index.js";
import {
  planTrip,
  getRouteWithStops,
  searchRoutes,
} from "../services/routingEngine.js";
import { getRouteBusLocations } from "../config/redis.js";
import { parseLineStringWKT } from "../services/mapMatcher.js";

export async function tripsRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.post("/api/trips/plan", async (request, reply) => {
    const parsed = tripPlanBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: "Invalid request body",
        details: parsed.error.flatten(),
      });
    }

    const { originStopId, destinationStopId } = parsed.data;

    const [origin, destination] = await Promise.all([
      db("bus_stops").where("id", originStopId).first(),
      db("bus_stops").where("id", destinationStopId).first(),
    ]);

    if (!origin || !destination) {
      return reply.status(404).send({ error: "Origin or destination stop not found" });
    }

    const options = await planTrip(originStopId, destinationStopId);

    return {
      origin: { id: origin.id, name: origin.stop_name },
      destination: { id: destination.id, name: destination.stop_name },
      options,
      count: options.length,
    };
  });

  fastify.get("/api/routes", async (request) => {
    const parsed = searchQuerySchema.safeParse(request.query);
    if (parsed.success) {
      const routes = await searchRoutes(parsed.data.q);
      return { routes };
    }

    const routes = await db("routes").select(
      "id",
      "route_number",
      "route_name",
      "fare"
    );
    return { routes };
  });

  fastify.get("/api/routes/:routeId", async (request, reply) => {
    const parsed = routeIdParamSchema.safeParse(request.params);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Invalid route ID" });
    }

    const route = await getRouteWithStops(parsed.data.routeId);
    if (!route) {
      return reply.status(404).send({ error: "Route not found" });
    }

    const coordinates = parseLineStringWKT(route.polylineWkt);
    const url = new URL(request.url, "http://localhost");
    const filterBusType = url.searchParams.get("bus_type");
    
    const rawLiveBuses = await getRouteBusLocations(parsed.data.routeId);
    const liveBuses = filterBusType 
      ? rawLiveBuses.filter(bus => bus.busType === filterBusType)
      : rawLiveBuses;

    return {
      route: {
        id: route.id,
        route_number: route.route_number,
        route_name: route.route_name,
        fare: route.fare,
        coordinates,
        stops: route.stops,
      },
      liveBuses,
    };
  });

  fastify.get("/api/routes/:routeId/live", async (request, reply) => {
    const parsed = routeIdParamSchema.safeParse(request.params);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Invalid route ID" });
    }

    const url = new URL(request.url, "http://localhost");
    const filterBusType = url.searchParams.get("bus_type");

    const rawLiveBuses = await getRouteBusLocations(parsed.data.routeId);
    const liveBuses = filterBusType 
      ? rawLiveBuses.filter(bus => bus.busType === filterBusType)
      : rawLiveBuses;

    return { liveBuses, count: liveBuses.length };
  });

  fastify.get("/api/trips/active", async () => {
    const trips = await db("trips as t")
      .join("routes as r", "r.id", "t.route_id")
      .where("t.status", "active")
      .select(
        "t.id",
        "t.bus_number",
        "t.driver_id",
        "t.status",
        "r.id as route_id",
        "r.route_number",
        "r.route_name"
      );

    return { trips };
  });
}
