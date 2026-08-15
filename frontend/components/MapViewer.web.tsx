import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import type { Coordinate, BusStop, LiveBus } from "@/lib/api";

interface MapViewerProps {
  userLocation?: Coordinate | null;
  stops?: BusStop[];
  routeCoordinates?: Coordinate[];
  liveBuses?: Array<LiveBus & { smoothedLat?: number; smoothedLng?: number; smoothedBearing?: number }>;
  onStopPress?: (stop: BusStop) => void;
  selectedStopId?: number;
  darkMode?: boolean;
}

// Bounding box for Chandigarh Tricity area for coordinate-to-screen projection
const LAT_MIN = 30.65;
const LAT_MAX = 30.80;
const LNG_MIN = 76.65;
const LNG_MAX = 76.85;

function projectCoords(lat: number, lng: number) {
  const x = ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * 100;
  const y = (1 - (lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 100; // Invert Y for screen coordinates
  return { x: `${Math.max(0, Math.min(100, x))}%`, y: `${Math.max(0, Math.min(100, y))}%` };
}

export function MapViewer({
  userLocation,
  stops = [],
  routeCoordinates = [],
  liveBuses = [],
  onStopPress,
  selectedStopId,
  darkMode = true,
}: MapViewerProps) {
  const isDark = darkMode;

  // Render polyline as SVG path
  const renderSvgPolyline = () => {
    if (routeCoordinates.length < 2) return null;
    const pointsStr = routeCoordinates
      .map((c) => {
        const xPercent = ((c.lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * 100;
        const yPercent = (1 - (c.lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 100;
        return `${xPercent},${yPercent}`;
      })
      .join(" ");

    return (
      <svg
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <polyline
          points={pointsStr}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="0.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  };

  return (
    <View style={[styles.container, isDark ? styles.darkContainer : styles.lightContainer]}>
      {/* Schematic Map Title Overlay */}
      <View style={styles.header}>
        <Text style={[styles.headerText, isDark ? styles.darkText : styles.lightText]}>
          Interactive Schematic Map (Web Mode)
        </Text>
      </View>

      <View style={[styles.mapArea, isDark ? styles.darkMap : styles.lightMap]}>
        {/* Draw Route Polylines */}
        {renderSvgPolyline()}

        {/* Draw Bus Stops */}
        {stops.map((stop) => {
          const { x, y } = projectCoords(stop.lat, stop.lng);
          const isSelected = selectedStopId === stop.id;
          return (
            <Pressable
              key={`stop-${stop.id}`}
              onPress={() => onStopPress?.(stop)}
              style={[
                styles.stopMarker,
                { left: x as any, top: y as any },
                isSelected ? styles.stopMarkerSelected : styles.stopMarkerDefault,
              ]}
            >
              <View style={styles.stopInner} />
            </Pressable>
          );
        })}

        {/* Draw Live Buses */}
        {liveBuses.map((bus) => {
          const busLat = bus.smoothedLat ?? bus.lat;
          const busLng = bus.smoothedLng ?? bus.lng;
          const { x, y } = projectCoords(busLat, busLng);
          return (
            <View
              key={`bus-${bus.tripId}`}
              style={[
                styles.busMarker,
                { left: x as any, top: y as any },
              ]}
            >
              <View style={[styles.busIcon, { transform: [{ rotate: `${bus.smoothedBearing ?? bus.bearing}deg` }] }]}>
                <Text style={styles.busIconText}>🚌</Text>
              </View>
              {bus.routeNumber && (
                <View style={styles.busLabel}>
                  <Text style={styles.busLabelText}>{bus.routeNumber}</Text>
                </View>
              )}
            </View>
          );
        })}

        {/* User Location */}
        {userLocation && (() => {
          const { x, y } = projectCoords(userLocation.lat, userLocation.lng);
          return (
            <View style={[styles.userMarker, { left: x as any, top: y as any }]}>
              <View style={styles.userPulse} />
              <View style={styles.userDot} />
            </View>
          );
        })()}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
  },
  darkContainer: {
    backgroundColor: "#0f172a",
    borderColor: "#334155",
    borderWidth: 1,
  },
  lightContainer: {
    backgroundColor: "#f8fafc",
    borderColor: "#e2e8f0",
    borderWidth: 1,
  },
  header: {
    padding: 10,
    borderBottomWidth: 1,
    borderColor: "rgba(128,128,128,0.15)",
  },
  headerText: {
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  darkText: { color: "#94a3b8" },
  lightText: { color: "#64748b" },
  mapArea: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
  },
  darkMap: {
    backgroundColor: "#020617",
  },
  lightMap: {
    backgroundColor: "#ffffff",
  },
  // Stop Markers
  stopMarker: {
    position: "absolute",
    width: 14,
    height: 14,
    marginLeft: -7,
    marginTop: -7,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    zIndex: 10,
  },
  stopMarkerDefault: {
    backgroundColor: "#64748b",
    borderColor: "#ffffff",
    borderWidth: 2,
  },
  stopMarkerSelected: {
    backgroundColor: "#3b82f6",
    borderColor: "#ffffff",
    borderWidth: 2,
    transform: [{ scale: 1.2 }],
  },
  stopInner: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#ffffff",
  },
  // Bus Markers
  busMarker: {
    position: "absolute",
    width: 24,
    height: 24,
    marginLeft: -12,
    marginTop: -12,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 20,
  },
  busIcon: {
    backgroundColor: "#3b82f6",
    borderRadius: 12,
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    borderColor: "#ffffff",
    borderWidth: 1.5,
  },
  busIconText: {
    fontSize: 10,
  },
  busLabel: {
    position: "absolute",
    bottom: -12,
    backgroundColor: "#1e293b",
    borderRadius: 3,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  busLabelText: {
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "700",
  },
  // User Marker
  userMarker: {
    position: "absolute",
    width: 20,
    height: 20,
    marginLeft: -10,
    marginTop: -10,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 30,
  },
  userDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#10b981",
    borderColor: "#ffffff",
    borderWidth: 1.5,
  },
  userPulse: {
    position: "absolute",
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(16, 185, 129, 0.4)",
  },
});
