import React from "react";
import { Polyline } from "react-native-maps";
import type { Coordinate } from "@/lib/api";

interface RoutePolylineProps {
  coordinates: Coordinate[];
  color?: string;
  width?: number;
}

export function RoutePolyline({
  coordinates,
  color = "#3b82f6",
  width = 4,
}: RoutePolylineProps) {
  if (coordinates.length < 2) return null;

  return (
    <Polyline
      coordinates={coordinates.map((c) => ({
        latitude: c.lat,
        longitude: c.lng,
      }))}
      strokeColor={color}
      strokeWidth={width}
      lineDashPattern={[0]}
    />
  );
}
