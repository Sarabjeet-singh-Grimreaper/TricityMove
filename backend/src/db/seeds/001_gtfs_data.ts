import type { Knex } from "knex";
import {
  STOPS,
  ROUTES,
  ACTIVE_TRIPS,
  buildLineStringWKT,
  buildPointWKT,
} from "../../data/gtfsSeed.js";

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

export async function seed(knex: Knex): Promise<void> {
  // Clear tables in reverse dependency order
  await knex("feedback_reports").del();
  await knex("service_alerts").del();
  await knex("vehicle_positions").del();
  await knex("vehicles").del();
  await knex("route_stops").del();
  await knex("trips").del();
  await knex("passes").del();
  await knex("routes").del();
  await knex("bus_stops").del();

  const stopIdMap = new Map<string, number>();

  // 1. Seed bus_stops
  for (const stop of STOPS) {
    const nameEn = stop.stop_name;
    const nameHi = HINDI_TRANSLATIONS[nameEn] || nameEn;
    const namePa = PUNJABI_TRANSLATIONS[nameEn] || nameEn;

    const [inserted] = await knex("bus_stops")
      .insert({
        stop_name: nameEn,
        sector_code: stop.sector_code,
        name_en: nameEn,
        name_hi: nameHi,
        name_pa: namePa,
        direction: nameEn.includes("ISBT") ? "Terminal" : "Inbound",
        shelter_available: null,
        accessible: null,
        landmark_description: `Near ${stop.sector_code} market/landmark`,
        verified_at: new Date(),
        geom: knex.raw(`ST_GeomFromText(?, 4326)`, [
          buildPointWKT(stop.lat, stop.lng),
        ]),
      })
      .returning("id");

    stopIdMap.set(nameEn, inserted.id);
  }

  // 2. Seed routes
  const routeIdMap = new Map<string, number>();

  for (const route of ROUTES) {
    const routeCoords = route.stopNames.map((name) => {
      const stop = STOPS.find((s) => s.stop_name === name);
      if (!stop) throw new Error(`Stop not found: ${name}`);
      return { lat: stop.lat, lng: stop.lng };
    });

    const [insertedRoute] = await knex("routes")
      .insert({
        route_number: route.route_number,
        route_name: route.route_name,
        fare: route.fare,
        polyline_path: knex.raw(`ST_GeomFromText(?, 4326)`, [
          buildLineStringWKT(routeCoords),
        ]),
      })
      .returning("id");

    routeIdMap.set(route.route_number, insertedRoute.id);

    // 3. Seed route_stops
    for (let i = 0; i < route.stopNames.length; i++) {
      const stopName = route.stopNames[i];
      const stopId = stopIdMap.get(stopName);
      if (!stopId) throw new Error(`Stop ID not found: ${stopName}`);

      await knex("route_stops").insert({
        route_id: insertedRoute.id,
        stop_id: stopId,
        stop_sequence: i + 1,
      });
    }
  }

  // 4. Seed vehicles
  const vehicleIdMap = new Map<string, number>();

  for (const trip of ACTIVE_TRIPS) {
    const [insertedVehicle] = await knex("vehicles")
      .insert({
        official_vehicle_code: trip.bus_number.replace(/-/g, ""),
        registration_number: trip.bus_number,
        operator: "CTU",
        status: "active",
        bus_type: (trip as any).bus_type || "unknown",
        verified: false,
        data_source: "simulation",
        accessibility_features: JSON.stringify({ wheelchair_accessible: null }),
      })
      .returning("id");

    vehicleIdMap.set(trip.bus_number, insertedVehicle.id);
  }

  // 5. Seed trips
  const tripIdMap = new Map<string, number>();

  for (const trip of ACTIVE_TRIPS) {
    const routeId = routeIdMap.get(trip.route_number);
    if (!routeId) continue;

    const [insertedTrip] = await knex("trips")
      .insert({
        route_id: routeId,
        bus_number: trip.bus_number,
        driver_id: trip.driver_id,
        status: "active",
      })
      .returning("id");

    tripIdMap.set(trip.bus_number, insertedTrip.id);
  }

  // 6. Seed service_alerts
  const alertRoutes = Array.from(routeIdMap.values());
  const alertStops = Array.from(stopIdMap.values()).slice(0, 3);

  await knex("service_alerts").insert([
    {
      severity: "warning",
      title: JSON.stringify({
        en: "Route 206 Diversion",
        hi: "मार्ग 206 डायवर्जन",
        pa: "ਰੂਟ 206 ਡਾਇਵਰਸ਼ਨ",
      }),
      description: JSON.stringify({
        en: "Route 206 is temporarily diverted near Landran Chowk due to flyover construction.",
        hi: "फ्लाईओवर निर्माण के कारण लांडरा चौक के पास मार्ग 206 को अस्थायी रूप से डायवर्ट किया गया है।",
        pa: "ਫਲਾਈਓਵਰ ਦੇ ਨਿਰਮਾਣ ਕਾਰਨ ਲਾਂਡਰਾ ਚੌਂਕ ਦੇ ਨੇੜੇ ਰੂਟ 206 ਨੂੰ ਅਸਥਾਈ ਤੌਰ 'ਤੇ ਡਾਇਵਰਟ ਕੀਤਾ ਗਿਆ ਹੈ।",
      }),
      affected_routes: JSON.stringify([alertRoutes[0]]),
      affected_stops: JSON.stringify([alertStops[0]]),
      start_time: new Date(),
      end_time: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      source: "admin",
      status: "published",
    },
    {
      severity: "info",
      title: JSON.stringify({
        en: "PGI Sector 12 Extra Buses",
        hi: "पीजीआई सेक्टर 12 अतिरिक्त बसें",
        pa: "ਪੀਜੀਆਈ ਸੈਕਟਰ 12 ਵਾਧੂ ਬੱਸਾਂ",
      }),
      description: JSON.stringify({
        en: "Special service frequency increased around PGI Chandigarh to accommodate student traffic.",
        hi: "छात्रों की भीड़ को देखते हुए पीजीआई चंडीगढ़ के आसपास विशेष सेवा आवृत्ति बढ़ाई गई है।",
        pa: "ਵਿਦਿਆਰਥੀਆਂ ਦੀ ਭੀੜ ਨੂੰ ਧਿਆਨ ਵਿੱਚ ਰੱਖਦੇ ਹੋਏ ਪੀਜੀਆਈ ਚੰਡੀਗੜ੍ਹ ਦੇ ਆਲੇ-ਦੁਆਲੇ ਵਿਸ਼ੇਸ਼ ਸੇਵਾ ਦੀ ਬਾਰੰਬਾਰਤਾ ਵਧਾਈ ਗਈ ਹੈ।",
      }),
      affected_routes: JSON.stringify([alertRoutes[2] || 3]),
      affected_stops: JSON.stringify([]),
      start_time: new Date(),
      end_time: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
      source: "admin",
      status: "published",
    },
  ]);

  // 7. Seed passes
  const now = new Date();
  const validUntil = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  await knex("passes").insert([
    {
      pass_code: "CTU-DAY-001",
      pass_type: "daily",
      amount: 50,
      valid_from: now,
      valid_until: validUntil,
      is_active: true,
    },
    {
      pass_code: "CTU-WEEK-001",
      pass_type: "weekly",
      amount: 250,
      valid_from: now,
      valid_until: validUntil,
      is_active: true,
    },
    {
      pass_code: "CTU-MONTH-001",
      pass_type: "monthly",
      amount: 800,
      valid_from: now,
      valid_until: validUntil,
      is_active: true,
    },
  ]);
}
