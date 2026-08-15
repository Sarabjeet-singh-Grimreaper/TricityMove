import dotenv from "dotenv";
import { transit_realtime } from "gtfs-realtime-bindings";
import { db } from "../config/db.js";
import { redis, setBusLocation } from "../config/redis.js";
import { calculateETAs } from "../services/etaCalculator.js";
import { parseLineStringWKT, snapToRoute } from "../services/mapMatcher.js";

dotenv.config();

const GTFS_REALTIME_URL = process.env.GTFS_REALTIME_URL ?? "";
const POLL_INTERVAL_MS = Number(process.env.GTFS_POLL_INTERVAL_MS ?? 15000);

if (process.env.NODE_ENV === "production" && !GTFS_REALTIME_URL) {
  console.error("FATAL: GTFS_REALTIME_URL is required in production environment.");
  process.exit(1);
}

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

async function updateFeedHealth(stats: {
  success: boolean;
  entityCount: number;
  vehicleCount: number;
  processedCount: number;
  unmatchedCount: number;
  lastValidPositionAt: string | null;
  lastError: string | null;
}) {
  try {
    const payload = {
      source: "ctu",
      last_fetch_at: new Date().toISOString(),
      last_success_at: stats.success ? new Date().toISOString() : undefined,
      last_valid_position_at: stats.lastValidPositionAt,
      last_entity_count: stats.entityCount,
      last_vehicle_count: stats.vehicleCount,
      processed_vehicle_count: stats.processedCount,
      unmatched_vehicle_count: stats.unmatchedCount,
      last_error: stats.lastError,
      status: stats.success ? "healthy" : "error",
    };
    await redis.set("gps_feed_health:ctu", JSON.stringify(payload));
  } catch (err) {
    console.error("Failed to write feed health status to Redis", err);
  }
}

async function processFeed() {
  if (!GTFS_REALTIME_URL) {
    console.warn("GTFS_REALTIME_URL is not configured. Poller idle.");
    return;
  }

  let entityCount = 0;
  let vehicleCount = 0;
  let processedCount = 0;
  let unmatchedCount = 0;
  let lastValidPositionAt: string | null = null;

  try {
    console.log(`Ingesting GTFS-RT feed from: ${GTFS_REALTIME_URL}`);
    const res = await fetch(GTFS_REALTIME_URL);
    if (!res.ok) {
      throw new Error(`HTTP fetch error: ${res.status} ${res.statusText}`);
    }

    const buffer = await res.arrayBuffer();
    const feed = transit_realtime.FeedMessage.decode(new Uint8Array(buffer));
    entityCount = feed.entity.length;

    for (const entity of feed.entity) {
      if (entity.vehicle) {
        vehicleCount++;
        const { vehicle, position, timestamp, trip } = entity.vehicle;
        if (!position || !vehicle) continue;

        const vehicleCode = vehicle.label || vehicle.id || "";
        const lat = position.latitude;
        const lng = position.longitude;
        const bearing = position.bearing ?? 0;
        const speed = position.speed ?? 0;
        const speedKmh = Math.round(speed * 3.6);

        // Find active trip using GTFS string ID or fallbacks
        let activeTrip = null;
        if (trip && trip.tripId) {
          activeTrip = await db("trips").where("gtfs_trip_id", trip.tripId).first();
          if (!activeTrip && !isNaN(Number(trip.tripId))) {
            activeTrip = await db("trips").where("id", Number(trip.tripId)).first();
          }
        }

        if (!activeTrip) {
          activeTrip = await db("trips")
            .where("bus_number", vehicleCode)
            .andWhere("status", "active")
            .first();
        }

        if (!activeTrip) {
          unmatchedCount++;
          continue;
        }

        const routeDetails = await getRouteDetails(activeTrip.route_id);
        if (!routeDetails || routeDetails.stops.length === 0) {
          unmatchedCount++;
          continue;
        }

        const coordinates = parseLineStringWKT(routeDetails.polylineWkt);
        if (coordinates.length < 2) {
          unmatchedCount++;
          continue;
        }

        // Map Match the GPS coordinate to get actual progress fraction and route distance
        const match = snapToRoute({ lat, lng }, coordinates);

        // Reject coordinates that snap too far off-route (e.g. > 500 meters)
        if (match.distanceKm > 0.5) {
          console.warn(`Vehicle ${vehicleCode} snaps too far off-route (${match.distanceKm.toFixed(2)} km). Ignoring.`);
          unmatchedCount++;
          continue;
        }

        processedCount++;
        const progress = match.progress;
        const etas = calculateETAs(coordinates, routeDetails.stops, progress);

        const etaMap: Record<number, number> = {};
        for (const eta of etas) {
          etaMap[eta.stopId] = eta.etaMinutes;
        }

        const ts = timestamp ? Number(timestamp) * 1000 : Date.now();
        lastValidPositionAt = new Date(ts).toISOString();

        // Query database to lookup vehicle registry details (AC/non-AC status)
        const matchedVehicle = await db("vehicles")
          .where("official_vehicle_code", vehicleCode.replace(/-/g, ""))
          .orWhere("gtfs_vehicle_id", vehicle.id)
          .first();

        const busType = matchedVehicle?.bus_type ?? "unknown";

        // 1. Write telemetry cache to Redis
        await setBusLocation({
          busNumber: activeTrip.bus_number,
          busType,
          routeId: activeTrip.route_id,
          tripId: activeTrip.id,
          lat,
          lng,
          bearing,
          speed: speedKmh,
          progress,
          timestamp: ts,
          eta: etaMap,
          source: "gtfs_rt",
          dataStatus: "live",
          confidence: 0.95,
          recordedAt: ts,
          receivedAt: Date.now(),
        });

        // 2. Insert into PostgreSQL positions table if not duplicated
        if (matchedVehicle) {
          // Check for duplicate recorded_at timestamp to ensure idempotency
          const lastPosition = await db("vehicle_positions")
            .where("vehicle_id", matchedVehicle.id)
            .orderBy("recorded_at", "desc")
            .first();

          if (lastPosition && new Date(lastPosition.recorded_at).getTime() === ts) {
            continue;
          }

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

    await updateFeedHealth({
      success: true,
      entityCount,
      vehicleCount,
      processedCount,
      unmatchedCount,
      lastValidPositionAt,
      lastError: null,
    });
    console.log(`Successfully ingested and processed feed updates.`);
  } catch (error: any) {
    console.error("GTFS Ingestion cycle error:", error);
    await updateFeedHealth({
      success: false,
      entityCount,
      vehicleCount,
      processedCount,
      unmatchedCount,
      lastValidPositionAt,
      lastError: error.message || String(error),
    });
  }
}

let processing = false;

async function runOnce() {
  if (processing) return;
  processing = true;
  try {
    await processFeed();
  } catch (err) {
    console.error("Unhanded poller error:", err);
  } finally {
    processing = false;
  }
}

async function start() {
  await redis.connect();
  console.log(`Starting GTFS-RT ingestion worker loop polling every ${POLL_INTERVAL_MS}ms...`);
  
  async function loop() {
    await runOnce();
    setTimeout(loop, POLL_INTERVAL_MS);
  }
  loop();
}

start().catch(console.error);
