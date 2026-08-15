import dotenv from "dotenv";
import { db } from "../config/db.js";
import { redis, setBusLocation } from "../config/redis.js";
import { parseLineStringWKT, interpolateAlongPath } from "../services/mapMatcher.js";
import { calculateETAs } from "../services/etaCalculator.js";

dotenv.config();

const UPDATE_INTERVAL_MS = 3000;
const SPEED_KMH = 22 + Math.random() * 8;

interface ActiveTrip {
  tripId: number;
  routeId: number;
  busNumber: string;
  busType: "ac" | "non_ac" | "unknown";
  coordinates: Array<{ lat: number; lng: number }>;
  progress: number;
  direction: 1 | -1;
  routeStops: Array<{
    stopId: number;
    stopName: string;
    lat: number;
    lng: number;
    stopSequence: number;
  }>;
}

async function loadActiveTrips(): Promise<ActiveTrip[]> {
  const trips = await db("trips as t")
    .join("routes as r", "r.id", "t.route_id")
    .leftJoin("vehicles as v", "v.official_vehicle_code", db.raw("REPLACE(t.bus_number, '-', '')"))
    .where("t.status", "active")
    .select(
      "t.id as trip_id",
      "t.bus_number",
      "t.route_id",
      db.raw("COALESCE(v.bus_type, 'unknown') as bus_type"),
      db.raw("ST_AsText(r.polyline_path) as polyline_wkt")
    );

  const activeTrips: ActiveTrip[] = [];

  for (const trip of trips) {
    const coordinates = parseLineStringWKT(trip.polyline_wkt);
    if (coordinates.length < 2) continue;

    const routeStops = await db("route_stops as rs")
      .join("bus_stops as bs", "bs.id", "rs.stop_id")
      .where("rs.route_id", trip.route_id)
      .select(
        "bs.id as stop_id",
        "bs.stop_name",
        "rs.stop_sequence",
        db.raw("ST_Y(bs.geom) as lat"),
        db.raw("ST_X(bs.geom) as lng")
      )
      .orderBy("rs.stop_sequence");

    activeTrips.push({
      tripId: trip.trip_id,
      routeId: trip.route_id,
      busNumber: trip.bus_number,
      busType: trip.bus_type,
      coordinates,
      progress: Math.random() * 0.8,
      direction: 1,
      routeStops: routeStops.map((s: any) => ({
        stopId: s.stop_id,
        stopName: s.stop_name,
        lat: Number(s.lat),
        lng: Number(s.lng),
        stopSequence: s.stop_sequence,
      })),
    });
  }

  return activeTrips;
}

function calculateProgressIncrement(
  coordinates: Array<{ lat: number; lng: number }>,
  speedKmh: number,
  intervalMs: number
): number {
  let totalKm = 0;
  for (let i = 0; i < coordinates.length - 1; i++) {
    const dx = coordinates[i + 1].lat - coordinates[i].lat;
    const dy = coordinates[i + 1].lng - coordinates[i].lng;
    totalKm += Math.sqrt(dx * dx + dy * dy) * 111;
  }
  if (totalKm === 0) return 0.01;

  const distanceKm = (speedKmh * intervalMs) / (3600 * 1000);
  return distanceKm / totalKm;
}

async function simulate(): Promise<void> {
  console.log("Starting bus simulation engine...");
  if ((process.env.DATA_MODE ?? "demo") !== "demo") {
    console.log("DATA_MODE is not set to 'demo'. Exiting simulator.");
    process.exit(0);
  }

  await redis.connect();
  const activeTrips = await loadActiveTrips();
  console.log(`Loaded ${activeTrips.length} active trips`);

  if (activeTrips.length === 0) {
    console.warn("No active trips found. Run migrations and seeds first.");
    process.exit(1);
  }

  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try {
      for (const trip of activeTrips) {
        // Individual randomized speed per bus (18 - 36 KMH)
        const speed = (trip as any).speedKmh || (18 + Math.random() * 18);
        if (!(trip as any).speedKmh) {
          (trip as any).speedKmh = speed;
        }

        const increment = calculateProgressIncrement(
          trip.coordinates,
          speed,
          UPDATE_INTERVAL_MS
        );

        trip.progress += increment * trip.direction;

        if (trip.progress >= 1) {
          trip.progress = 1;
          trip.direction = -1;
        } else if (trip.progress <= 0) {
          trip.progress = 0;
          trip.direction = 1;
        }

        const { position, bearing } = interpolateAlongPath(
          trip.coordinates,
          trip.progress
        );

        const etas = calculateETAs(
          trip.coordinates,
          trip.routeStops,
          trip.progress
        );

        const etaMap: Record<number, number> = {};
        for (const eta of etas) {
          etaMap[eta.stopId] = eta.etaMinutes;
        }

        await setBusLocation({
          busNumber: trip.busNumber,
          busType: trip.busType,
          routeId: trip.routeId,
          tripId: trip.tripId,
          lat: position.lat,
          lng: position.lng,
          bearing,
          speed,
          progress: trip.progress,
          timestamp: Date.now(),
          eta: etaMap,
          source: "simulated",
          dataStatus: "simulated",
          confidence: 0.8,
          recordedAt: Date.now(),
          receivedAt: Date.now(),
        });
      }
    } catch (err) {
      console.error("Simulation tick failed:", err);
    } finally {
      running = false;
    }
    setTimeout(tick, UPDATE_INTERVAL_MS);
  }

  tick();
  console.log(`Simulating ${activeTrips.length} buses every ${UPDATE_INTERVAL_MS}ms`);
}

simulate().catch((err) => {
  console.error("Simulator failed:", err);
  process.exit(1);
});
