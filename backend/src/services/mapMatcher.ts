import type { Coordinate } from "../types/index.js";

const EARTH_RADIUS_KM = 6371;

export function haversineDistance(a: Coordinate, b: Coordinate): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export function interpolateAlongPath(
  coordinates: Coordinate[],
  progress: number
): { position: Coordinate; bearing: number; segmentIndex: number } {
  if (coordinates.length === 0) {
    throw new Error("Cannot interpolate on empty path");
  }
  if (coordinates.length === 1) {
    return { position: coordinates[0], bearing: 0, segmentIndex: 0 };
  }

  const clampedProgress = Math.max(0, Math.min(1, progress));

  const segmentLengths: number[] = [];
  let totalLength = 0;

  for (let i = 0; i < coordinates.length - 1; i++) {
    const len = haversineDistance(coordinates[i], coordinates[i + 1]);
    segmentLengths.push(len);
    totalLength += len;
  }

  if (totalLength === 0) {
    return { position: coordinates[0], bearing: 0, segmentIndex: 0 };
  }

  const targetDistance = clampedProgress * totalLength;
  let accumulated = 0;

  for (let i = 0; i < segmentLengths.length; i++) {
    const segLen = segmentLengths[i];
    if (accumulated + segLen >= targetDistance) {
      const segProgress = (targetDistance - accumulated) / segLen;
      const from = coordinates[i];
      const to = coordinates[i + 1];
      const position: Coordinate = {
        lat: from.lat + (to.lat - from.lat) * segProgress,
        lng: from.lng + (to.lng - from.lng) * segProgress,
      };
      const bearing = calculateBearing(from, to);
      return { position, bearing, segmentIndex: i };
    }
    accumulated += segLen;
  }

  const last = coordinates[coordinates.length - 1];
  const prev = coordinates[coordinates.length - 2];
  return {
    position: last,
    bearing: calculateBearing(prev, last),
    segmentIndex: coordinates.length - 2,
  };
}

export function calculateBearing(from: Coordinate, to: Coordinate): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;

  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);

  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function snapToRoute(
  position: Coordinate,
  routeCoordinates: Coordinate[]
): { snapped: Coordinate; progress: number; distanceKm: number } {
  if (routeCoordinates.length < 2) {
    return { snapped: position, progress: 0, distanceKm: 0 };
  }

  let minDist = Infinity;
  let bestProgress = 0;
  let bestPoint = position;

  const segmentLengths: number[] = [];
  let totalLength = 0;
  for (let i = 0; i < routeCoordinates.length - 1; i++) {
    const len = haversineDistance(routeCoordinates[i], routeCoordinates[i + 1]);
    segmentLengths.push(len);
    totalLength += len;
  }

  let accumulated = 0;
  for (let i = 0; i < routeCoordinates.length - 1; i++) {
    const from = routeCoordinates[i];
    const to = routeCoordinates[i + 1];
    const segLen = segmentLengths[i];

    const t = Math.max(
      0,
      Math.min(
        1,
        projectPointOnSegment(position, from, to)
      )
    );

    const projected: Coordinate = {
      lat: from.lat + t * (to.lat - from.lat),
      lng: from.lng + t * (to.lng - from.lng),
    };

    const dist = haversineDistance(position, projected);
    if (dist < minDist) {
      minDist = dist;
      bestPoint = projected;
      bestProgress = totalLength > 0 ? (accumulated + t * segLen) / totalLength : 0;
    }
    accumulated += segLen;
  }

  return { snapped: bestPoint, progress: bestProgress, distanceKm: minDist };
}

function projectPointOnSegment(
  point: Coordinate,
  from: Coordinate,
  to: Coordinate
): number {
  const dx = to.lng - from.lng;
  const dy = to.lat - from.lat;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return 0;

  const t =
    ((point.lng - from.lng) * dx + (point.lat - from.lat) * dy) / lenSq;
  return t;
}

export function parseLineStringWKT(wkt: string): Coordinate[] {
  const match = wkt.match(/LINESTRING\((.+)\)/i);
  if (!match) return [];

  return match[1].split(",").map((pair) => {
    const [lng, lat] = pair.trim().split(/\s+/).map(Number);
    return { lat, lng };
  });
}

export function parsePointWKT(wkt: string): Coordinate | null {
  const match = wkt.match(/POINT\((.+)\)/i);
  if (!match) return null;
  const [lng, lat] = match[1].trim().split(/\s+/).map(Number);
  return { lat, lng };
}
