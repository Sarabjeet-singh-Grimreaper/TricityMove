import React, { useState, useEffect, useMemo } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, FlatList, ActivityIndicator, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useTransitStore } from "@/store/useTransitStore";
import { Search, MapPin, ChevronRight, AlertCircle, Compass, X } from "lucide-react-native";
import { api, type BusStop, type Route as RouteType } from "@/lib/api";
import { theme } from "@/lib/theme";
import { ScreenContainer, FilterChip, LoadingSkeleton } from "@/components/SharedComponents";

export default function ExploreScreen() {
  const router = useRouter();
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  
  // Filter states
  const [busTypeFilter, setBusTypeFilter] = useState<"all" | "ac" | "non_ac">("all");
  const [regionFilter, setRegionFilter] = useState<"all" | "chandigarh" | "mohali" | "panchkula">("all");

  const textColor = isDarkMode ? theme.colors.text.dark : theme.colors.text.light;
  const mutedText = isDarkMode ? theme.colors.text.mutedDark : theme.colors.text.mutedLight;
  const bgCard = isDarkMode ? theme.colors.card.dark : theme.colors.card.light;
  const borderCol = isDarkMode ? theme.colors.border.dark : theme.colors.border.light;

  // Debounce search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchText);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchText]);

  const hasQuery = debouncedSearch.trim().length >= 2;

  // Search Queries
  const stopsQuery = useQuery({
    queryKey: ["explore-stops", debouncedSearch],
    queryFn: () => api.searchStops(debouncedSearch),
    enabled: hasQuery,
  });

  const routesQuery = useQuery({
    queryKey: ["explore-routes", debouncedSearch],
    queryFn: () => api.getRoutes(debouncedSearch),
    enabled: hasQuery,
  });

  const isLoading = (stopsQuery.isLoading && hasQuery) || (routesQuery.isLoading && hasQuery);
  const isError = stopsQuery.isError || routesQuery.isError;

  // Filters logic
  const filteredRoutes = useMemo(() => {
    let list = routesQuery.data?.routes ?? [];
    return list; // Route details are simple, we can filter them by name/code
  }, [routesQuery.data]);

  const filteredStops = useMemo(() => {
    let list = stopsQuery.data?.stops ?? [];
    
    // Filter by Region (Chandigarh / Mohali / Panchkula)
    if (regionFilter !== "all") {
      list = list.filter((stop) => {
        const name = stop.stop_name.toLowerCase();
        const sector = stop.sector_code.toLowerCase();
        if (regionFilter === "mohali") return name.includes("mohali") || sector.includes("phase");
        if (regionFilter === "panchkula") return name.includes("panchkula");
        if (regionFilter === "chandigarh") return !name.includes("mohali") && !name.includes("panchkula") && !sector.includes("phase");
        return true;
      });
    }
    return list;
  }, [stopsQuery.data, regionFilter]);

  const popularDestinations = [
    { label: "ISBT 17", q: "ISBT Sector 17" },
    { label: "ISBT 43", q: "ISBT Sector 43" },
    { label: "PGI Chandigarh", q: "PGI" },
    { label: "Landran Chowk", q: "Landran" },
  ];

  const navigateToStop = (stopId: number) => {
    router.push({ pathname: "/stop-details", params: { stopId } });
  };

  const navigateToRoute = (routeId: number) => {
    router.push({ pathname: "/route-details", params: { routeId } });
  };

  const renderContent = () => {
    if (!hasQuery) {
      return (
        <View style={styles.suggestionsContainer}>
          <Compass size={48} color={theme.colors.primary} style={{ opacity: 0.8, alignSelf: "center", marginBottom: theme.spacing.md }} />
          <Text style={[styles.suggestHeading, { color: textColor }]}>Explore Tricity Transit</Text>
          <Text style={[styles.suggestDesc, { color: mutedText }]}>
            Search routes, stops, sectors, or landmarks across Chandigarh, Mohali, and Panchkula.
          </Text>
          
          <Text style={[styles.popularTitle, { color: textColor }]}>Popular Destinations</Text>
          <View style={styles.popularGrid}>
            {popularDestinations.map((dest) => (
              <Pressable
                key={dest.label}
                onPress={() => setSearchText(dest.q)}
                style={[styles.popularChip, { backgroundColor: bgCard, borderColor: borderCol }]}
              >
                <MapPin size={12} color={theme.colors.primary} />
                <Text style={[styles.popularLabel, { color: textColor }]}>{dest.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      );
    }

    if (isLoading) {
      return <LoadingSkeleton />;
    }

    if (isError) {
      return (
        <View style={styles.centerBox}>
          <AlertCircle size={48} color={theme.colors.disruptionRed} />
          <Text style={[styles.errorTitle, { color: textColor }]}>Search failed</Text>
          <Text style={[styles.errorDesc, { color: mutedText }]}>
            Unable to connect to transit server. Please check your connection.
          </Text>
        </View>
      );
    }

    if (filteredRoutes.length === 0 && filteredStops.length === 0) {
      return (
        <View style={styles.centerBox}>
          <Text style={[styles.errorTitle, { color: textColor }]}>No results found</Text>
          <Text style={[styles.errorDesc, { color: mutedText }]}>
            No stops or routes matching "{debouncedSearch}" were found in the database.
          </Text>
        </View>
      );
    }

    const sections = [
      ...(filteredRoutes.length > 0 ? [{ type: "header", title: "Routes" }, ...filteredRoutes.map(r => ({ type: "route", data: r }))] : []),
      ...(filteredStops.length > 0 ? [{ type: "header", title: "Bus Stops" }, ...filteredStops.map(s => ({ type: "stop", data: s }))] : []),
    ];

    return (
      <FlatList
        data={sections}
        keyExtractor={(item, idx) => `${item.type}-${idx}`}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          if (item.type === "header") {
            return (
              <Text style={styles.sectionHeaderTitle}>
                {(item as any).title}
              </Text>
            );
          }

          if (item.type === "route") {
            const route = (item as any).data as RouteType;
            return (
              <Pressable
                onPress={() => navigateToRoute(route.id)}
                style={[styles.resultCard, { backgroundColor: bgCard, borderColor: borderCol }]}
              >
                <View style={styles.routeBadge}>
                  <Text style={styles.routeBadgeText}>Route {route.route_number}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
                  <Text style={[styles.resultTitle, { color: textColor }]} numberOfLines={1}>
                    {route.route_name}
                  </Text>
                  <Text style={[styles.resultSub, { color: mutedText }]}>
                    Fare: ₹{route.fare} · Scheduled
                  </Text>
                </View>
                <ChevronRight size={18} color={theme.colors.primary} />
              </Pressable>
            );
          }

          const stop = (item as any).data as BusStop;
          return (
            <Pressable
              onPress={() => navigateToStop(stop.id)}
              style={[styles.resultCard, { backgroundColor: bgCard, borderColor: borderCol }]}
            >
              <View style={styles.stopIconCircle}>
                <MapPin size={16} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
                <Text style={[styles.resultTitle, { color: textColor }]} numberOfLines={1}>
                  {stop.stop_name}
                </Text>
                <Text style={[styles.resultSub, { color: mutedText }]}>
                  Sector {stop.sector_code} · {stop.distance_meters ? `${stop.distance_meters}m away` : "Chandigarh Transit"}
                </Text>
              </View>
              <ChevronRight size={18} color={theme.colors.primary} />
            </Pressable>
          );
        }}
      />
    );
  };

  return (
    <ScreenContainer edges={["top", "bottom"]}>
      <View style={styles.wrapper}>
        {/* Search input block */}
        <View style={[styles.searchBox, { backgroundColor: bgCard, borderColor: borderCol }]}>
          <Search size={20} color={theme.colors.primary} />
          <TextInput
            placeholder="Search routes, stops, sectors..."
            placeholderTextColor={mutedText}
            value={searchText}
            onChangeText={setSearchText}
            autoFocus={true}
            style={[styles.input, { color: textColor }]}
          />
          {searchText.length > 0 && (
            <Pressable onPress={() => setSearchText("")} style={styles.clearBtn}>
              <X size={16} color={mutedText} />
            </Pressable>
          )}
        </View>

        {/* Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <FilterChip
            label="All Regions"
            selected={regionFilter === "all"}
            onPress={() => setRegionFilter("all")}
          />
          <FilterChip
            label="Chandigarh"
            selected={regionFilter === "chandigarh"}
            onPress={() => setRegionFilter("chandigarh")}
          />
          <FilterChip
            label="Mohali"
            selected={regionFilter === "mohali"}
            onPress={() => setRegionFilter("mohali")}
          />
          <FilterChip
            label="Panchkula"
            selected={regionFilter === "panchkula"}
            onPress={() => setRegionFilter("panchkula")}
          />
        </ScrollView>

        {/* Results */}
        <View style={{ flex: 1 }}>{renderContent()}</View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: theme.spacing.md,
    height: 48,
    marginBottom: theme.spacing.sm,
  },
  input: {
    flex: 1,
    marginLeft: theme.spacing.sm,
    fontSize: 15,
  },
  clearBtn: {
    padding: theme.spacing.xs,
  },
  filterRow: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
    marginTop: theme.spacing.xs,
  },
  suggestionsContainer: {
    marginTop: theme.spacing.xl,
    paddingHorizontal: theme.spacing.md,
  },
  suggestHeading: {
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },
  suggestDesc: {
    fontSize: 13,
    textAlign: "center",
    marginTop: theme.spacing.sm,
    lineHeight: 18,
    marginBottom: theme.spacing.xl,
  },
  popularTitle: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: theme.spacing.md,
  },
  popularGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
  },
  popularChip: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.full,
    gap: theme.spacing.xs,
  },
  popularLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  centerBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.xl,
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: "700",
    marginTop: theme.spacing.md,
  },
  errorDesc: {
    fontSize: 13,
    textAlign: "center",
    marginTop: theme.spacing.xs,
    lineHeight: 18,
  },
  sectionHeaderTitle: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: theme.colors.primary,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  resultCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  routeBadge: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
  },
  routeBadgeText: {
    color: theme.colors.primary,
    fontWeight: "700",
    fontSize: 12,
  },
  resultTitle: {
    fontWeight: "700",
    fontSize: 14,
  },
  resultSub: {
    fontSize: 11,
    marginTop: 2,
  },
  stopIconCircle: {
    width: 36,
    height: 36,
    borderRadius: theme.borderRadius.full,
    backgroundColor: "rgba(245, 158, 11, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
});
