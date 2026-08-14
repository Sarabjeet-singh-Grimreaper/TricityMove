import { db } from "../config/db.js";
import type { TripPlanOption, TripPlanStep } from "../types/index.js";
import { estimateTripDuration } from "./etaCalculator.js";
import { haversineDistance } from "./mapMatcher.js";

interface RouteStopRow {
  route_id: number;
  route_number: string;
  route_name: string;
  fare: number;
  stop_id: number;
  stop_name: string;
  stop_sequence: number;
  lat: number;
  lng: number;
}

interface RouteSegment {
  routeId: number;
  routeNumber: string;
  routeName: string;
  fare: number;
  fromStop: RouteStopRow;
  toStop: RouteStopRow;
  distanceKm: number;
}

export async function planTrip(
  originStopId: number,
  destinationStopId: number
): Promise<TripPlanOption[]> {
  if (originStopId === destinationStopId) {
    return [];
  }

  const routeStops = await db("route_stops as rs")
    .join("routes as r", "r.id", "rs.route_id")
    .join("bus_stops as bs", "bs.id", "rs.stop_id")
    .select(
      "r.id as route_id",
      "r.route_number",
      "r.route_name",
      "r.fare",
      "bs.id as stop_id",
      "bs.stop_name",
      "rs.stop_sequence",
      db.raw("ST_Y(bs.geom) as lat"),
      db.raw("ST_X(bs.geom) as lng")
    )
    .orderBy(["rs.route_id", "rs.stop_sequence"]) as RouteStopRow[];

  const stopsByRoute = new Map<number, RouteStopRow[]>();
  for (const row of routeStops) {
    const existing = stopsByRoute.get(row.route_id) ?? [];
    existing.push(row);
    stopsByRoute.set(row.route_id, existing);
  }

  const directOptions: TripPlanOption[] = [];

  for (const [, stops] of stopsByRoute) {
    const originIdx = stops.findIndex((s) => s.stop_id === originStopId);
    const destIdx = stops.findIndex((s) => s.stop_id === destinationStopId);

    if (originIdx !== -1 && destIdx !== -1 && originIdx < destIdx) {
      const segmentStops = stops.slice(originIdx, destIdx + 1);
      const distanceKm = calculateSegmentDistance(segmentStops);
      const route = segmentStops[0];

      directOptions.push({
        totalDurationMinutes: estimateTripDuration(distanceKm, 0),
        totalFare: Number(route.fare),
        transfers: 0,
        steps: [
          {
            type: "bus",
            routeNumber: route.route_number,
            routeName: route.route_name,
            fromStop: segmentStops[0].stop_name,
            toStop: segmentStops[segmentStops.length - 1].stop_name,
            durationMinutes: estimateTripDuration(distanceKm, 0),
            fare: Number(route.fare),
          },
        ],
      });
    }
  }

  const transferOptions: TripPlanOption[] = [];
  const segments = buildAllSegments(stopsByRoute);

  for (const seg1 of segments) {
    if (seg1.fromStop.stop_id !== originStopId) continue;

    for (const seg2 of segments) {
      if (seg2.toStop.stop_id !== destinationStopId) continue;
      if (seg1.routeId === seg2.routeId) continue;

      const transferStopId = findTransferStop(seg1, seg2);
      if (transferStopId === null) continue;

      const transferStop1 = seg1.toStop.stop_id === transferStopId
        ? seg1.toStop
        : seg1.fromStop;
      const transferStop2 = seg2.fromStop.stop_id === transferStopId
        ? seg2.fromStop
        : seg2.toStop;

      if (transferStop1.stop_id !== transferStop2.stop_id) continue;

      const totalDistance = seg1.distanceKm + seg2.distanceKm;
      const totalFare = Number(seg1.fare) + Number(seg2.fare);

      transferOptions.push({
        totalDurationMinutes: estimateTripDuration(totalDistance, 1),
        totalFare,
        transfers: 1,
        steps: [
          {
            type: "bus",
            routeNumber: seg1.routeNumber,
            routeName: seg1.routeName,
            fromStop: seg1.fromStop.stop_name,
            toStop: transferStop1.stop_name,
            durationMinutes: estimateTripDuration(seg1.distanceKm, 0),
            fare: Number(seg1.fare),
          },
          {
            type: "transfer",
            fromStop: transferStop1.stop_name,
            toStop: transferStop1.stop_name,
            durationMinutes: 8,
          },
          {
            type: "bus",
            routeNumber: seg2.routeNumber,
            routeName: seg2.routeName,
            fromStop: transferStop2.stop_name,
            toStop: seg2.toStop.stop_name,
            durationMinutes: estimateTripDuration(seg2.distanceKm, 0),
            fare: Number(seg2.fare),
          },
        ],
      });
    }
  }

  const allOptions = [...directOptions, ...transferOptions];
  allOptions.sort((a, b) => a.totalDurationMinutes - b.totalDurationMinutes);

  return allOptions.slice(0, 5);
}

function buildAllSegments(
  stopsByRoute: Map<number, RouteStopRow[]>
): RouteSegment[] {
  const segments: RouteSegment[] = [];

  for (const [routeId, stops] of stopsByRoute) {
    for (let i = 0; i < stops.length; i++) {
      for (let j = i + 1; j < stops.length; j++) {
        const slice = stops.slice(i, j + 1);
        segments.push({
          routeId,
          routeNumber: stops[0].route_number,
          routeName: stops[0].route_name,
          fare: Number(stops[0].fare),
          fromStop: slice[0],
          toStop: slice[slice.length - 1],
          distanceKm: calculateSegmentDistance(slice),
        });
      }
    }
  }

  return segments;
}

function findTransferStop(seg1: RouteSegment, seg2: RouteSegment): number | null {
  const seg1StopIds = new Set([seg1.fromStop.stop_id, seg1.toStop.stop_id]);
  const candidates = [seg2.fromStop.stop_id, seg2.toStop.stop_id];

  for (const id of candidates) {
    if (seg1StopIds.has(id)) return id;
  }
  return null;
}

function calculateSegmentDistance(stops: RouteStopRow[]): number {
  let total = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    total += haversineDistance(
      { lat: stops[i].lat, lng: stops[i].lng },
      { lat: stops[i + 1].lat, lng: stops[i + 1].lng }
    );
  }
  return total;
}

export async function getRouteWithStops(routeId: number) {
  const route = await db("routes").where("id", routeId).first();
  if (!route) return null;

  const stops = await db("route_stops as rs")
    .join("bus_stops as bs", "bs.id", "rs.stop_id")
    .where("rs.route_id", routeId)
    .select(
      "bs.id as stop_id",
      "bs.stop_name",
      "bs.sector_code",
      "rs.stop_sequence",
      db.raw("ST_Y(bs.geom) as lat"),
      db.raw("ST_X(bs.geom) as lng")
    )
    .orderBy("rs.stop_sequence");

  const polyline = await db.raw(
    `SELECT ST_AsText(polyline_path) as wkt FROM routes WHERE id = ?`,
    [routeId]
  );

  return {
    ...route,
    stops,
    polylineWkt: polyline.rows[0]?.wkt as string,
  };
}

export async function searchRoutes(query: string) {
  const pattern = `%${query}%`;
  return db("routes")
    .where("route_number", "ilike", pattern)
    .orWhere("route_name", "ilike", pattern)
    .select("id", "route_number", "route_name", "fare");
}

export async function searchStops(query: string) {
  const pattern = `%${query}%`;
  return db("bus_stops")
    .where("stop_name", "ilike", pattern)
    .orWhere("sector_code", "ilike", pattern)
    .select(
      "id",
      "stop_name",
      "sector_code",
      db.raw("ST_Y(geom) as lat"),
      db.raw("ST_X(geom) as lng")
    )
    .limit(20);
}
