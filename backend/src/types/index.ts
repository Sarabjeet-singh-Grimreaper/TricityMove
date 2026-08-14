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
}

export interface Route {
  id: number;
  route_number: string;
  route_name: string;
  fare: number;
  coordinates: Coordinate[];
}

export interface Trip {
  id: number;
  route_id: number;
  bus_number: string;
  driver_id: string;
  status: "scheduled" | "active" | "completed" | "cancelled";
}

export interface RouteStop {
  route_id: number;
  stop_id: number;
  stop_sequence: number;
  stop_name?: string;
  sector_code?: string;
  lat?: number;
  lng?: number;
}

export interface TripPlanRequest {
  originStopId: number;
  destinationStopId: number;
}

export interface TripPlanStep {
  type: "walk" | "bus" | "transfer";
  routeNumber?: string;
  routeName?: string;
  fromStop: string;
  toStop: string;
  durationMinutes: number;
  fare?: number;
}

export interface TripPlanOption {
  totalDurationMinutes: number;
  totalFare: number;
  transfers: number;
  steps: TripPlanStep[];
}

export interface Pass {
  id: number;
  pass_code: string;
  pass_type: string;
  amount: number;
  valid_from: string;
  valid_until: string;
  is_active: boolean;
}

export type BusType = "ac" | "non_ac" | "unknown";

export interface LiveBusUpdate {
  tripId: number;
  busNumber: string;
  routeId: number;
  routeNumber: string;
  busType: BusType;
  lat: number;
  lng: number;
  bearing: number;
  speed: number;
  progress: number;
  timestamp: number;
  etas: Array<{ stopId: number; stopName: string; etaMinutes: number }>;
}

export interface NearbyStopResult {
  id: number;
  stop_name: string;
  sector_code: string;
  lat: number;
  lng: number;
  distance_meters: number;
}
