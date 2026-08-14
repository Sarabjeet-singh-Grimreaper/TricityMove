import { create } from "zustand";
import type { BusStop, LiveBus, Route, Coordinate } from "@/lib/api";

interface TransitState {
  userLocation: Coordinate | null;
  nearbyStops: BusStop[];
  selectedRoute: Route | null;
  liveBuses: LiveBus[];
  isDarkMode: boolean;
  isOffline: boolean;
  searchQuery: string;
  language: "en" | "hi" | "pa";
  hasCompletedOnboarding: boolean;

  setUserLocation: (location: Coordinate | null) => void;
  setNearbyStops: (stops: BusStop[]) => void;
  setSelectedRoute: (route: Route | null) => void;
  setLiveBuses: (buses: LiveBus[]) => void;
  updateLiveBus: (bus: LiveBus) => void;
  toggleDarkMode: () => void;
  setOffline: (offline: boolean) => void;
  setSearchQuery: (query: string) => void;
  setLanguage: (lang: "en" | "hi" | "pa") => void;
  setHasCompletedOnboarding: (completed: boolean) => void;
}

export const useTransitStore = create<TransitState>((set) => ({
  userLocation: null,
  nearbyStops: [],
  selectedRoute: null,
  liveBuses: [],
  isDarkMode: true,
  isOffline: false,
  searchQuery: "",
  language: "en",
  hasCompletedOnboarding: false,

  setUserLocation: (location) => set({ userLocation: location }),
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
  toggleDarkMode: () => set((state) => ({ isDarkMode: !state.isDarkMode })),
  setOffline: (offline) => set({ isOffline: offline }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setLanguage: (lang) => set({ language: lang }),
  setHasCompletedOnboarding: (completed) => set({ hasCompletedOnboarding: completed }),
}));

