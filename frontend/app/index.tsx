import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Search,
  MapPin,
  Route,
  Ticket,
  Moon,
  Sun,
  Navigation,
  AlertTriangle,
} from "lucide-react-native";
import { MapViewer } from "@/components/MapViewer";
import { RouteCard } from "@/components/RouteCard";
import { StopCard } from "@/components/StopCard";
import { LoadingState, OfflineBanner } from "@/components/StatusViews";
import { api } from "@/lib/api";
import { useTransitStore } from "@/store/useTransitStore";
import { useUserLocation } from "@/hooks/useLiveBuses";

export default function HomeScreen() {
  const router = useRouter();
  const [searchText, setSearchText] = useState("");
  const [showSearch, setShowSearch] = useState(false);

  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const toggleDarkMode = useTransitStore((s) => s.toggleDarkMode);
  const isOffline = useTransitStore((s) => s.isOffline);
  const setNearbyStops = useTransitStore((s) => s.setNearbyStops);
  const nearbyStops = useTransitStore((s) => s.nearbyStops);

  const { userLocation, requestLocation } = useUserLocation();

  useEffect(() => {
    requestLocation();
  }, [requestLocation]);

  const nearbyQuery = useQuery({
    queryKey: ["nearby-stops", userLocation?.lat, userLocation?.lng],
    queryFn: () =>
      api.getNearbyStops(userLocation!.lat, userLocation!.lng, 1500),
    enabled: !!userLocation,
  });

  useEffect(() => {
    if (nearbyQuery.data?.stops) {
      setNearbyStops(nearbyQuery.data.stops);
    }
  }, [nearbyQuery.data, setNearbyStops]);

  const routesQuery = useQuery({
    queryKey: ["routes", searchText],
    queryFn: () => api.getRoutes(searchText || undefined),
    enabled: showSearch,
  });

  const stopsSearchQuery = useQuery({
    queryKey: ["stops-search", searchText],
    queryFn: () => api.searchStops(searchText),
    enabled: showSearch && searchText.length >= 2,
  });

  const alertsQuery = useQuery({
    queryKey: ["service-alerts"],
    queryFn: () => api.getAlerts(),
    refetchInterval: 30_000,
  });

  const bg = isDarkMode ? "bg-surface-dark" : "bg-gray-50";
  const inputBg = isDarkMode ? "bg-surface-card" : "bg-white";
  const textColor = isDarkMode ? "text-white" : "text-gray-900";

  const handleRoutePress = useCallback(
    (routeId: number) => {
      router.push({ pathname: "/route-details", params: { routeId: String(routeId) } });
    },
    [router]
  );

  const activeAlerts = alertsQuery.data?.alerts ?? [];

  return (
    <View className={`flex-1 ${bg}`}>
      <OfflineBanner visible={isOffline} />

      <View className="flex-1">
        <MapViewer
          userLocation={userLocation}
          stops={nearbyStops}
          darkMode={isDarkMode}
        />
      </View>

      <SafeAreaView edges={["top"]} className="absolute top-0 left-0 right-0">
        <View className="px-4 pt-2">
          <View className="flex-row items-center justify-between mb-3">
            <View>
              <Text className={`text-2xl font-bold ${textColor}`}>Tricity Bus</Text>
              <Text className="text-gray-400 text-sm">Chandigarh Transit</Text>
            </View>
            <View className="flex-row gap-2">
              <Pressable
                onPress={toggleDarkMode}
                className={`w-10 h-10 rounded-full items-center justify-center ${inputBg}`}
              >
                {isDarkMode ? (
                  <Sun size={20} color="#fbbf24" />
                ) : (
                  <Moon size={20} color="#6366f1" />
                )}
              </Pressable>
              <Pressable
                onPress={requestLocation}
                className={`w-10 h-10 rounded-full items-center justify-center ${inputBg}`}
              >
                <Navigation size={20} color="#3b82f6" />
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={() => setShowSearch(!showSearch)}
            className={`flex-row items-center px-4 py-3 rounded-xl ${inputBg} border border-surface-border mb-2`}
          >
            <Search size={20} color="#64748b" />
            <TextInput
              className={`flex-1 ml-3 text-base ${textColor}`}
              placeholder="Search route or sector (e.g. Sec 17)"
              placeholderTextColor="#64748b"
              value={searchText}
              onChangeText={setSearchText}
              onFocus={() => setShowSearch(true)}
            />
          </Pressable>

          {activeAlerts.length > 0 && !showSearch && (
            <View className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 flex-row items-center mb-2">
              <AlertTriangle size={18} color="#ef4444" className="mr-2" />
              <View className="flex-1">
                <Text className="text-red-400 font-bold text-xs uppercase">
                  Service Alert
                </Text>
                <Text className="text-white text-xs font-medium" numberOfLines={1}>
                  {activeAlerts[0].title.en}
                </Text>
              </View>
            </View>
          )}
        </View>
      </SafeAreaView>


      {showSearch && (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="absolute bottom-0 left-0 right-0 max-h-[50%]"
        >
          <View className={`rounded-t-3xl px-4 pt-4 pb-8 ${isDarkMode ? "bg-surface-card" : "bg-white"}`}>
            <View className="flex-row justify-between items-center mb-3">
              <Text className={`text-lg font-bold ${textColor}`}>Search Results</Text>
              <Pressable onPress={() => setShowSearch(false)}>
                <Text className="text-brand-500 font-medium">Close</Text>
              </Pressable>
            </View>

            {routesQuery.isLoading ? (
              <LoadingState message="Searching routes..." darkMode={isDarkMode} />
            ) : (
              <FlatList
                data={[
                  ...(routesQuery.data?.routes ?? []).map((r) => ({
                    type: "route" as const,
                    data: r,
                  })),
                  ...(stopsSearchQuery.data?.stops ?? []).map((s) => ({
                    type: "stop" as const,
                    data: s,
                  })),
                ]}
                keyExtractor={(item) =>
                  item.type === "route"
                    ? `route-${item.data.id}`
                    : `stop-${item.data.id}`
                }
                renderItem={({ item }) =>
                  item.type === "route" ? (
                    <RouteCard
                      route={item.data}
                      onPress={() => handleRoutePress(item.data.id)}
                      darkMode={isDarkMode}
                    />
                  ) : (
                    <StopCard
                      stop={item.data}
                      onPress={() =>
                        router.push({
                          pathname: "/stop-details",
                          params: { stopId: String(item.data.id) },
                        })
                      }
                      darkMode={isDarkMode}
                    />
                  )
                }
                ListEmptyComponent={
                  searchText.length >= 2 ? (
                    <Text className={`text-center py-4 ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>
                      No results for "{searchText}"
                    </Text>
                  ) : null
                }
              />
            )}
          </View>
        </KeyboardAvoidingView>
      )}

      {!showSearch && (
        <SafeAreaView edges={["bottom"]} className="absolute bottom-0 left-0 right-0">
          <View className="flex-row px-4 pb-2 gap-3">
            <Pressable
              onPress={() => router.push("/trip-planner")}
              className="flex-1 flex-row items-center justify-center bg-brand-600 py-3.5 rounded-xl"
            >
              <Route size={20} color="#fff" />
              <Text className="text-white font-semibold ml-2">Plan Trip</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push("/passes")}
              className="flex-1 flex-row items-center justify-center bg-surface-card border border-surface-border py-3.5 rounded-xl"
            >
              <Ticket size={20} color="#3b82f6" />
              <Text className="text-brand-500 font-semibold ml-2">Passes</Text>
            </Pressable>
          </View>

          {nearbyStops.length > 0 && (
            <View className={`px-4 pb-4 ${isDarkMode ? "bg-surface-dark/90" : "bg-white/90"}`}>
              <View className="flex-row items-center mb-2">
                <MapPin size={16} color="#3b82f6" />
                <Text className={`ml-1 font-semibold ${textColor}`}>
                  Nearby Stops ({nearbyStops.length})
                </Text>
              </View>
              <FlatList
                horizontal
                data={nearbyStops.slice(0, 5)}
                keyExtractor={(item) => String(item.id)}
                showsHorizontalScrollIndicator={false}
                renderItem={({ item }) => (
                  <View className="mr-2 w-48">
                    <StopCard
                      stop={item}
                      onPress={() =>
                        router.push({
                          pathname: "/stop-details",
                          params: { stopId: String(item.id) },
                        })
                      }
                      darkMode={isDarkMode}
                    />
                  </View>
                )}
              />
            </View>
          )}

        </SafeAreaView>
      )}
    </View>
  );
}
