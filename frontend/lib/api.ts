import Constants from "expo-constants";
import { Platform } from "react-native";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  Constants.expoConfig?.extra?.apiUrl ??
  "http://localhost:3001";

const WS_URL =
  process.env.EXPO_PUBLIC_WS_URL ??
  Constants.expoConfig?.extra?.wsUrl ??
  "ws://localhost:3001";

export const isLocalhostNetworkConfigInvalid =
  Platform.OS !== "web" &&
  (API_URL.includes("localhost") || API_URL.includes("127.0.0.1"));

export interface Coordinate {
  lat: number;
  lng: number;
}

export interface BusStop {
  id: number;
  stop_name: string;
  sector_code: string;
  lat: number;
  lng: number;
  distance_meters?: number;
}

export interface Route {
  id: number;
  route_number: string;
  route_name: string;
  fare: number;
}

export interface RouteDetail {
  id: number;
  route_number: string;
  route_name: string;
  fare: number;
  coordinates: Coordinate[];
  stops: Array<{
    stop_id: number;
    stop_name: string;
    sector_code: string;
    stop_sequence: number;
    lat: number;
    lng: number;
  }>;
}

export type BusType = "ac" | "non_ac" | "unknown";

export interface LiveBus {
  tripId: number;
  busNumber: string;
  routeId: number;
  routeNumber?: string;
  busType: BusType;
  lat: number;
  lng: number;
  bearing: number;
  speed: number;
  progress: number;
  timestamp: number;
  etas: Array<{ stopId: number; stopName: string; etaMinutes: number }>;
  source?: "simulated" | "static_schedule" | "official_gtfs" | "official_gtfs_rt" | "operator_api" | "user_report" | "unknown";
  dataMode?: "simulated" | "schedule_only" | "official_live" | "degraded" | "unavailable";
  dataStatus?: "live" | "recent" | "stale" | "simulated" | "unavailable" | "unknown";
  recordedAt?: string;
  receivedAt?: string;
  ageSeconds?: number;
  confidence?: number | null;
  routeMatchStatus?: "matched" | "weak" | "off_route" | "unknown";
  directionStatus?: "correct" | "wrong" | "unknown";
  lastKnownStop?: string;
  nextStop?: string;
}

export interface StopArrival {
  route_id: number;
  route_number: string;
  destination: string;
  vehicle_id: string | null;
  bus_type: BusType;
  eta_seconds: number | null;
  confidence: number;
  status: "live" | "recently_updated" | "stale" | "schedule" | "unavailable";
  basis: "gps_prediction" | "schedule";
  age_seconds: number | null;
}

export interface StopArrivalsResponse {
  stop: BusStop & {
    name_en: string;
    name_hi: string;
    name_pa: string;
    direction: string;
    shelter_available: boolean;
    accessible: boolean;
    landmark_description: string;
    verified_at: string;
  };
  arrivals: StopArrival[];
  last_updated: string;
}

export interface ServiceAlert {
  id: number;
  severity: "info" | "warning" | "critical";
  title: { en: string; hi?: string; pa?: string };
  description: { en: string; hi?: string; pa?: string };
  affected_routes: number[];
  affected_stops: number[];
  start_time: string;
  end_time: string | null;
  status: string;
  source: string;
}

export interface TripPlanOption {
  totalDurationMinutes: number;
  totalFare: number;
  transfers: number;
  steps: Array<{
    type: "walk" | "bus" | "transfer";
    routeNumber?: string;
    routeName?: string;
    fromStop: string;
    toStop: string;
    durationMinutes: number;
    fare?: number;
  }>;
}

export interface PassType {
  type: string;
  name: string;
  amount: number;
  description: string;
}

export interface PurchasedPass {
  id: number;
  passCode: string;
  passType: string;
  amount: number;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
}

class ApiError extends Error {
  constructor(
    public message: string,
    public status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_URL}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(
      (body as { error?: string }).error ?? `Request failed: ${response.status}`,
      response.status
    );
  }

  return response.json() as Promise<T>;
}

export const api = {
  getNearbyStops: (lat: number, lng: number, radius = 1000) =>
    request<{ stops: BusStop[]; count: number }>(
      `/api/stops/nearby?lat=${lat}&lng=${lng}&radius=${radius}`
    ),

  searchStops: (q: string) =>
    request<{ stops: BusStop[] }>(`/api/stops?q=${encodeURIComponent(q)}`),

  getStopArrivals: (stopId: number) =>
    request<StopArrivalsResponse>(`/api/stops/${stopId}/arrivals`),

  getRoutes: (q?: string) =>
    request<{ routes: Route[] }>(
      q ? `/api/routes?q=${encodeURIComponent(q)}` : "/api/routes"
    ),

  getRouteDetail: (routeId: number) =>
    request<{ route: RouteDetail; liveBuses: LiveBus[] }>(
      `/api/routes/${routeId}`
    ),

  planTrip: (originStopId: number, destinationStopId: number) =>
    request<{
      origin: { id: number; name: string };
      destination: { id: number; name: string };
      options: TripPlanOption[];
      count: number;
    }>("/api/trips/plan", {
      method: "POST",
      body: JSON.stringify({ originStopId, destinationStopId }),
    }),

  submitFeedback: (payload: {
    category: string;
    routeId?: number;
    stopId?: number;
    description: string;
    photoUrl?: string | null;
  }) =>
    request<{ message: string; report: any }>("/api/feedback", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getAlerts: (routeId?: number, stopId?: number) => {
    let url = "/api/alerts?active=true";
    if (routeId) url += `&routeId=${routeId}`;
    if (stopId) url += `&stopId=${stopId}`;
    return request<{ alerts: ServiceAlert[]; count: number }>(url);
  },

  getPassTypes: () =>
    request<{ passTypes: PassType[] }>("/api/passes/types"),

  purchasePass: (passType: string) =>
    request<{ pass: PurchasedPass }>("/api/passes/purchase", {
      method: "POST",
      body: JSON.stringify({ passType }),
    }),

  verifyPass: (code: string) =>
    request<{ valid: boolean; pass: PurchasedPass & { serverTime?: string } }>(
      `/api/passes/${encodeURIComponent(code)}/verify`
    ),

  getHealth: () =>
    request<any>("/api/health"),
};

export function getLiveBusWebSocketUrl(routeId: number): string {
  return `${WS_URL}/ws/live-buses?route_id=${routeId}`;
}

export { API_URL, WS_URL };

