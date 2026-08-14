import type { FastifyInstance } from "fastify";
import type { WebSocket } from "ws";
import { db } from "../config/db.js";
import { getRouteBusLocations } from "../config/redis.js";
import { calculateETAs } from "../services/etaCalculator.js";
import { parseLineStringWKT } from "../services/mapMatcher.js";
import type { LiveBusUpdate } from "../types/index.js";

const POLL_INTERVAL_MS = 2000;
const clientsByRoute = new Map<number, Set<WebSocket>>();

export async function liveTrackingRoutes(
  fastify: FastifyInstance
): Promise<void> {
  fastify.get(
    "/ws/live-buses",
    { websocket: true },
    (socket, request) => {
      const url = new URL(request.url, "http://localhost");
      const routeId = Number(url.searchParams.get("route_id"));

      if (!routeId || Number.isNaN(routeId)) {
        socket.send(
          JSON.stringify({ type: "error", message: "route_id query param required" })
        );
        socket.close();
        return;
      }

      if (!clientsByRoute.has(routeId)) {
        clientsByRoute.set(routeId, new Set());
      }
      clientsByRoute.get(routeId)!.add(socket);

      socket.send(
        JSON.stringify({ type: "connected", routeId, timestamp: Date.now() })
      );

      socket.on("close", () => {
        clientsByRoute.get(routeId)?.delete(socket);
        if (clientsByRoute.get(routeId)?.size === 0) {
          clientsByRoute.delete(routeId);
        }
      });

      socket.on("error", () => {
        clientsByRoute.get(routeId)?.delete(socket);
      });
    }
  );

  setInterval(async () => {
    for (const [routeId, clients] of clientsByRoute) {
      if (clients.size === 0) continue;

      try {
        const updates = await buildLiveUpdates(routeId);
        const payload = JSON.stringify({
          type: "bus_update",
          routeId,
          buses: updates,
          timestamp: Date.now(),
        });

        for (const client of clients) {
          if (client.readyState === 1) {
            client.send(payload);
          }
        }
      } catch (error) {
        console.error(`WebSocket broadcast error for route ${routeId}:`, error);
      }
    }
  }, POLL_INTERVAL_MS);
}

async function buildLiveUpdates(routeId: number): Promise<LiveBusUpdate[]> {
  const route = await db("routes").where("id", routeId).first();
  if (!route) return [];

  const polylineResult = await db.raw(
    `SELECT ST_AsText(polyline_path) as wkt FROM routes WHERE id = ?`,
    [routeId]
  );
  const coordinates = parseLineStringWKT(polylineResult.rows[0]?.wkt ?? "");

  const routeStops = await db("route_stops as rs")
    .join("bus_stops as bs", "bs.id", "rs.stop_id")
    .where("rs.route_id", routeId)
    .select(
      "bs.id as stop_id",
      "bs.stop_name",
      "rs.stop_sequence",
      db.raw("ST_Y(bs.geom) as lat"),
      db.raw("ST_X(bs.geom) as lng")
    )
    .orderBy("rs.stop_sequence");

  const locations = await getRouteBusLocations(routeId);
  const updates: LiveBusUpdate[] = [];

  for (const loc of locations) {
    const etas = calculateETAs(
      coordinates,
      routeStops.map((s: any) => ({
        stopId: s.stop_id,
        stopName: s.stop_name,
        lat: Number(s.lat),
        lng: Number(s.lng),
        stopSequence: s.stop_sequence,
      })),
      loc.progress
    );

    updates.push({
      tripId: loc.tripId,
      busNumber: loc.busNumber,
      routeId: loc.routeId,
      routeNumber: route.route_number,
      busType: loc.busType || "unknown",
      lat: loc.lat,
      lng: loc.lng,
      bearing: loc.bearing,
      speed: loc.speed,
      progress: loc.progress,
      timestamp: loc.timestamp,
      etas,
    });
  }

  return updates;
}
