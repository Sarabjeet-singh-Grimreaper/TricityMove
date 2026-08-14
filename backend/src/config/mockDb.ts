import { STOPS, ROUTES, ACTIVE_TRIPS, buildLineStringWKT } from "../data/gtfsSeed.js";

// HINDI / PUNJABI Stop name translation lookup
const HINDI_TRANSLATIONS: Record<string, string> = {
  "ISBT Sector 17": "आईएसबीटी सेक्टर 17",
  "ISBT Sector 43": "आईएसबीटी सेक्टर 43",
  "Panchkula Bus Stand Sec 5": "पंचकुला बस स्टैंड सेक्टर 5",
  "Phase 8 Mohali Bus Stand": "फेज 8 मोहाली बस स्टैंड",
  "Sector 35 Chowk": "सेक्टर 35 चौक",
  "Sector 43 Market": "सेक्टर 43 मार्केट",
  "Mohali Phase 7": "मोहाली फेज 7",
  "Landran Chowk": "लांडरा चौक",
  "Sector 22 Market": "सेक्टर 22 मार्केट",
  "Sector 17 Plaza": "सेक्टर 17 प्लाजा",
  "Housing Board Chowk": "हाउसिंग बोर्ड चौक",
  "PGI Chandigarh": "पीजीआई चंडीगढ़",
  "Panjab University": "पंजाब यूनिवर्सिटी",
  "Tribune Chowk": "ट्रिब्यून चौक",
  "Zirakpur Bus Stand": "जीरकपुर बस स्टैंड",
  "Sector 34": "सेक्टर 34",
  "Sector 20": "सेक्टर 20",
  "Sector 8 Panchkula": "सेक्टर 8 पंचकुला",
  "Mohali Phase 3": "मोहाली फेज 3",
  "Sector 44": "सेक्टर 44",
  "Sector 38 West": "सेक्टर 38 वेस्ट",
};

const PUNJABI_TRANSLATIONS: Record<string, string> = {
  "ISBT Sector 17": "ਆਈਐਸਬੀਟੀ ਸੈਕਟਰ 17",
  "ISBT Sector 43": "ਆਈਐਸਬੀਟੀ ਸੈਕਟਰ 43",
  "Panchkula Bus Stand Sec 5": "ਪੰਚਕੂਲਾ ਬੱਸ ਸਟੈਂਡ ਸੈਕਟਰ 5",
  "Phase 8 Mohali Bus Stand": "ਫੇਜ਼ 8 ਮੋਹਾਲੀ ਬੱਸ ਸਟੈਂਡ",
  "Sector 35 Chowk": "ਸੈਕਟਰ 35 ਚੌਂਕ",
  "Sector 43 Market": "ਸੈਕਟਰ 43 ਮਾਰਕੀਟ",
  "Mohali Phase 7": "ਮੋਹਾਲੀ ਫੇਜ਼ 7",
  "Landran Chowk": "ਲਾਂਡਰਾ ਚੌਂਕ",
  "Sector 22 Market": "ਸੈਕਟਰ 22 ਮਾਰਕੀਟ",
  "Sector 17 Plaza": "ਸੈਕਟਰ 17 ਪਲਾਜ਼ਾ",
  "Housing Board Chowk": "ਹਾਊਸਿੰਗ ਬੋਰਡ ਚੌਂਕ",
  "PGI Chandigarh": "ਪੀਜੀਆਈ ਚੰਡੀਗੜ੍ਹ",
  "Panjab University": "ਪੰਜਾਬ ਯੂਨੀਵਰਸਿਟੀ",
  "Tribune Chowk": "ਟ੍ਰਿਬਿਊਨ ਚੌਂਕ",
  "Zirakpur Bus Stand": "ਜ਼ੀਰਕਪੁਰ ਬੱਸ ਸਟੈਂਡ",
  "Sector 34": "ਸੈਕਟਰ 34",
  "Sector 20": "ਸੈਕਟਰ 20",
  "Sector 8 Panchkula": "ਸੈਕਟਰ 8 ਪੰਚਕੂਲਾ",
  "Mohali Phase 3": "ਮੋਹਾਲੀ ਫੇਜ਼ 3",
  "Sector 44": "ਸੈਕਟਰ 44",
  "Sector 38 West": "ਸੈਕਟਰ 38 ਵੈਸਟ",
};

// Setup mock memory database
const mockStops = STOPS.map((stop, index) => {
  const nameEn = stop.stop_name;
  return {
    id: index + 1,
    stop_name: nameEn,
    sector_code: stop.sector_code,
    lat: stop.lat,
    lng: stop.lng,
    name_en: nameEn,
    name_hi: HINDI_TRANSLATIONS[nameEn] || nameEn,
    name_pa: PUNJABI_TRANSLATIONS[nameEn] || nameEn,
    direction: nameEn.includes("ISBT") ? "Terminal" : "Inbound",
    shelter_available: null,
    accessible: null,
    landmark_description: `Near ${stop.sector_code} market/landmark`,
    verified_at: new Date(),
  };
});

const mockRoutes = ROUTES.map((route, index) => {
  const routeCoords = route.stopNames.map((name) => {
    const s = mockStops.find((st) => st.stop_name === name);
    return { lat: s?.lat ?? 30.7, lng: s?.lng ?? 76.7 };
  });
  return {
    id: index + 1,
    route_number: route.route_number,
    route_name: route.route_name,
    fare: route.fare,
    polyline_path: buildLineStringWKT(routeCoords),
  };
});

const mockRouteStops: Array<{
  id: number;
  route_id: number;
  stop_id: number;
  stop_sequence: number;
}> = [];

let routeStopId = 1;
ROUTES.forEach((route, rIndex) => {
  route.stopNames.forEach((name, sIndex) => {
    const s = mockStops.find((st) => st.stop_name === name);
    if (s) {
      mockRouteStops.push({
        id: routeStopId++,
        route_id: rIndex + 1,
        stop_id: s.id,
        stop_sequence: sIndex + 1,
      });
    }
  });
});

const mockTrips = ACTIVE_TRIPS.map((trip, index) => {
  const r = mockRoutes.find((route) => route.route_number === trip.route_number);
  return {
    id: index + 1,
    route_id: r?.id ?? 1,
    bus_number: trip.bus_number,
    driver_id: trip.driver_id,
    status: "active",
  };
});

const mockVehicles = ACTIVE_TRIPS.map((trip, index) => ({
  id: index + 1,
  official_vehicle_code: trip.bus_number.replace(/-/g, ""),
  registration_number: trip.bus_number,
  operator: "CTU",
  status: "active",
  bus_type: (trip as any).bus_type || "unknown",
  verified: false,
  data_source: "simulation",
  accessibility_features: { wheelchair_accessible: null },
}));

const mockVehiclePositions: any[] = [];

const mockServiceAlerts = [
  {
    id: 1,
    severity: "warning",
    title: {
      en: "Route 206 Diversion",
      hi: "मार्ग 206 डायवर्जन",
      pa: "ਰੂਟ 206 ਡਾਇਵਰਸ਼ਨ",
    },
    description: {
      en: "Route 206 is temporarily diverted near Landran Chowk due to flyover construction.",
      hi: "फ्लाईओवर निर्माण के कारण लांडरा चौक के पास मार्ग 206 को अस्थायी रूप से डायवर्ट किया गया है।",
      pa: "ਫਲਾਈਓਵਰ ਦੇ ਨਿਰਮਾਣ ਕਾਰਨ ਲਾਂਡਰਾ ਚੌਂਕ ਦੇ ਨੇੜੇ ਰੂਟ 206 ਨੂੰ ਅਸਥਾਈ ਤੌਰ 'ਤੇ ਡਾਇਵਰਟ ਕੀਤਾ ਗਿਆ ਹੈ।",
    },
    affected_routes: [1],
    affected_stops: [1],
    start_time: new Date(),
    end_time: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    source: "admin",
    status: "published",
  },
  {
    id: 2,
    severity: "info",
    title: {
      en: "PGI Sector 12 Extra Buses",
      hi: "पीजीआई सेक्टर 12 अतिरिक्त बसें",
      pa: "ਪੀਜੀਆਈ ਸੈਕਟਰ 12 ਵਾਧੂ ਬੱਸਾਂ",
    },
    description: {
      en: "Special service frequency increased around PGI Chandigarh to accommodate student traffic.",
      hi: "छात्रों की भीड़ को देखते हुए पीजीआई चंडीगढ़ के आसपास विशेष सेवा आवृत्ति बढ़ाई गई है।",
      pa: "ਵਿਦਿਆਰਥੀਆਂ ਦੀ ਭੀੜ ਨੂੰ ਧਿਆਨ ਵਿੱਚ ਰੱਖਦੇ ਹੋਏ ਪੀਜੀਆਈ ਚੰਡੀਗੜ੍ਹ ਦੇ ਆਲੇ-ਦੁਆਲੇ ਵਿਸ਼ੇਸ਼ ਸੇਵਾ ਦੀ ਬਾਰੰਬਾਰਤਾ ਵਧਾਈ ਗਈ ਹੈ।",
    },
    affected_routes: [3],
    affected_stops: [],
    start_time: new Date(),
    end_time: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    source: "admin",
    status: "published",
  },
];

const mockFeedbackReports: any[] = [];

const mockPasses = [
  {
    id: 1,
    pass_code: "CTU-DAY-001",
    pass_type: "daily",
    amount: 50.0,
    valid_from: new Date(),
    valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    is_active: true,
  },
];

// In-memory Redis simulation
export const mockRedisStore: Record<string, string> = {};
export const mockRedisSets: Record<string, Set<string>> = {};

// Helper: Haversine distance
function haversineDistance(
  coords1: { lat: number; lng: number },
  coords2: { lat: number; lng: number }
): number {
  const R = 6371e3; // metres
  const phi1 = (coords1.lat * Math.PI) / 180;
  const phi2 = (coords2.lat * Math.PI) / 180;
  const deltaPhi = ((coords2.lat - coords1.lat) * Math.PI) / 180;
  const deltaLambda = ((coords2.lng - coords1.lng) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // in metres
}

// Chainable mock builder
class MockQueryBuilder {
  private tableName: string;
  private filters: Array<(item: any) => boolean> = [];
  private orderFields: string[] = [];
  private limitCount: number = 999999;
  private isFirst: boolean = false;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  private getSourceData() {
    switch (this.tableName.split(" ")[0]) {
      case "bus_stops":
        return mockStops;
      case "routes":
        return mockRoutes;
      case "route_stops":
        return mockRouteStops;
      case "trips":
        return mockTrips;
      case "passes":
        return mockPasses;
      case "vehicles":
        return mockVehicles;
      case "vehicle_positions":
        return mockVehiclePositions;
      case "service_alerts":
        return mockServiceAlerts;
      case "feedback_reports":
        return mockFeedbackReports;
      default:
        return [];
    }
  }

  where(field: string, valueOrOp: any, value?: any) {
    let op = "=";
    let actualValue = valueOrOp;
    if (value !== undefined) {
      op = valueOrOp;
      actualValue = value;
    }

    const cleanField = field.split(".").pop()!;

    this.filters.push((item) => {
      let itemVal = item[cleanField];
      if (itemVal === undefined) {
        if (cleanField === "route_id" && this.tableName.startsWith("route_stops")) {
          itemVal = item.route_id;
        } else if (cleanField === "stop_id" && this.tableName.startsWith("route_stops")) {
          itemVal = item.stop_id;
        } else if (cleanField === "status" && this.tableName.startsWith("trips")) {
          itemVal = item.status;
        } else if (cleanField === "id" && this.tableName.startsWith("bus_stops")) {
          itemVal = item.id;
        }
      }

      if (op === "=") return itemVal == actualValue;
      if (op === "ilike") {
        const pattern = String(actualValue).replace(/%/g, "").toLowerCase();
        // Support searching by english, hindi, or punjabi names in stops
        if (this.tableName.startsWith("bus_stops")) {
          return (
            String(item.stop_name).toLowerCase().includes(pattern) ||
            String(item.name_hi).toLowerCase().includes(pattern) ||
            String(item.name_pa).toLowerCase().includes(pattern) ||
            String(item.sector_code).toLowerCase().includes(pattern)
          );
        }
        return String(itemVal).toLowerCase().includes(pattern);
      }
      return false;
    });
    return this;
  }

  orWhere(field: string, op: string, value: any) {
    const cleanField = field.split(".").pop()!;
    const prevFilter = this.filters.pop();

    this.filters.push((item) => {
      const itemVal = item[cleanField];
      const matchNew = op === "ilike" 
        ? String(itemVal).toLowerCase().includes(String(value).replace(/%/g, "").toLowerCase())
        : itemVal == value;
      
      if (prevFilter) {
        return prevFilter(item) || matchNew;
      }
      return matchNew;
    });
    return this;
  }

  join(otherTable: string, _col1: string, _col2: string) {
    return this;
  }

  select(..._args: any[]) {
    return this;
  }

  orderBy(fields: any) {
    if (Array.isArray(fields)) {
      this.orderFields = fields;
    } else {
      this.orderFields = [fields];
    }
    return this;
  }

  limit(count: number) {
    this.limitCount = count;
    return this;
  }

  first() {
    this.isFirst = true;
    return this;
  }

  async then(onfulfilled?: (value: any) => any) {
    let data = this.getSourceData();

    if (this.tableName.startsWith("route_stops")) {
      data = mockRouteStops.map((rs) => {
        const route = mockRoutes.find((r) => r.id === rs.route_id)!;
        const stop = mockStops.find((s) => s.id === rs.stop_id)!;
        return {
          ...rs,
          route_number: route?.route_number,
          route_name: route?.route_name,
          fare: route?.fare,
          stop_name: stop?.stop_name,
          name_en: stop?.name_en,
          name_hi: stop?.name_hi,
          name_pa: stop?.name_pa,
          lat: stop?.lat,
          lng: stop?.lng,
        };
      });
    } else if (this.tableName.startsWith("trips")) {
      data = mockTrips.map((t) => {
        const route = mockRoutes.find((r) => r.id === t.route_id)!;
        return {
          ...t,
          trip_id: t.id,
          route_number: route?.route_number,
          route_name: route?.route_name,
          polyline_wkt: route?.polyline_path,
        };
      });
    }

    for (const filter of this.filters) {
      data = data.filter(filter);
    }

    if (this.orderFields.length > 0) {
      data = [...data].sort((a: any, b: any) => {
        for (const f of this.orderFields) {
          const cleanF = f.split(".").pop()!;
          if (a[cleanF] < b[cleanF]) return -1;
          if (a[cleanF] > b[cleanF]) return 1;
        }
        return 0;
      });
    }

    let result: any = data.slice(0, this.limitCount);
    if (this.isFirst) {
      result = data[0] ?? null;
    }

    if (onfulfilled) {
      return onfulfilled(result);
    }
    return result;
  }

  async insert(payload: any) {
    const data = this.getSourceData();
    const newId = data.length + 1;
    const newItem = { id: newId, ...payload, submitted_at: new Date() };
    data.push(newItem as any);
    return [newItem];
  }

  returning(_field: string) {
    return this;
  }
}

// Mock Knex raw evaluator
export const mockDbRaw = async (query: string, bindings: any[] = []) => {
  const qClean = query.trim().replace(/\s+/g, " ");

  // 1. Nearby stops query
  if (qClean.includes("SELECT id, stop_name, sector_code, ST_Y(geom) as lat, ST_X(geom) as lng")) {
    const [lng, lat, _lng2, _lat2, radius] = bindings;
    const center = { lat: Number(lat), lng: Number(lng) };
    const results = mockStops
      .map((stop) => {
        const d = haversineDistance(center, { lat: stop.lat, lng: stop.lng });
        return {
          ...stop,
          distance_meters: d,
        };
      })
      .filter((s) => s.distance_meters <= Number(radius))
      .sort((a, b) => a.distance_meters - b.distance_meters);

    return { rows: results };
  }

  // 2. Select route polyline query
  if (qClean.includes("SELECT ST_AsText(polyline_path) as wkt FROM routes WHERE id = ?")) {
    const [routeId] = bindings;
    const r = mockRoutes.find((route) => route.id === Number(routeId));
    return {
      rows: [{ wkt: r?.polyline_path ?? "" }],
    };
  }

  // 3. Simple select ST_Y or ST_X aliases
  if (qClean.includes("ST_Y(bs.geom) as lat")) {
    return "lat";
  }

  return { rows: [] };
};

// Main Mock Knex wrapper
export const mockDb: any = (tableName: string) => {
  return new MockQueryBuilder(tableName);
};

mockDb.raw = mockDbRaw;
mockDb.select = (...args: any[]) => new MockQueryBuilder("").select(...args);
