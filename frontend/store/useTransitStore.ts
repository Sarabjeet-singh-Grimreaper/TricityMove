import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { BusStop, LiveBus, Route, Coordinate } from "@/lib/api";

export interface SavedPlace {
  id: string; // "home", "work", "college", or uuid for custom
  label: string;
  stopName: string;
  lat: number;
  lng: number;
  stopId?: number;
}

export interface RecentJourney {
  id: string;
  fromStopName: string;
  toStopName: string;
  fromStopId: number;
  toStopId: number;
  timestamp: number;
}

interface TransitState {
  // Non-persisted state
  userLocation: Coordinate | null;
  isDemoLocation: boolean;
  nearbyStops: BusStop[];
  selectedRoute: Route | null;
  liveBuses: LiveBus[];
  isOffline: boolean;
  searchQuery: string;
  locationStatus: "searching" | "available" | "denied" | "error";

  // Persisted state
  isDarkMode: boolean;
  language: "en" | "hi" | "pa";
  hasCompletedOnboarding: boolean;
  savedPlaces: SavedPlace[];
  recentJourneys: RecentJourney[];
  favouriteRoutes: number[]; // route IDs

  // Actions
  setUserLocation: (location: Coordinate | null) => void;
  setIsDemoLocation: (val: boolean) => void;
  setLocationStatus: (status: "searching" | "available" | "denied" | "error") => void;
  setNearbyStops: (stops: BusStop[]) => void;
  setSelectedRoute: (route: Route | null) => void;
  setLiveBuses: (buses: LiveBus[]) => void;
  updateLiveBus: (bus: LiveBus) => void;
  toggleDarkMode: () => void;
  setOffline: (offline: boolean) => void;
  setSearchQuery: (query: string) => void;
  setLanguage: (lang: "en" | "hi" | "pa") => void;
  setHasCompletedOnboarding: (completed: boolean) => void;
  
  // Persisted Actions
  savePlace: (place: SavedPlace) => void;
  deleteSavedPlace: (id: string) => void;
  addRecentJourney: (journey: Omit<RecentJourney, "id" | "timestamp">) => void;
  clearRecentJourneys: () => void;
  toggleFavouriteRoute: (routeId: number) => void;
}

export const useTransitStore = create<TransitState>()(
  persist(
    (set) => ({
      // Non-persisted initial values
      userLocation: null,
      isDemoLocation: false,
      nearbyStops: [],
      selectedRoute: null,
      liveBuses: [],
      isOffline: false,
      searchQuery: "",
      locationStatus: "searching",

      // Persisted initial values
      isDarkMode: true,
      language: "en",
      hasCompletedOnboarding: false,
      savedPlaces: [
        { id: "home", label: "Home", stopName: "Not set", lat: 0, lng: 0 },
        { id: "work", label: "Work", stopName: "Not set", lat: 0, lng: 0 },
        { id: "college", label: "College", stopName: "Not set", lat: 0, lng: 0 },
      ],
      recentJourneys: [],
      favouriteRoutes: [],

      // Non-persisted Setters
      setUserLocation: (location) => set({ userLocation: location }),
      setIsDemoLocation: (val) => set({ isDemoLocation: val }),
      setLocationStatus: (status) => set({ locationStatus: status }),
      setNearbyStops: (stops) => set({ nearbyStops: stops }),
      setSelectedRoute: (route) => set({ selectedRoute: route }),
      setLiveBuses: (buses) => set({ liveBuses: buses }),
      updateLiveBus: (bus) =>
        set((state) => {
          const idx = state.liveBuses.findIndex((b) => b.tripId === bus.tripId);
          if (idx === -1) {
            return { liveBuses: [...state.liveBuses, bus] };
          }
          const updated = [...state.liveBuses];
          updated[idx] = bus;
          return { liveBuses: updated };
        }),
      setOffline: (offline) => set({ isOffline: offline }),
      setSearchQuery: (query) => set({ searchQuery: query }),

      // Persisted Setters
      toggleDarkMode: () => set((state) => ({ isDarkMode: !state.isDarkMode })),
      setLanguage: (lang) => set({ language: lang }),
      setHasCompletedOnboarding: (completed) => set({ hasCompletedOnboarding: completed }),

      savePlace: (place) =>
        set((state) => ({
          savedPlaces: state.savedPlaces.map((p) => (p.id === place.id ? place : p)),
        })),

      deleteSavedPlace: (id) =>
        set((state) => ({
          savedPlaces: state.savedPlaces.map((p) =>
            p.id === id ? { ...p, stopName: "Not set", lat: 0, lng: 0, stopId: undefined } : p
          ),
        })),

      addRecentJourney: (journey) =>
        set((state) => {
          const newJourney: RecentJourney = {
            ...journey,
            id: Math.random().toString(36).substring(7),
            timestamp: Date.now(),
          };
          const filtered = state.recentJourneys.filter(
            (j) =>
              !(j.fromStopId === journey.fromStopId && j.toStopId === journey.toStopId)
          );
          return {
            recentJourneys: [newJourney, ...filtered].slice(0, 10), // keep top 10
          };
        }),

      clearRecentJourneys: () => set({ recentJourneys: [] }),

      toggleFavouriteRoute: (routeId) =>
        set((state) => {
          const exists = state.favouriteRoutes.includes(routeId);
          return {
            favouriteRoutes: exists
              ? state.favouriteRoutes.filter((id) => id !== routeId)
              : [...state.favouriteRoutes, routeId],
          };
        }),
    }),
    {
      name: "tricity-transit-storage",
      storage: createJSONStorage(() => AsyncStorage),
      // Only persist the following fields
      partialize: (state) => ({
        isDarkMode: state.isDarkMode,
        language: state.language,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        savedPlaces: state.savedPlaces,
        recentJourneys: state.recentJourneys,
        favouriteRoutes: state.favouriteRoutes,
      }),
    }
  )
);
