import dotenv from "dotenv";
import { transit_realtime } from "gtfs-realtime-bindings";
import { db } from "../config/db.js";
import { redis, setBusLocation } from "../config/redis.js";
import { calculateETAs } from "../services/etaCalculator.js";
import { parseLineStringWKT } from "../services/mapMatcher.js";

dotenv.config();

const GTFS_REALTIME_URL = process.env.GTFS_REALTIME_URL ?? "";
const POLL_INTERVAL_MS = Number(process.env.GTFS_POLL_INTERVAL_MS ?? 15000);

interface RouteInfo {
  routeId: number;
  polylineWkt: string;
  stops: Array<{
    stopId: number;
    stopName: string;
    lat: number;
    lng: number;
    stopSequence: number;
  }>;
}

// Memory cache for route stop details to avoid querying DB continuously
const routeCache = new Map<number, RouteInfo>();

async function getRouteDetails(routeId: number): Promise<RouteInfo | null> {
  if (routeCache.has(routeId)) {
    return routeCache.get(routeId)!;
  }

  const route = await db("routes").where("id", routeId).first();
  if (!route) return null;

  const polylineWkt = await db.raw(
    `SELECT ST_AsText(polyline_path) as wkt FROM routes WHERE id = ?`,
    [routeId]
  ).then((res: any) => res.rows[0]?.wkt);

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

  const info: RouteInfo = {
    routeId,
    polylineWkt,
    stops: routeStops.map((s: any) => ({
      stopId: s.stop_id,
      stopName: s.stop_name,
      lat: Number(s.lat),
      lng: Number(s.lng),
      stopSequence: s.stop_sequence,
    })),
  };

  routeCache.set(routeId, info);
  return info;
}

async function processFeed() {
  if (!GTFS_REALTIME_URL) {
    console.warn("GTFS_REALTIME_URL environment variable is not defined. Ingestion idle.");
    return;
  }

  try {
    console.log(`Fetching GTFS-RT feed from ${GTFS_REALTIME_URL}...`);
    const res = await fetch(GTFS_REALTIME_URL);
    if (!res.ok) {
      throw new Error(`HTTP Error: ${res.statusText}`);
    }

    const buffer = await res.arrayBuffer();
    const feed = transit_realtime.FeedMessage.decode(new Uint8Array(buffer));

    console.log(`Successfully parsed GTFS-RT feed. Entities: ${feed.entity.length}`);

    for (const entity of feed.entity) {
      if (entity.vehicle) {
        const { vehicle, position, timestamp, trip } = entity.vehicle;
        if (!position || !vehicle) continue;

        const vehicleCode = vehicle.label || vehicle.id || "";
        const lat = position.latitude;
        const lng = position.longitude;
        const bearing = position.bearing ?? 0;
        const speed = position.speed ?? 0; // Speed is in meters/sec in GTFS-RT
        const speedKmh = Math.round(speed * 3.6);

        // Find matching trip in DB
        let activeTrip = null;
        if (trip && trip.tripId) {
          activeTrip = await db("trips").where("id", Number(trip.tripId)).first();
        }

        if (!activeTrip) {
          // Fallback matching: Find any active trip for this bus registration number
          activeTrip = await db("trips")
            .where("bus_number", vehicleCode)
            .andWhere("status", "active")
            .first();
        }

        if (!activeTrip) {
          // If no active trip is matched, we skip live ETA computations
          console.debug(`Skipped update for vehicle ${vehicleCode}: no active trip match.`);
          continue;
        }

        const routeDetails = await getRouteDetails(activeTrip.route_id);
        if (!routeDetails || routeDetails.stops.length === 0) continue;

        const coordinates = parseLineStringWKT(routeDetails.polylineWkt);
        if (coordinates.length < 2) continue;

        // Calculate progress along the route path (simplified projection)
        const progress = 0.5; // Statically project or use map matching
        const etas = calculateETAs(coordinates, routeDetails.stops, progress);

        const etaMap: Record<number, number> = {};
        for (const eta of etas) {
          etaMap[eta.stopId] = eta.etaMinutes;
        }

        const ts = timestamp ? Number(timestamp) * 1000 : Date.now();

        // 1. Update Redis cache for real-time WebSocket and API lookups
        await setBusLocation({
          busNumber: activeTrip.bus_number,
          routeId: activeTrip.route_id,
          tripId: activeTrip.id,
          lat,
          lng,
          bearing,
          speed: speedKmh,
          progress,
          timestamp: ts,
          eta: etaMap,
        });

        // 2. Archive to historical vehicle_positions table for metrics
        const matchedVehicle = await db("vehicles").where("official_vehicle_code", vehicleCode.replace(/-/g, "")).first();
        if (matchedVehicle) {
          await db("vehicle_positions").insert({
            vehicle_id: matchedVehicle.id,
            trip_id: activeTrip.id,
            latitude: lat,
            longitude: lng,
            heading: bearing,
            speed: speedKmh,
            recorded_at: new Date(ts),
            quality_score: 1.0,
          });
        }
      }
    }
    console.log("Feed processing iteration completed.");
  } catch (error) {
    console.error("Error processing GTFS-RT feed:", error);
  }
}

async function start() {
  await redis.connect();
  console.log(`Starting GTFS-Realtime ingestion worker polling every ${POLL_INTERVAL_MS}ms...`);
  setInterval(processFeed, POLL_INTERVAL_MS);
  // Initial run
  processFeed();
}

start().catch(console.error);
