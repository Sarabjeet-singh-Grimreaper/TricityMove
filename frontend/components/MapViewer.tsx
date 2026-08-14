import React, { useRef, useEffect } from "react";
import { View, StyleSheet, Platform } from "react-native";
import MapView, {
  Marker,
  PROVIDER_GOOGLE,
  type Region,
} from "react-native-maps";
import type { Coordinate, BusStop, LiveBus } from "@/lib/api";
import { BusMarker } from "./BusMarker";
import { RoutePolyline } from "./RoutePolyline";

interface MapViewerProps {
  userLocation?: Coordinate | null;
  stops?: BusStop[];
  routeCoordinates?: Coordinate[];
  liveBuses?: Array<LiveBus & { smoothedLat?: number; smoothedLng?: number; smoothedBearing?: number }>;
  onStopPress?: (stop: BusStop) => void;
  selectedStopId?: number;
  darkMode?: boolean;
}

const CHANDIGARH_REGION: Region = {
  latitude: 30.7333,
  longitude: 76.7794,
  latitudeDelta: 0.12,
  longitudeDelta: 0.12,
};

const darkMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#1d2c4d" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8ec3b9" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#1a3646" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#304a7d" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0e1626" }] },
];

export function MapViewer({
  userLocation,
  stops = [],
  routeCoordinates,
  liveBuses = [],
  onStopPress,
  selectedStopId,
  darkMode = true,
}: MapViewerProps) {
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    if (userLocation && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: userLocation.lat,
          longitude: userLocation.lng,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        },
        500
      );
    }
  }, [userLocation?.lat, userLocation?.lng]);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
        initialRegion={CHANDIGARH_REGION}
        showsUserLocation={!!userLocation}
        showsMyLocationButton
        customMapStyle={darkMode ? darkMapStyle : undefined}
      >
        {routeCoordinates && routeCoordinates.length > 1 && (
          <RoutePolyline coordinates={routeCoordinates} />
        )}

        {stops.map((stop) => (
          <Marker
            key={`stop-${stop.id}`}
            coordinate={{ latitude: stop.lat, longitude: stop.lng }}
            title={stop.stop_name}
            description={stop.sector_code}
            pinColor={selectedStopId === stop.id ? "#3b82f6" : "#64748b"}
            onPress={() => onStopPress?.(stop)}
          />
        ))}

        {liveBuses.map((bus) => (
          <BusMarker
            key={`bus-${bus.tripId}`}
            lat={bus.smoothedLat ?? bus.lat}
            lng={bus.smoothedLng ?? bus.lng}
            bearing={bus.smoothedBearing ?? bus.bearing}
            busNumber={bus.busNumber}
            routeNumber={bus.routeNumber}
          />
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { width: "100%", height: "100%" },
});
