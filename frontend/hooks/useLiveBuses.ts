import { useEffect, useRef, useCallback, useState } from "react";
import { getLiveBusWebSocketUrl, type LiveBus } from "@/lib/api";
import { BusPositionSmoother } from "@/lib/kalmanFilter";
import { useTransitStore } from "@/store/useTransitStore";

interface SmoothedBus extends LiveBus {
  smoothedLat: number;
  smoothedLng: number;
  smoothedBearing: number;
}

export function useLiveBuses(routeId: number | null) {
  const [smoothedBuses, setSmoothedBuses] = useState<SmoothedBus[]>([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const smoothersRef = useRef<Map<number, BusPositionSmoother>>(new Map());
  const wsRef = useRef<WebSocket | null>(null);
  const setLiveBuses = useTransitStore((s) => s.setLiveBuses);
  const setOffline = useTransitStore((s) => s.setOffline);

  const processBuses = useCallback((buses: LiveBus[]) => {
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

  useEffect(() => {
    if (!routeId) {
      setSmoothedBuses([]);
      return;
    }

    const url = getLiveBusWebSocketUrl(routeId);
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setError(null);
      setOffline(false);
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
    };

    ws.onclose = () => {
      setConnected(false);
    };

    return () => {
      ws.close();
      wsRef.current = null;
      smoothersRef.current.clear();
    };
  }, [routeId, processBuses, setOffline]);

  return { smoothedBuses, connected, error };
}

export function useUserLocation() {
  const userLocation = useTransitStore((s) => s.userLocation);
  const setUserLocation = useTransitStore((s) => s.setUserLocation);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestLocation = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const Location = await import("expo-location");
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("Location permission denied");
        setUserLocation({ lat: 30.7333, lng: 76.7794 });
        return;
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setUserLocation({
        lat: loc.coords.latitude,
        lng: loc.coords.longitude,
      });
    } catch {
      setError("Unable to get location");
      setUserLocation({ lat: 30.7333, lng: 76.7794 });
    } finally {
      setLoading(false);
    }
  }, [setUserLocation]);

  return { userLocation, loading, error, requestLocation };
}
