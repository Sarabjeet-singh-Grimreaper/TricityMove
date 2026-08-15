import React, { useMemo } from "react";
import { View, Text, FlatList } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Bus, Clock, MapPin } from "lucide-react-native";
import { MapViewer } from "@/components/MapViewer";
import { StopCard } from "@/components/StopCard";
import { LoadingState, ErrorState } from "@/components/StatusViews";
import { api } from "@/lib/api";
import { useLiveBuses } from "@/hooks/useLiveBuses";
import { useTransitStore } from "@/store/useTransitStore";

export default function RouteDetailsScreen() {
  const { routeId } = useLocalSearchParams<{ routeId: string }>();
  const id = Number(routeId);
  const isDarkMode = useTransitStore((s) => s.isDarkMode);

  const routeQuery = useQuery({
    queryKey: ["route-detail", id],
    queryFn: () => api.getRouteDetail(id),
    enabled: !Number.isNaN(id) && id > 0,
    refetchInterval: 15_000,
  });

  const { smoothedBuses, connectionState } = useLiveBuses(id);

  const route = routeQuery.data?.route;
  const textColor = isDarkMode ? "text-white" : "text-gray-900";

  const getStatusIndicator = () => {
    switch (connectionState) {
      case "connected":
        return { text: "Live updates active", color: "#22c55e" };
      case "connecting":
        return { text: "Connecting to GPS...", color: "#3b82f6" };
      case "reconnecting":
        return { text: "Retrying connection...", color: "#fbbf24" };
      case "stale":
        return { text: "Live updates stale", color: "#f59e0b" };
      case "offline":
      default:
        return { text: "GPS offline · Timetable mode", color: "#ef4444" };
    }
  };

  const statusInfo = getStatusIndicator();

  const stopsWithEta = useMemo(() => {
    if (!route?.stops) return [];
    const etaMap = new Map<number, number>();
    for (const bus of smoothedBuses) {
      for (const eta of bus.etas) {
        const existing = etaMap.get(eta.stopId);
        if (!existing || eta.etaMinutes < existing) {
          etaMap.set(eta.stopId, eta.etaMinutes);
        }
      }
    }
    return route.stops.map((stop) => ({
      ...stop,
      id: stop.stop_id,
      stop_name: stop.stop_name,
      sector_code: stop.sector_code,
      lat: stop.lat,
      lng: stop.lng,
      etaMinutes: etaMap.get(stop.stop_id),
    }));
  }, [route?.stops, smoothedBuses]);

  if (routeQuery.isLoading) {
    return <LoadingState message="Loading route..." darkMode={isDarkMode} />;
  }

  if (routeQuery.isError || !route) {
    return (
      <ErrorState
        message="Unable to load route details. Check your connection."
        darkMode={isDarkMode}
      />
    );
  }

  return (
    <View className={`flex-1 ${isDarkMode ? "bg-surface-dark" : "bg-gray-50"}`}>
      <View className="h-[45%]">
        <MapViewer
          routeCoordinates={route.coordinates}
          stops={stopsWithEta}
          liveBuses={smoothedBuses}
          darkMode={isDarkMode}
        />
      </View>

      <View className="flex-1 px-4 pt-4">
        <View className="flex-row items-center justify-between mb-3">
          <View style={{ flex: 1 }}>
            <View className="flex-row items-center">
              <View className="bg-brand-600 px-3 py-1 rounded-lg mr-2 bg-amber-500">
                <Text className="text-white font-bold text-lg">
                  Route {route.route_number}
                </Text>
              </View>
              <Text className="text-green-400 font-semibold">
                ₹{route.fare}
              </Text>
            </View>
            <Text className={`text-sm mt-1 font-bold ${isDarkMode ? "text-gray-200" : "text-gray-900"}`}>
              {route.route_name}
            </Text>
            <Text style={{ fontSize: 11, fontWeight: "800", color: statusInfo.color, marginTop: 4 }}>
              {statusInfo.text}
            </Text>
          </View>
          <View className="flex-row items-center">
            <Bus size={16} color={statusInfo.color} />
            <Text
              style={{ color: statusInfo.color }}
              className="ml-1 text-sm font-black"
            >
              {smoothedBuses.length} live
            </Text>
          </View>
        </View>

        {smoothedBuses.length > 0 && (
          <View className={`p-3 rounded-xl mb-3 ${isDarkMode ? "bg-surface-card" : "bg-white"}`}>
            <Text className={`font-semibold mb-2 ${textColor}`}>Live Buses</Text>
            {smoothedBuses.map((bus) => (
              <View key={bus.tripId} className="flex-row items-center py-1">
                <Bus size={14} color="#3b82f6" />
                <Text className={`ml-2 text-sm ${textColor}`}>{bus.busNumber}</Text>
                <Clock size={12} color="#64748b" className="ml-auto" />
                <Text className="text-gray-400 text-xs ml-1">
                  {Math.round(bus.speed)} km/h
                </Text>
              </View>
            ))}
          </View>
        )}

        <View className="flex-row items-center mb-2">
          <MapPin size={16} color="#3b82f6" />
          <Text className={`ml-1 font-semibold ${textColor}`}>
            Stops & ETAs
          </Text>
        </View>

        <FlatList
          data={stopsWithEta}
          keyExtractor={(item) => String(item.stop_id)}
          renderItem={({ item }) => (
            <StopCard
              stop={item}
              etaMinutes={item.etaMinutes}
              darkMode={isDarkMode}
            />
          )}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </View>
  );
}
