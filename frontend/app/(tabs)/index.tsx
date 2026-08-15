import React, { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Linking,
} from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  MapPin,
  Route,
  Moon,
  Sun,
  Navigation,
  AlertTriangle,
  Info,
  Map,
  Compass,
  Star,
  Settings,
  ChevronRight,
} from "lucide-react-native";
import { MapViewer } from "@/components/MapViewer";
import { api, isLocalhostNetworkConfigInvalid } from "@/lib/api";
import { useTransitStore, type SavedPlace } from "@/store/useTransitStore";
import { useUserLocation } from "@/hooks/useLiveBuses";
import { theme } from "@/lib/theme";
import {
  ScreenContainer,
  AppHeader,
  StatusBadge,
  PrimaryButton,
  SecondaryButton,
} from "@/components/SharedComponents";

export default function HomeScreen() {
  const router = useRouter();
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const toggleDarkMode = useTransitStore((s) => s.toggleDarkMode);
  const isOffline = useTransitStore((s) => s.isOffline);
  const setNearbyStops = useTransitStore((s) => s.setNearbyStops);
  const nearbyStops = useTransitStore((s) => s.nearbyStops);
  const locationStatus = useTransitStore((s) => s.locationStatus);
  const setUserLocation = useTransitStore((s) => s.setUserLocation);
  const setIsDemoLocation = useTransitStore((s) => s.setIsDemoLocation);
  const isDemoLocation = useTransitStore((s) => s.isDemoLocation);
  const setLocationStatus = useTransitStore((s) => s.setLocationStatus);
  const savedPlaces = useTransitStore((s) => s.savedPlaces);

  const { userLocation, loading: loadingLocation, requestLocation } = useUserLocation();

  const [showMap, setShowMap] = useState(false);

  // Auto-request location on mount
  useEffect(() => {
    requestLocation();
  }, [requestLocation]);

  // Query nearby stops if location is available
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

  // Query health status to get data mode
  const healthQuery = useQuery({
    queryKey: ["api-health"],
    queryFn: () => api.getHealth(),
    refetchInterval: 20_000,
  });

  // Query arrivals for the closest stop
  const closestStop = nearbyStops[0];
  const arrivalsQuery = useQuery({
    queryKey: ["closest-stop-arrivals", closestStop?.id],
    queryFn: () => api.getStopArrivals(closestStop.id),
    enabled: !!closestStop,
    refetchInterval: 15_000,
  });

  const alertsQuery = useQuery({
    queryKey: ["service-alerts"],
    queryFn: () => api.getAlerts(),
    refetchInterval: 30_000,
  });

  const dataMode = healthQuery.data?.data_mode ?? "demo";
  const activeAlerts = alertsQuery.data?.alerts ?? [];

  const timeGreeting = useMemo(() => {
    const hrs = new Date().getHours();
    if (hrs < 12) return "Good morning";
    if (hrs < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  const textColor = isDarkMode ? theme.colors.text.dark : theme.colors.text.light;
  const cardBg = isDarkMode ? theme.colors.card.dark : theme.colors.card.light;
  const borderCol = isDarkMode ? theme.colors.border.dark : theme.colors.border.light;
  const textMuted = isDarkMode ? theme.colors.text.mutedDark : theme.colors.text.mutedLight;

  const handleUseDemoLocation = () => {
    // Sector 17 Chandigarh coordinate
    setUserLocation({ lat: 30.7421, lng: 76.7821 });
    setIsDemoLocation(true);
    setLocationStatus("available");
  };

  return (
    <ScreenContainer edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Network and Localhost warnings */}
        {isLocalhostNetworkConfigInvalid && (
          <View style={styles.warningCard}>
            <AlertTriangle size={20} color={theme.colors.disruptionRed} />
            <View style={{ flex: 1, marginLeft: theme.spacing.sm }}>
              <Text style={styles.warningTitle}>Physical Device Setup Warning</Text>
              <Text style={styles.warningDesc}>
                Backend address resolves to localhost. Set EXPO_PUBLIC_API_URL to your computer's LAN IP address.
              </Text>
            </View>
          </View>
        )}

        {/* Header Block */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.greeting, { color: textColor }]}>{timeGreeting}</Text>
            <View style={styles.modeRow}>
              <Text style={[styles.appName, { color: textColor }]}>Tricity SmartBus</Text>
              {dataMode === "demo" && (
                <View style={styles.demoBadge}>
                  <Text style={styles.demoBadgeText}>Demo Mode</Text>
                </View>
              )}
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable onPress={toggleDarkMode} style={[styles.iconBtn, { backgroundColor: cardBg, borderColor: borderCol }]}>
              {isDarkMode ? <Sun size={20} color="#fbbf24" /> : <Moon size={20} color="#6366f1" />}
            </Pressable>
            <Pressable onPress={requestLocation} style={[styles.iconBtn, { backgroundColor: cardBg, borderColor: borderCol }]}>
              <Navigation size={20} color={theme.colors.acBlue} />
            </Pressable>
          </View>
        </View>

        {/* Safe Service Alerts Bar */}
        {activeAlerts.length > 0 && (
          <Pressable
            onPress={() => router.push("/alerts")}
            style={[styles.alertBar, { backgroundColor: "rgba(239, 68, 68, 0.1)", borderColor: "rgba(239, 68, 68, 0.25)" }]}
          >
            <AlertTriangle size={16} color={theme.colors.disruptionRed} />
            <Text style={styles.alertBarText} numberOfLines={1}>
              {activeAlerts[0].title.en}
            </Text>
            <ChevronRight size={14} color={theme.colors.disruptionRed} />
          </Pressable>
        )}

        {/* Search destination trigger */}
        <Pressable
          onPress={() => router.push("/explore")}
          style={[styles.searchBar, { backgroundColor: cardBg, borderColor: borderCol }]}
        >
          <Search size={20} color={textMuted} />
          <Text style={[styles.searchText, { color: textMuted }]}>
            Where do you want to go?
          </Text>
        </Pressable>

        {/* Location denied / missing block */}
        {(locationStatus === "denied" || locationStatus === "error") && (
          <View style={[styles.locationWarning, { backgroundColor: cardBg, borderColor: borderCol }]}>
            <MapPin size={24} color={theme.colors.disruptionRed} />
            <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
              <Text style={[styles.cardTitle, { color: textColor }]}>Location unavailable</Text>
              <Text style={[styles.cardDesc, { color: textMuted }]}>
                Enable location permission or search manually to plan a route.
              </Text>
              <View style={styles.btnRow}>
                <SecondaryButton title="Retry GPS" onPress={requestLocation} />
                {dataMode === "demo" && (
                  <SecondaryButton title="Use Demo GPS" onPress={handleUseDemoLocation} />
                )}
              </View>
            </View>
          </View>
        )}

        {isDemoLocation && (
          <View style={styles.demoLocationLabel}>
            <Info size={14} color={theme.colors.demoPurple} />
            <Text style={styles.demoLocationText}>Using demo location · Sector 17</Text>
          </View>
        )}

        {/* Saved Places */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>Saved Places</Text>
        </View>
        <View style={styles.savedPlacesRow}>
          {savedPlaces.map((place) => {
            const hasStop = place.stopName !== "Not set";
            return (
              <Pressable
                key={place.id}
                onPress={() => {
                  if (hasStop) {
                    router.push({
                      pathname: "/trip-planner",
                      params: { destId: String(place.stopId), destName: place.stopName },
                    });
                  } else {
                    router.push("/trips");
                  }
                }}
                style={[styles.savedPlaceBtn, { backgroundColor: cardBg, borderColor: borderCol }]}
              >
                <Star size={16} color={hasStop ? theme.colors.primary : textMuted} fill={hasStop ? theme.colors.primary : "transparent"} />
                <Text style={[styles.savedPlaceLabel, { color: textColor }]}>{place.label}</Text>
                <Text style={[styles.savedPlaceSub, { color: textMuted }]} numberOfLines={1}>
                  {place.stopName}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Nearby Stops summary */}
        {userLocation && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: textColor }]}>Nearest Bus Stops</Text>
              <Pressable onPress={() => setShowMap(!showMap)}>
                <Text style={{ color: theme.colors.acBlue, fontWeight: "600" }}>
                  {showMap ? "Hide Map" : "View Map"}
                </Text>
              </Pressable>
            </View>

            {showMap && (
              <View style={[styles.mapCard, { borderColor: borderCol }]}>
                <MapViewer
                  userLocation={userLocation}
                  stops={nearbyStops}
                  darkMode={isDarkMode}
                />
              </View>
            )}

            {nearbyQuery.isLoading ? (
              <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 12 }} />
            ) : nearbyStops.length === 0 ? (
              <Text style={[styles.emptyText, { color: textMuted }]}>No stops found nearby.</Text>
            ) : (
              <View style={{ gap: theme.spacing.sm }}>
                {nearbyStops.slice(0, 3).map((stop) => (
                  <Pressable
                    key={stop.id}
                    onPress={() => router.push({ pathname: "/stop-details", params: { stopId: String(stop.id) } })}
                    style={[styles.stopRowCard, { backgroundColor: cardBg, borderColor: borderCol }]}
                  >
                    <View style={styles.stopIconCircle}>
                      <MapPin size={18} color={theme.colors.primary} />
                    </View>
                    <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
                      <Text style={[styles.stopRowTitle, { color: textColor }]}>{stop.stop_name}</Text>
                      <Text style={[styles.stopRowSub, { color: textMuted }]}>
                        Sector {stop.sector_code} · {stop.distance_meters}m away
                      </Text>
                    </View>
                    <ChevronRight size={18} color={textMuted} />
                  </Pressable>
                ))}
              </View>
            )}
          </>
        )}

        {/* Next buses (arrivals for the closest stop) */}
        {closestStop && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: textColor }]}>
                Next Arrivals · {closestStop.stop_name}
              </Text>
            </View>

            {arrivalsQuery.isLoading ? (
              <ActivityIndicator color={theme.colors.primary} />
            ) : (
              <View style={[styles.arrivalsCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
                {arrivalsQuery.data?.arrivals && arrivalsQuery.data.arrivals.length > 0 ? (
                  arrivalsQuery.data.arrivals.slice(0, 4).map((arrival: any, i: number) => {
                    const isAC = arrival.bus_type === "ac";
                    const isLive = arrival.status === "live" || arrival.status === "recently_updated";
                    const etaMin = arrival.eta_seconds !== null ? Math.round(arrival.eta_seconds / 60) : null;

                    return (
                      <View
                        key={i}
                        style={[
                          styles.arrivalItem,
                          { borderBottomWidth: i === 3 ? 0 : 1, borderBottomColor: borderCol },
                        ]}
                      >
                        <View style={styles.routeBadge}>
                          <Text style={styles.routeBadgeText}>{arrival.route_number}</Text>
                        </View>
                        <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
                          <Text style={[styles.arrivalDest, { color: textColor }]} numberOfLines={1}>
                            {arrival.destination}
                          </Text>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: theme.spacing.xs, marginTop: 2 }}>
                            <Text style={[styles.badgeStyle, { backgroundColor: isAC ? "rgba(59, 130, 246, 0.1)" : "rgba(100, 116, 139, 0.1)", color: isAC ? theme.colors.acBlue : textMuted }]}>
                              {isAC ? "AC" : "Non-AC"}
                            </Text>
                            <Text style={[styles.badgeStyle, { backgroundColor: isLive ? "rgba(34, 197, 94, 0.1)" : "rgba(100, 116, 139, 0.1)", color: isLive ? theme.colors.liveGreen : textMuted }]}>
                              {isLive ? "Live GPS" : "Scheduled"}
                            </Text>
                          </View>
                        </View>
                        <Text style={[styles.arrivalEta, { color: theme.colors.primary }]}>
                          {etaMin !== null ? `${etaMin} min` : "No ETA"}
                        </Text>
                      </View>
                    );
                  })
                ) : (
                  <Text style={[styles.emptyText, { color: textMuted }]}>No arrivals scheduled.</Text>
                )}
              </View>
            )}
          </>
        )}

        {/* Service Status summary diagnostics */}
        <View style={[styles.serviceStatusCard as any, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Text style={[styles.serviceStatusTitle as any, { color: textColor }]}>Service Diagnostics</Text>
          <View style={styles.diagnosticRow as any}>
            <Text style={[styles.diagnosticLabel as any, { color: textMuted }]}>Transit Mode</Text>
            <Text style={[styles.diagnosticValue as any, { color: textColor }]}>
              {dataMode === "official_live" ? "Official Live Feed" : dataMode === "schedule_only" ? "Verified Timetables" : "Demo Mode (Simulated)"}
            </Text>
          </View>
          <View style={styles.diagnosticRow as any}>
            <Text style={[styles.diagnosticLabel as any, { color: textMuted }]}>API Health</Text>
            <Text style={[styles.diagnosticValue as any, { color: healthQuery.data?.status === "healthy" ? theme.colors.liveGreen : theme.colors.staleAmber }]}>
              {healthQuery.data?.status ?? "Checking..."}
            </Text>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xl * 2,
  },
  warningCard: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.25)",
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: theme.spacing.md,
  },
  warningTitle: {
    fontWeight: "bold",
    fontSize: 14,
    color: theme.colors.disruptionRed,
  },
  warningDesc: {
    fontSize: 12,
    color: "#94a3b8",
    marginTop: 2,
    lineHeight: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.lg,
  },
  greeting: {
    fontSize: 14,
    fontWeight: "600",
    opacity: 0.8,
  },
  modeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    marginTop: 2,
  },
  appName: {
    fontSize: 22,
    fontWeight: "900",
  },
  demoBadge: {
    backgroundColor: "rgba(168, 85, 247, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(168, 85, 247, 0.3)",
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  demoBadgeText: {
    color: theme.colors.demoPurple,
    fontSize: 9,
    fontWeight: "900",
  },
  headerActions: {
    flexDirection: "row",
    gap: theme.spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  alertBar: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  alertBarText: {
    flex: 1,
    color: theme.colors.disruptionRed,
    fontSize: 13,
    fontWeight: "600",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.lg,
  },
  searchText: {
    marginLeft: theme.spacing.md,
    fontSize: 15,
  },
  locationWarning: {
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    flexDirection: "row",
    marginBottom: theme.spacing.lg,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  cardDesc: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  btnRow: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  demoLocationLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  demoLocationText: {
    fontSize: 12,
    color: theme.colors.demoPurple,
    fontWeight: "700",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
  },
  savedPlacesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  savedPlaceBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  savedPlaceLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
  savedPlaceSub: {
    fontSize: 9,
    width: "100%",
    textAlign: "center",
  },
  mapCard: {
    height: 200,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: theme.spacing.lg,
  },
  stopRowCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
  },
  stopIconCircle: {
    width: 36,
    height: 36,
    borderRadius: theme.borderRadius.full,
    backgroundColor: "rgba(245, 158, 11, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  stopRowTitle: {
    fontWeight: "700",
    fontSize: 14,
  },
  stopRowSub: {
    fontSize: 11,
    marginTop: 2,
  },
  arrivalsCard: {
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: theme.spacing.md,
  },
  arrivalItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: theme.spacing.md,
  },
  routeBadge: {
    backgroundColor: theme.colors.primary,
    width: 44,
    height: 36,
    borderRadius: theme.borderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  routeBadgeText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 13,
  },
  arrivalDest: {
    fontWeight: "700",
    fontSize: 14,
  },
  arrivalEta: {
    fontSize: 15,
    fontWeight: "900",
  },
  badgeStyle: {
    fontSize: 9,
    fontWeight: "800",
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  emptyText: {
    textAlign: "center",
    paddingVertical: theme.spacing.lg,
    fontSize: 13,
  },
  serviceStatusCard: {
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginTop: theme.spacing.xl,
  },
  serviceStatusTitle: {
    fontSize: 14,
    fontWeight: "800",
    marginBottom: theme.spacing.md,
  },
  diagnosticRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  diagnosticLabel: {
    fontSize: 12,
  },
  diagnosticValue: {
    fontSize: 12,
    fontWeight: "600",
  },
});
