import React, { useState, useEffect, useCallback } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, FlatList, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useTransitStore } from "@/store/useTransitStore";
import { Search, MapPin, Route, ChevronRight, AlertCircle, Compass, Info } from "lucide-react-native";
import { api, type BusStop, type Route as RouteType } from "@/lib/api";

export default function ExploreScreen() {
  const router = useRouter();
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const textColor = isDarkMode ? "text-white" : "text-gray-900";
  const mutedText = isDarkMode ? "text-slate-400" : "text-gray-500";
  const bgCard = isDarkMode ? "bg-slate-800" : "bg-white";
  const borderColor = isDarkMode ? "border-slate-700" : "border-gray-200";

  // Debounce search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchText);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchText]);

  const hasQuery = debouncedSearch.trim().length >= 2;

  // Search Stops Query
  const stopsQuery = useQuery({
    queryKey: ["explore-stops", debouncedSearch],
    queryFn: () => api.searchStops(debouncedSearch),
    enabled: hasQuery,
  });

  // Search Routes Query
  const routesQuery = useQuery({
    queryKey: ["explore-routes", debouncedSearch],
    queryFn: () => api.getRoutes(debouncedSearch),
    enabled: hasQuery,
  });

  const stops = stopsQuery.data?.stops ?? [];
  const routes = routesQuery.data?.routes ?? [];
  const isLoading = (stopsQuery.isLoading && hasQuery) || (routesQuery.isLoading && hasQuery);
  const isError = stopsQuery.isError || routesQuery.isError;

  const navigateToStop = (stopId: number) => {
    router.push({ pathname: "/stop-details", params: { stopId } });
  };

  const navigateToRoute = (routeId: number) => {
    router.push({ pathname: "/route-details", params: { routeId } });
  };

  // Render search results combining routes and stops
  const renderResults = () => {
    if (!hasQuery) {
      return (
        <View className="flex-1 items-center justify-center p-6 mt-10">
          <Compass size={64} color="#f59e0b" className="opacity-70" />
          <Text className={`text-base font-semibold mt-4 ${textColor}`}>Explore Tricity SMARTBUS</Text>
          <Text className={`text-sm text-center mt-2 ${mutedText}`}>
            Type 2 or more characters to search for official Chandigarh stops (e.g. "ISBT", "Sector") or route numbers.
          </Text>
        </View>
      );
    }

    if (isLoading) {
      return (
        <View className="flex-1 items-center justify-center mt-10">
          <ActivityIndicator size="large" color="#f59e0b" />
          <Text className={`mt-2 text-sm ${mutedText}`}>Searching official tables...</Text>
        </View>
      );
    }

    if (isError) {
      return (
        <View className="flex-1 items-center justify-center p-6 mt-10">
          <AlertCircle size={48} color="#ef4444" />
          <Text className={`text-base font-semibold mt-3 ${textColor}`}>Search failed</Text>
          <Text className={`text-sm text-center mt-1 ${mutedText}`}>
            Unable to connect to transit server. Please check connection.
          </Text>
        </View>
      );
    }

    if (routes.length === 0 && stops.length === 0) {
      return (
        <View className="flex-1 items-center justify-center p-6 mt-10">
          <Info size={48} color="#f59e0b" />
          <Text className={`text-base font-semibold mt-3 ${textColor}`}>No results found</Text>
          <Text className={`text-sm text-center mt-1 ${mutedText}`}>
            No stops or routes matching "{debouncedSearch}" were found in the official Chandigarh schedule.
          </Text>
        </View>
      );
    }

    const sections = [
      ...(routes.length > 0 ? [{ type: "header", title: "ROUTES" }, ...routes.map(r => ({ type: "route", data: r }))] : []),
      ...(stops.length > 0 ? [{ type: "header", title: "BUS STOPS" }, ...stops.map(s => ({ type: "stop", data: s }))] : []),
    ];

    return (
      <FlatList
        data={sections}
        keyExtractor={(item, idx) => `${item.type}-${idx}`}
        renderItem={({ item }) => {
          if (item.type === "header") {
            return (
              <Text className="text-[11px] font-extrabold tracking-wider text-amber-500 uppercase mt-4 mb-2 px-2">
                {(item as any).title}
              </Text>
            );
          }

          if (item.type === "route") {
            const route = (item as any).data as RouteType;
            return (
              <Pressable
                onPress={() => navigateToRoute(route.id)}
                className={`p-4 rounded-xl flex-row items-center justify-between mb-2 border ${borderColor} ${bgCard}`}
              >
                <View className="flex-row items-center flex-1">
                  <View className="bg-brand-600 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-lg mr-3">
                    <Text className="text-amber-500 font-bold text-sm">Route {route.route_number}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className={`font-bold text-sm ${textColor}`} numberOfLines={1}>
                      {route.route_name}
                    </Text>
                    <Text className={`text-xs mt-0.5 ${mutedText}`}>
                      Fare: ₹{route.fare} • Scheduled Service
                    </Text>
                  </View>
                </View>
                <ChevronRight size={18} color="#f59e0b" />
              </Pressable>
            );
          }

          const stop = (item as any).data as BusStop;
          return (
            <Pressable
              onPress={() => navigateToStop(stop.id)}
              className={`p-4 rounded-xl flex-row items-center justify-between mb-2 border ${borderColor} ${bgCard}`}
            >
              <View className="flex-row items-center flex-1">
                <View className="bg-slate-700/10 p-2.5 rounded-full mr-3 items-center justify-center">
                  <MapPin size={18} color="#f59e0b" />
                </View>
                <View className="flex-1">
                  <Text className={`font-bold text-sm ${textColor}`} numberOfLines={1}>
                    {stop.stop_name}
                  </Text>
                  <Text className={`text-xs mt-0.5 ${mutedText}`}>
                    Sector {stop.sector_code} • {stop.distance_meters ? `${stop.distance_meters}m away` : "Chandigarh Transit"}
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} color="#f59e0b" />
            </Pressable>
          );
        }}
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      />
    );
  };

  return (
    <SafeAreaView edges={["top", "bottom"]} style={[styles.container, isDarkMode ? styles.darkBg : styles.lightBg]} className="flex-1 px-4">
      {/* Search Input block */}
      <View className={`flex-row items-center px-3.5 py-2.5 rounded-2xl mt-4 mb-2 ${isDarkMode ? "bg-slate-800" : "bg-white"} border ${borderColor}`}>
        <Search size={20} color="#f59e0b" />
        <TextInput
          placeholder="Search Chandigarh routes or stops..."
          placeholderTextColor={isDarkMode ? "#94a3b8" : "#64748b"}
          style={[styles.input, { color: isDarkMode ? "#fff" : "#000" }]}
          value={searchText}
          onChangeText={setSearchText}
          autoFocus={true}
          clearButtonMode="while-editing"
          className="ml-2.5 flex-1"
        />
      </View>

      {/* Main Results area */}
      {renderResults()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  darkBg: { backgroundColor: "#0f172a" },
  lightBg: { backgroundColor: "#f8fafc" },
  input: { fontSize: 14, height: 38 },
});
