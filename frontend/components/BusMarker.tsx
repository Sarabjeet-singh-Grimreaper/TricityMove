import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Marker } from "react-native-maps";
import { Bus } from "lucide-react-native";

interface BusMarkerProps {
  lat: number;
  lng: number;
  bearing: number;
  busNumber: string;
  routeNumber?: string;
}

export function BusMarker({
  lat,
  lng,
  bearing,
  busNumber,
  routeNumber,
}: BusMarkerProps) {
  return (
    <Marker
      coordinate={{ latitude: lat, longitude: lng }}
      title={busNumber}
      description={routeNumber ? `Route ${routeNumber}` : undefined}
      anchor={{ x: 0.5, y: 0.5 }}
      rotation={bearing}
      flat
    >
      <View style={[styles.container, { transform: [{ rotate: `${bearing}deg` }] }]}>
        <View style={styles.iconWrap}>
          <Bus size={18} color="#fff" />
        </View>
        {routeNumber && (
          <View style={styles.label}>
            <Text style={styles.labelText}>{routeNumber}</Text>
          </View>
        )}
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
  },
  iconWrap: {
    backgroundColor: "#2563eb",
    borderRadius: 20,
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  label: {
    backgroundColor: "#1e293b",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 2,
  },
  labelText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
  },
});
