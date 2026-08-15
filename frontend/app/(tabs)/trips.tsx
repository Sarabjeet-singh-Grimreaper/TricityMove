import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, FlatList, TextInput, Alert } from "react-native";
import { useTransitStore, type SavedPlace } from "@/store/useTransitStore";
import { Map, ArrowRight, Star, Clock, Trash2, Edit2, Check, ChevronRight } from "lucide-react-native";
import { useRouter } from "expo-router";
import { theme } from "@/lib/theme";
import { ScreenContainer, PrimaryButton, SecondaryButton } from "@/components/SharedComponents";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export default function TripsScreen() {
  const router = useRouter();
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  
  const savedPlaces = useTransitStore((s) => s.savedPlaces);
  const savePlace = useTransitStore((s) => s.savePlace);
  const deleteSavedPlace = useTransitStore((s) => s.deleteSavedPlace);
  
  const recentJourneys = useTransitStore((s) => s.recentJourneys);
  const clearRecentJourneys = useTransitStore((s) => s.clearRecentJourneys);
  
  const favouriteRoutes = useTransitStore((s) => s.favouriteRoutes);
  const toggleFavouriteRoute = useTransitStore((s) => s.toggleFavouriteRoute);

  const [editingPlace, setEditingPlace] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [showStopSearch, setShowStopSearch] = useState<string | null>(null);
  const [stopQueryText, setStopQueryText] = useState("");

  const textColor = isDarkMode ? theme.colors.text.dark : theme.colors.text.light;
  const mutedText = isDarkMode ? theme.colors.text.mutedDark : theme.colors.text.mutedLight;
  const bgCard = isDarkMode ? theme.colors.card.dark : theme.colors.card.light;
  const borderCol = isDarkMode ? theme.colors.border.dark : theme.colors.border.light;

  const searchStopsQuery = useQuery({
    queryKey: ["trips-stop-search", stopQueryText],
    queryFn: () => api.searchStops(stopQueryText),
    enabled: stopQueryText.length >= 2,
  });

  const handleStartEdit = (place: SavedPlace) => {
    setEditingPlace(place.id);
    setEditingText(place.label);
  };

  const handleSaveLabel = (id: string) => {
    if (editingText.trim().length === 0) return;
    const existing = savedPlaces.find((p) => p.id === id);
    if (existing) {
      savePlace({ ...existing, label: editingText });
    }
    setEditingPlace(null);
  };

  const handleSelectStop = (placeId: string, stop: any) => {
    const existing = savedPlaces.find((p) => p.id === placeId);
    if (existing) {
      savePlace({
        ...existing,
        stopName: stop.stop_name,
        stopId: stop.id,
        lat: stop.lat,
        lng: stop.lng,
      });
    }
    setShowStopSearch(null);
    setStopQueryText("");
  };

  return (
    <ScreenContainer edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: textColor }]}>Saved & Recent Journeys</Text>

        {/* Quick planner link */}
        <Pressable
          onPress={() => router.push("/trip-planner")}
          style={[styles.planCard, { backgroundColor: bgCard, borderColor: borderCol }]}
        >
          <View style={styles.cardHeader}>
            <Map size={24} color={theme.colors.primary} />
            <View style={{ marginLeft: theme.spacing.md, flex: 1 }}>
              <Text style={[styles.cardTitle, { color: textColor }]}>Plan a Journey</Text>
              <Text style={[styles.cardDesc, { color: mutedText }]}>
                Find direct routes and transfer timings
              </Text>
            </View>
            <ArrowRight size={18} color={theme.colors.primary} />
          </View>
        </Pressable>

        {/* Saved Places section */}
        <Text style={[styles.sectionTitle, { color: textColor }]}>Saved Places</Text>
        <View style={{ gap: theme.spacing.sm }}>
          {savedPlaces.map((place) => {
            const isEditing = editingPlace === place.id;
            const isSearching = showStopSearch === place.id;
            const hasStop = place.stopName !== "Not set";

            return (
              <View key={place.id} style={[styles.placeCard, { backgroundColor: bgCard, borderColor: borderCol }]}>
                <View style={styles.placeHeader}>
                  {isEditing ? (
                    <TextInput
                      value={editingText}
                      onChangeText={setEditingText}
                      style={[styles.inputEdit, { color: textColor, borderColor: borderCol }]}
                      autoFocus
                    />
                  ) : (
                    <Text style={[styles.placeLabel, { color: textColor }]}>{place.label}</Text>
                  )}

                  <View style={styles.actionButtons}>
                    {isEditing ? (
                      <Pressable onPress={() => handleSaveLabel(place.id)} style={styles.iconButton}>
                        <Check size={16} color={theme.colors.liveGreen} />
                      </Pressable>
                    ) : (
                      <Pressable onPress={() => handleStartEdit(place)} style={styles.iconButton}>
                        <Edit2 size={16} color={mutedText} />
                      </Pressable>
                    )}
                    {hasStop && (
                      <Pressable onPress={() => deleteSavedPlace(place.id)} style={styles.iconButton}>
                        <Trash2 size={16} color={theme.colors.disruptionRed} />
                      </Pressable>
                    )}
                  </View>
                </View>

                {isSearching ? (
                  <View style={{ marginTop: theme.spacing.sm }}>
                    <TextInput
                      placeholder="Search bus stops..."
                      placeholderTextColor={mutedText}
                      value={stopQueryText}
                      onChangeText={setStopQueryText}
                      style={[styles.searchInput, { color: textColor, borderColor: borderCol }]}
                    />
                    {searchStopsQuery.data?.stops && searchStopsQuery.data.stops.length > 0 && (
                      <View style={[styles.searchResults, { borderColor: borderCol }]}>
                        {searchStopsQuery.data.stops.slice(0, 4).map((stop: any) => (
                          <Pressable
                            key={stop.id}
                            onPress={() => handleSelectStop(place.id, stop)}
                            style={[styles.searchResultItem, { borderBottomColor: borderCol }]}
                          >
                            <Text style={[styles.searchResultText, { color: textColor }]}>{stop.stop_name}</Text>
                            <Text style={{ fontSize: 10, color: mutedText }}>Sector {stop.sector_code}</Text>
                          </Pressable>
                        ))}
                      </View>
                    )}
                    <Pressable onPress={() => setShowStopSearch(null)} style={{ marginTop: theme.spacing.sm }}>
                      <Text style={{ color: theme.colors.disruptionRed, fontSize: 12, fontWeight: "600" }}>Cancel</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.placeBody}>
                    <Text style={[styles.placeStopName, { color: hasStop ? textColor : mutedText }]}>
                      {place.stopName}
                    </Text>
                    {!hasStop && (
                      <Pressable
                        onPress={() => setShowStopSearch(place.id)}
                        style={[styles.linkBtn, { backgroundColor: "rgba(245, 158, 11, 0.1)" }]}
                      >
                        <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: "bold" }}>Set Stop</Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {/* Favorite Routes */}
        <Text style={[styles.sectionTitle, { color: textColor }]}>Favorite Routes</Text>
        {favouriteRoutes.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: bgCard, borderColor: borderCol }]}>
            <Star size={24} color={mutedText} />
            <Text style={[styles.emptyBoxText, { color: mutedText }]}>
              No favorite routes yet. Star routes from their details screen.
            </Text>
          </View>
        ) : (
          <View style={{ gap: theme.spacing.sm }}>
            {favouriteRoutes.map((routeId) => (
              <Pressable
                key={routeId}
                onPress={() => router.push({ pathname: "/route-details", params: { routeId: String(routeId) } })}
                style={[styles.routeRow, { backgroundColor: bgCard, borderColor: borderCol }]}
              >
                <View style={styles.routeBadge}>
                  <Text style={styles.routeBadgeText}>Route {routeId}</Text>
                </View>
                <Text style={[styles.routeRowText, { color: textColor }]}>Navigate Route Details</Text>
                <Pressable onPress={() => toggleFavouriteRoute(routeId)} style={{ padding: 4 }}>
                  <Star size={18} color={theme.colors.primary} fill={theme.colors.primary} />
                </Pressable>
              </Pressable>
            ))}
          </View>
        )}

        {/* Recent Journeys */}
        <View style={styles.recentHeader}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>Recent Journeys</Text>
          {recentJourneys.length > 0 && (
            <Pressable onPress={clearRecentJourneys}>
              <Text style={{ color: theme.colors.disruptionRed, fontSize: 12, fontWeight: "700" }}>Clear All</Text>
            </Pressable>
          )}
        </View>

        {recentJourneys.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: bgCard, borderColor: borderCol }]}>
            <Clock size={24} color={mutedText} />
            <Text style={[styles.emptyBoxText, { color: mutedText }]}>
              No recent journeys listed.
            </Text>
          </View>
        ) : (
          <View style={{ gap: theme.spacing.sm }}>
            {recentJourneys.map((journey) => (
              <Pressable
                key={journey.id}
                onPress={() =>
                  router.push({
                    pathname: "/trip-planner",
                    params: {
                      originId: String(journey.fromStopId),
                      destId: String(journey.toStopId),
                    },
                  })
                }
                style={[styles.journeyCard, { backgroundColor: bgCard, borderColor: borderCol }]}
              >
                <Clock size={16} color={mutedText} />
                <View style={{ flex: 1, marginLeft: theme.spacing.sm }}>
                  <Text style={[styles.journeyText, { color: textColor }]}>
                    {journey.fromStopName} → {journey.toStopName}
                  </Text>
                  <Text style={{ fontSize: 10, color: mutedText }}>
                    {new Date(journey.timestamp).toLocaleDateString()}
                  </Text>
                </View>
                <ChevronRight size={16} color={theme.colors.primary} />
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl * 2,
  },
  title: {
    fontSize: 18,
    fontWeight: "900",
    marginBottom: theme.spacing.md,
  },
  planCard: {
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  cardDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  placeCard: {
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
  },
  placeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  placeLabel: {
    fontSize: 14,
    fontWeight: "700",
  },
  actionButtons: {
    flexDirection: "row",
    gap: theme.spacing.sm,
  },
  iconButton: {
    padding: 6,
  },
  inputEdit: {
    fontSize: 14,
    fontWeight: "700",
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    flex: 1,
    marginRight: 8,
  },
  placeBody: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: theme.spacing.sm,
  },
  placeStopName: {
    fontSize: 13,
    flex: 1,
  },
  linkBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 38,
    fontSize: 13,
  },
  searchResults: {
    borderWidth: 1,
    borderRadius: 8,
    marginTop: 4,
    overflow: "hidden",
  },
  searchResultItem: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  searchResultText: {
    fontSize: 13,
    fontWeight: "600",
  },
  emptyBox: {
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing.sm,
  },
  emptyBoxText: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 16,
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
  },
  routeBadge: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  routeBadgeText: {
    color: theme.colors.primary,
    fontSize: 11,
    fontWeight: "700",
  },
  routeRowText: {
    flex: 1,
    marginLeft: theme.spacing.md,
    fontSize: 13,
    fontWeight: "600",
  },
  recentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  journeyCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
  },
  journeyText: {
    fontSize: 13,
    fontWeight: "600",
  },
});
