import { useEffect, useRef, useCallback, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { getLiveBusWebSocketUrl, api, type LiveBus } from "@/lib/api";
import { BusPositionSmoother } from "@/lib/kalmanFilter";
import { useTransitStore } from "@/store/useTransitStore";
import * as Location from "expo-location";

interface SmoothedBus extends LiveBus {
  smoothedLat: number;
  smoothedLng: number;
  smoothedBearing: number;
}

export type ConnectionState = "connecting" | "connected" | "reconnecting" | "stale" | "offline" | "closed";

export function useLiveBuses(routeId: number | null) {
  const [smoothedBuses, setSmoothedBuses] = useState<SmoothedBus[]>([]);
  const [connectionState, setConnectionState] = useState<ConnectionState>("closed");
  const [error, setError] = useState<string | null>(null);
  
  const smoothersRef = useRef<Map<number, BusPositionSmoother>>(new Map());
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<any>(null);
  const reconnectDelayRef = useRef(1000);
  
  // Stale detection
  const lastUpdateRef = useRef<number>(Date.now());
  const staleIntervalRef = useRef<any>(null);
  
  // REST fallback polling
  const restPollIntervalRef = useRef<any>(null);
  
  const setLiveBuses = useTransitStore((s) => s.setLiveBuses);
  const setOffline = useTransitStore((s) => s.setOffline);

  const processBuses = useCallback((buses: LiveBus[]) => {
    lastUpdateRef.current = Date.now();
    
    // Clear out smoothers for trips that are no longer active
    const activeTripIds = new Set(buses.map(b => b.tripId));
    for (const [tripId] of smoothersRef.current) {
      if (!activeTripIds.has(tripId)) {
        smoothersRef.current.delete(tripId);
      }
    }

    const smoothed: SmoothedBus[] = buses.map((bus) => {
      let smoother = smoothersRef.current.get(bus.tripId);
      if (!smoother) {
        smoother = new BusPositionSmoother(bus.lat, bus.lng, bus.bearing);
        smoothersRef.current.set(bus.tripId, smoother);
      }
      const result = smoother.smooth(bus.lat, bus.lng, bus.bearing);
      return {
        ...bus,
        smoothedLat: result.lat,
        smoothedLng: result.lng,
        smoothedBearing: result.bearing,
      };
    });
    setSmoothedBuses(smoothed);
    setLiveBuses(buses);
  }, [setLiveBuses]);

  // REST Fallback fetcher
  const pollRestFallback = useCallback(async () => {
    if (!routeId) return;
    try {
      const response = await api.getRouteDetail(routeId);
      if (response && Array.isArray(response.liveBuses)) {
        processBuses(response.liveBuses);
      }
    } catch (err) {
      // Ignore polling errors
    }
  }, [routeId, processBuses]);

  const connectWs = useCallback(() => {
    if (!routeId) return;

    if (wsRef.current) {
      wsRef.current.close();
    }

    setConnectionState(reconnectDelayRef.current > 1000 ? "reconnecting" : "connecting");
    const url = getLiveBusWebSocketUrl(routeId);
    
    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnectionState("connected");
        setError(null);
        setOffline(false);
        reconnectDelayRef.current = 1000; // Reset backoff delay
        lastUpdateRef.current = Date.now();

        // Stop REST fallback polling when WebSocket is healthy
        if (restPollIntervalRef.current) {
          clearInterval(restPollIntervalRef.current);
          restPollIntervalRef.current = null;
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data as string);
          if (data.type === "bus_update" && Array.isArray(data.buses)) {
            processBuses(data.buses as LiveBus[]);
          }
        } catch {
          setError("Failed to parse live bus data");
        }
      };

      ws.onerror = () => {
        setError("WebSocket connection error");
        setOffline(true);
        setConnectionState("offline");
        triggerReconnect();
      };

      ws.onclose = () => {
        if (connectionState === "connected") {
          setConnectionState("offline");
        }
        triggerReconnect();
      };
    } catch (e) {
      setError("WebSocket initialization failed");
      triggerReconnect();
    }
  }, [routeId, processBuses, setOffline, connectionState]);

  const triggerReconnect = useCallback(() => {
    if (!routeId) return;
    if (reconnectTimeoutRef.current) return;

    // Start REST fallback polling immediately when offline
    if (!restPollIntervalRef.current) {
      pollRestFallback();
      restPollIntervalRef.current = setInterval(pollRestFallback, 8000);
    }

    reconnectTimeoutRef.current = setTimeout(() => {
      reconnectTimeoutRef.current = null;
      // Exponential backoff up to 16 seconds
      reconnectDelayRef.current = Math.min(reconnectDelayRef.current * 2, 16000);
      connectWs();
    }, reconnectDelayRef.current);
  }, [routeId, connectWs, pollRestFallback]);

  // Handle connection hook lifecycle
  useEffect(() => {
    if (!routeId) {
      setSmoothedBuses([]);
      setConnectionState("closed");
      return;
    }

    connectWs();

    // Start stale updates checker
    staleIntervalRef.current = setInterval(() => {
      const timeSinceUpdate = Date.now() - lastUpdateRef.current;
      if (timeSinceUpdate > 30000) { // 30 seconds stale check
        setConnectionState("stale");
        // Clear old markers if updates stop entirely
        if (timeSinceUpdate > 60000) {
          setSmoothedBuses([]);
        }
      }
    }, 10000);

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (staleIntervalRef.current) {
        clearInterval(staleIntervalRef.current);
      }
      if (restPollIntervalRef.current) {
        clearInterval(restPollIntervalRef.current);
      }
      smoothersRef.current.clear();
    };
  }, [routeId, connectWs]);

  // AppState foreground tracking
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === "active" && routeId) {
        // App returned to foreground, force reset backoff and reconnect
        reconnectDelayRef.current = 1000;
        connectWs();
      }
    };

    const subscription = AppState.addEventListener("change", handleAppStateChange);
    return () => subscription.remove();
  }, [routeId, connectWs]);

  return { smoothedBuses, connectionState, connected: connectionState === "connected", error };
}

export function useUserLocation() {
  const userLocation = useTransitStore((s) => s.userLocation);
  const setUserLocation = useTransitStore((s) => s.setUserLocation);
  const setLocationStatus = useTransitStore((s) => s.setLocationStatus);
  const isDemoLocation = useTransitStore((s) => s.isDemoLocation);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestLocation = useCallback(async () => {
    // If user explicitly enabled a demo location, don't overwrite it with GPS checks
    if (isDemoLocation && userLocation) {
      setLocationStatus("available");
      return;
    }

    setLoading(true);
    setError(null);
    setLocationStatus("searching");
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("Location permission denied");
        setLocationStatus("denied");
        setUserLocation(null);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setUserLocation({
        lat: loc.coords.latitude,
        lng: loc.coords.longitude,
      });
      setLocationStatus("available");
    } catch {
      setError("Unable to get location");
      setLocationStatus("error");
      setUserLocation(null);
    } finally {
      setLoading(false);
    }
  }, [setUserLocation, setLocationStatus, isDemoLocation, userLocation]);

  return { userLocation, loading, error, requestLocation };
}
