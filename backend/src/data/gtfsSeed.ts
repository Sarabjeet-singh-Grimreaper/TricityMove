/**
 * Tricity Bus GTFS-inspired seed data for Chandigarh / Panchkula / Mohali
 * Coordinates are approximate real-world locations in the Tricity area.
 */

export interface SeedStop {
  stop_name: string;
  sector_code: string;
  lat: number;
  lng: number;
}

export interface SeedRoute {
  route_number: string;
  route_name: string;
  fare: number;
  stopNames: string[];
}

export const STOPS: SeedStop[] = [
  // Major terminals
  { stop_name: "ISBT Sector 17", sector_code: "Sec 17", lat: 30.7412, lng: 76.7814 },
  { stop_name: "ISBT Sector 43", sector_code: "Sec 43", lat: 30.7118, lng: 76.7445 },
  { stop_name: "Panchkula Bus Stand Sec 5", sector_code: "Panchkula Sec 5", lat: 30.6942, lng: 76.8545 },
  { stop_name: "Phase 8 Mohali Bus Stand", sector_code: "Mohali Phase 8", lat: 30.7045, lng: 76.7178 },

  // Route 206 stops
  { stop_name: "Sector 35 Chowk", sector_code: "Sec 35", lat: 30.7289, lng: 76.7698 },
  { stop_name: "Sector 43 Market", sector_code: "Sec 43", lat: 30.7135, lng: 76.7489 },
  { stop_name: "Mohali Phase 7", sector_code: "Mohali Phase 7", lat: 30.6998, lng: 76.7234 },
  { stop_name: "Landran Chowk", sector_code: "Landran", lat: 30.6821, lng: 76.7012 },

  // Route 213 stops
  { stop_name: "Sector 22 Market", sector_code: "Sec 22", lat: 30.7345, lng: 76.7712 },
  { stop_name: "Sector 17 Plaza", sector_code: "Sec 17", lat: 30.7398, lng: 76.7845 },
  { stop_name: "Housing Board Chowk", sector_code: "Sec 29", lat: 30.7212, lng: 76.8012 },

  // Route 11 stops
  { stop_name: "PGI Chandigarh", sector_code: "Sec 12", lat: 30.7621, lng: 76.8012 },
  { stop_name: "Panjab University", sector_code: "Sec 14", lat: 30.7545, lng: 76.7689 },
  { stop_name: "Tribune Chowk", sector_code: "Zirakpur", lat: 30.6512, lng: 76.8189 },
  { stop_name: "Zirakpur Bus Stand", sector_code: "Zirakpur", lat: 30.6421, lng: 76.8234 },

  // Additional connector stops
  { stop_name: "Sector 34", sector_code: "Sec 34", lat: 30.7265, lng: 76.7654 },
  { stop_name: "Sector 20", sector_code: "Sec 20", lat: 30.7365, lng: 76.7754 },
  { stop_name: "Sector 8 Panchkula", sector_code: "Panchkula Sec 8", lat: 30.6989, lng: 76.8489 },
  { stop_name: "Mohali Phase 3", sector_code: "Mohali Phase 3", lat: 30.7089, lng: 76.7123 },
  { stop_name: "Sector 44", sector_code: "Sec 44", lat: 30.7089, lng: 76.7512 },
  { stop_name: "Sector 38 West", sector_code: "Sec 38", lat: 30.7189, lng: 76.7589 },
];

export const ROUTES: SeedRoute[] = [
  {
    route_number: "206",
    route_name: "ISBT 17 → Sector 35 → Sector 43 → Mohali Phase 7 → Landran",
    fare: 20,
    stopNames: [
      "ISBT Sector 17",
      "Sector 35 Chowk",
      "Sector 43 Market",
      "Mohali Phase 7",
      "Landran Chowk",
    ],
  },
  {
    route_number: "213",
    route_name: "ISBT 43 → Sector 22 → Sector 17 → Housing Board → Panchkula Sec 5",
    fare: 18,
    stopNames: [
      "ISBT Sector 43",
      "Sector 22 Market",
      "Sector 17 Plaza",
      "Housing Board Chowk",
      "Panchkula Bus Stand Sec 5",
    ],
  },
  {
    route_number: "11",
    route_name: "PGI → Panjab University → Sector 17 → Tribune Chowk → Zirakpur",
    fare: 25,
    stopNames: [
      "PGI Chandigarh",
      "Panjab University",
      "ISBT Sector 17",
      "Tribune Chowk",
      "Zirakpur Bus Stand",
    ],
  },
];

export const ACTIVE_TRIPS = [
  { route_number: "206", bus_number: "CH-01-AB-2061", driver_id: "DRV-001", bus_type: "ac" },
  { route_number: "206", bus_number: "CH-01-AB-2062", driver_id: "DRV-002", bus_type: "non_ac" },
  { route_number: "213", bus_number: "CH-01-CD-2131", driver_id: "DRV-003", bus_type: "ac" },
  { route_number: "213", bus_number: "CH-01-CD-2132", driver_id: "DRV-004", bus_type: "non_ac" },
  { route_number: "11", bus_number: "CH-01-EF-0111", driver_id: "DRV-005", bus_type: "non_ac" },
  { route_number: "11", bus_number: "CH-01-EF-0112", driver_id: "DRV-006", bus_type: "unknown" },
];

export function buildLineStringWKT(coords: Array<{ lat: number; lng: number }>): string {
  const points = coords.map((c) => `${c.lng} ${c.lat}`).join(", ");
  return `LINESTRING(${points})`;
}

export function buildPointWKT(lat: number, lng: number): string {
  return `POINT(${lng} ${lat})`;
}
