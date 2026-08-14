import type { FastifyInstance } from "fastify";
import { db } from "../config/db.js";
import { nearbyStopsQuerySchema, searchQuerySchema } from "../schemas/index.js";
import type { NearbyStopResult } from "../types/index.js";
import { getRouteBusLocations } from "../config/redis.js";

export async function stopsRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get("/api/stops/nearby", async (request, reply) => {
    const parsed = nearbyStopsQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.status(400).send({
        error: "Invalid query parameters",
        details: parsed.error.flatten(),
      });
    }

    const { lat, lng, radius } = parsed.data;

    const result = await db.raw(
      `
      SELECT
        id,
        stop_name,
        sector_code,
        name_en,
        name_hi,
        name_pa,
        direction,
        shelter_available,
        accessible,
        landmark_description,
        verified_at,
        ST_Y(geom) as lat,
        ST_X(geom) as lng,
        ST_Distance(
          geom::geography,
          ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography
        ) as distance_meters
      FROM bus_stops
      WHERE ST_DWithin(
        geom::geography,
        ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography,
        ?
      )
      ORDER BY distance_meters ASC
      LIMIT 50
      `,
      [lng, lat, lng, lat, radius]
    );

    const stops = result.rows.map((row: Record<string, unknown>) => ({
      id: row.id as number,
      stop_name: row.stop_name as string,
      sector_code: row.sector_code as string,
      name_en: row.name_en as string,
      name_hi: row.name_hi as string,
      name_pa: row.name_pa as string,
      direction: row.direction as string,
      shelter_available: Boolean(row.shelter_available),
      accessible: Boolean(row.accessible),
      landmark_description: row.landmark_description as string,
      verified_at: row.verified_at,
      lat: Number(row.lat),
      lng: Number(row.lng),
      distance_meters: Math.round(Number(row.distance_meters)),
    }));

    return { stops, count: stops.length };
  });

  fastify.get("/api/stops", async (request, reply) => {
    const parsed = searchQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Query parameter 'q' is required" });
    }

    const pattern = `%${parsed.data.q}%`;
    const stops = await db("bus_stops")
      .where("stop_name", "ilike", pattern)
      .orWhere("sector_code", "ilike", pattern)
      .select(
        "id",
        "stop_name",
        "sector_code",
        "name_en",
        "name_hi",
        "name_pa",
        "direction",
        "shelter_available",
        "accessible",
        "landmark_description",
        "verified_at",
        db.raw("ST_Y(geom) as lat"),
        db.raw("ST_X(geom) as lng")
      )
      .limit(30);

    return { stops };
  });

  fastify.get("/api/stops/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const stop = await db("bus_stops")
      .where("id", Number(id))
      .select(
        "id",
        "stop_name",
        "sector_code",
        "name_en",
        "name_hi",
        "name_pa",
        "direction",
        "shelter_available",
        "accessible",
        "landmark_description",
        "verified_at",
        db.raw("ST_Y(geom) as lat"),
        db.raw("ST_X(geom) as lng")
      )
      .first();

    if (!stop) {
      return reply.status(404).send({ error: "Stop not found" });
    }

    return { stop };
  });

  fastify.get("/api/stops/:id/arrivals", async (request, reply) => {
    const { id } = request.params as { id: string };
    const stop = await db("bus_stops")
      .where("id", Number(id))
      .select(
        "id",
        "stop_name",
        "sector_code",
        "name_en",
        "name_hi",
        "name_pa",
        "direction",
        "shelter_available",
        "accessible",
        "landmark_description",
        "verified_at",
        db.raw("ST_Y(geom) as lat"),
        db.raw("ST_X(geom) as lng")
      )
      .first();

    if (!stop) {
      return reply.status(404).send({ error: "Stop not found" });
    }

    const routesServingStop = await db("route_stops as rs")
      .join("routes as r", "r.id", "rs.route_id")
      .where("rs.stop_id", stop.id)
      .select("r.id as route_id", "r.route_number", "r.route_name");

    const url = new URL(request.url, "http://localhost");
    const filterBusType = url.searchParams.get("bus_type"); // "ac", "non_ac" or null

    const arrivals: any[] = [];

    for (const r of routesServingStop) {
      const liveBuses = await getRouteBusLocations(r.route_id);
      let liveFound = false;

      for (const bus of liveBuses) {
        if (filterBusType && bus.busType !== filterBusType) {
          continue;
        }

        if (bus.eta && bus.eta[stop.id] !== undefined) {
          liveFound = true;
          const etaMinutes = bus.eta[stop.id];
          const ageSeconds = Math.round((Date.now() - bus.timestamp) / 1000);

          let confidence = 0.95;
          let status = "live";
          let basis = "gps_prediction";

          if (ageSeconds < 90) {
            status = "live";
            confidence = 0.91;
          } else if (ageSeconds < 300) {
            status = "recently_updated";
            confidence = 0.75;
          } else if (ageSeconds < 900) {
            status = "stale";
            confidence = 0.40;
            basis = "gps_prediction";
          } else {
            status = "schedule";
            confidence = 0.50;
            basis = "schedule";
          }

          arrivals.push({
            route_id: r.route_id,
            route_number: r.route_number,
            destination: r.route_name.split(" → ").pop() || r.route_name,
            vehicle_id: bus.busNumber,
            bus_type: bus.busType || "unknown",
            eta_seconds: etaMinutes * 60,
            confidence,
            status,
            basis,
            age_seconds: ageSeconds,
          });
        }
      }

      if (!liveFound) {
        arrivals.push({
          route_id: r.route_id,
          route_number: r.route_number,
          destination: r.route_name.split(" → ").pop() || r.route_name,
          vehicle_id: null,
          bus_type: filterBusType || "unknown",
          eta_seconds: null,
          confidence: 0.0,
          status: "unavailable",
          basis: "schedule",
          age_seconds: null,
        });
      }
    }

    return {
      stop,
      arrivals,
      last_updated: new Date().toISOString(),
    };
  });
}

