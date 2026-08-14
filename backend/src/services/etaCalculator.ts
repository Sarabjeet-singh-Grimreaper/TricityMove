import type { Coordinate } from "../types/index.js";
import { haversineDistance, interpolateAlongPath } from "./mapMatcher.js";

const AVERAGE_BUS_SPEED_KMH = 25;
const STOP_DWELL_MINUTES = 1;

export interface StopWithSequence {
  stopId: number;
  stopName: string;
  lat: number;
  lng: number;
  stopSequence: number;
}

export function calculateETAs(
  routeCoordinates: Coordinate[],
  routeStops: StopWithSequence[],
  currentProgress: number
): Array<{ stopId: number; stopName: string; etaMinutes: number }> {
  if (routeStops.length === 0 || routeCoordinates.length < 2) return [];

  const totalRouteKm = calculatePathLength(routeCoordinates);
  const currentPosition = interpolateAlongPath(routeCoordinates, currentProgress);
  const currentKm = currentProgress * totalRouteKm;

  const etas: Array<{ stopId: number; stopName: string; etaMinutes: number }> = [];

  for (const stop of routeStops) {
    const stopProgress = findProgressForStop(
      routeCoordinates,
      { lat: stop.lat, lng: stop.lng },
      totalRouteKm
    );

    if (stopProgress <= currentProgress + 0.001) continue;

    const distanceKm = (stopProgress - currentProgress) * totalRouteKm;
    const travelMinutes = (distanceKm / AVERAGE_BUS_SPEED_KMH) * 60;
    const etaMinutes = Math.max(1, Math.round(travelMinutes + STOP_DWELL_MINUTES));

    etas.push({
      stopId: stop.stopId,
      stopName: stop.stopName,
      etaMinutes,
    });
  }

  return etas;
}

function calculatePathLength(coordinates: Coordinate[]): number {
  let total = 0;
  for (let i = 0; i < coordinates.length - 1; i++) {
    total += haversineDistance(coordinates[i], coordinates[i + 1]);
  }
  return total;
}

function findProgressForStop(
  routeCoordinates: Coordinate[],
  stopCoord: Coordinate,
  totalRouteKm: number
): number {
  if (totalRouteKm === 0) return 0;

  let minDist = Infinity;
  let bestProgress = 0;
  let accumulated = 0;

  for (let i = 0; i < routeCoordinates.length - 1; i++) {
    const from = routeCoordinates[i];
    const to = routeCoordinates[i + 1];
    const segLen = haversineDistance(from, to);

    const t = projectT(stopCoord, from, to);
    const projected = {
      lat: from.lat + t * (to.lat - from.lat),
      lng: from.lng + t * (to.lng - from.lng),
    };
    const dist = haversineDistance(stopCoord, projected);

    if (dist < minDist) {
      minDist = dist;
      bestProgress = (accumulated + t * segLen) / totalRouteKm;
    }
    accumulated += segLen;
  }

  return Math.max(0, Math.min(1, bestProgress));
}

function projectT(point: Coordinate, from: Coordinate, to: Coordinate): number {
  const dx = to.lng - from.lng;
  const dy = to.lat - from.lat;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return 0;
  return Math.max(0, Math.min(1, ((point.lng - from.lng) * dx + (point.lat - from.lat) * dy) / lenSq));
}

export function estimateTripDuration(
  distanceKm: number,
  transfers: number
): number {
  const travelMinutes = (distanceKm / AVERAGE_BUS_SPEED_KMH) * 60;
  const transferPenalty = transfers * 8;
  return Math.round(travelMinutes + transferPenalty);
}
