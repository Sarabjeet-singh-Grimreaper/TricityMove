import { Redis } from "ioredis";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";

dotenv.config();

const REDIS_URL = process.env.REDIS_URL ?? "redis://localhost:6379";
const MOCK_REDIS_FILE = path.join(process.cwd(), ".mock_redis.json");

function readMockRedis() {
  try {
    if (fs.existsSync(MOCK_REDIS_FILE)) {
      const data = fs.readFileSync(MOCK_REDIS_FILE, "utf-8");
      const parsed = JSON.parse(data);
      return {
        store: parsed.store || {},
        sets: parsed.sets || {},
      };
    }
  } catch (e) {
    // Ignore read errors
  }
  return { store: {}, sets: {} };
}

function writeMockRedis(store: any, sets: any) {
  try {
    fs.writeFileSync(
      MOCK_REDIS_FILE,
      JSON.stringify({ store, sets }, null, 2),
      "utf-8"
    );
  } catch (e) {
    // Ignore write errors
  }
}

const allowMock = process.env.ALLOW_MOCK_DATA === "true" && process.env.NODE_ENV !== "production";
let useMock = false;
let redisInstance: any;

try {
  redisInstance = new Redis(REDIS_URL, {
    maxRetriesPerRequest: 1,
    lazyConnect: true,
  });
  // Listen to connection errors to prevent unhandled process crashes
  redisInstance.on("error", (err: any) => {
    if (!useMock) {
      if (!allowMock) {
        console.error("Redis connection error event received. Mock fallback disabled.");
        return;
      }
      console.warn("Redis connection error event received. Switching to Mock Redis.");
      useMock = true;
    }
  });
} catch (e) {
  if (!allowMock) {
    console.error("Failed to initialize Redis client. Mock fallback disabled.");
    throw e;
  }
  console.warn("Failed to initialize Redis client. Using mock Redis.");
  useMock = true;
}

const mockRedis = {
  async connect() {},
  async ping() { return "PONG"; },
  async set(key: string, value: string, ...args: any[]) {
    const { store, sets } = readMockRedis();
    store[key] = value;
    writeMockRedis(store, sets);
  },
  async sadd(key: string, value: string) {
    const { store, sets } = readMockRedis();
    if (!sets[key]) {
      sets[key] = [];
    }
    if (!sets[key].includes(value)) {
      sets[key].push(value);
    }
    writeMockRedis(store, sets);
  },
  async srem(key: string, value: string) {
    const { store, sets } = readMockRedis();
    if (sets[key]) {
      sets[key] = sets[key].filter((v: string) => v !== value);
    }
    writeMockRedis(store, sets);
  },
  async get(key: string) {
    const { store } = readMockRedis();
    return store[key] ?? null;
  },
  async smembers(key: string) {
    const { sets } = readMockRedis();
    return sets[key] ?? [];
  },
  async smembersExpired(key: string) {
    return [];
  },
  async mget(...keys: string[]) {
    const { store } = readMockRedis();
    return keys.map((key) => store[key] ?? null);
  }
};

export const redis: any = new Proxy({} as any, {
  get(target, prop, receiver) {
    if (prop === "connect") {
      return async () => {
        if (useMock) return;
        try {
          await redisInstance.connect();
        } catch (e) {
          if (!allowMock) throw e;
          console.warn("Redis connection failed on connect(). Falling back to Mock Redis.");
          useMock = true;
        }
      };
    }
    if (useMock) {
      return Reflect.get(mockRedis, prop, receiver);
    }
    const value = Reflect.get(redisInstance, prop, receiver);
    if (typeof value === "function") {
      return (...args: any[]) => {
        const result = value.apply(redisInstance, args);
        if (result instanceof Promise) {
          return result.catch((err) => {
            if (!allowMock) throw err;
            console.warn(`Redis command failed: ${String(prop)}. Falling back to Mock Redis.`);
            useMock = true;
            const mockFunc = Reflect.get(mockRedis, prop);
            if (typeof mockFunc === "function") {
              return mockFunc(...args);
            }
            throw err;
          });
        }
        return result;
      };
    }
    return value;
  }
});

export const BUS_LOCATION_PREFIX = "bus:location:";
export const BUS_ROUTE_SET_PREFIX = "route:buses:";

export interface BusLocationPayload {
  busNumber: string;
  busType: "ac" | "non_ac" | "unknown";
  routeId: number;
  tripId: number;
  lat: number;
  lng: number;
  bearing: number;
  speed: number;
  progress: number;
  timestamp: number;
  eta?: Record<number, number>;
  source: "simulated" | "gtfs_rt" | "official";
  dataStatus: "live" | "recent" | "stale" | "simulated" | "unavailable";
  confidence?: number;
  recordedAt: number;
  receivedAt: number;
}

export async function setBusLocation(
  payload: BusLocationPayload
): Promise<void> {
  const key = `${BUS_LOCATION_PREFIX}${payload.tripId}`;
  await redis.set(key, JSON.stringify(payload), "EX", 30);
  await redis.sadd(`${BUS_ROUTE_SET_PREFIX}${payload.routeId}`, String(payload.tripId));
}

export async function getBusLocation(
  tripId: number
): Promise<BusLocationPayload | null> {
  const data = await redis.get(`${BUS_LOCATION_PREFIX}${tripId}`);
  if (!data) return null;
  return JSON.parse(data) as BusLocationPayload;
}

export async function getRouteBusLocations(
  routeId: number
): Promise<BusLocationPayload[]> {
  const tripIds = await redis.smembers(`${BUS_ROUTE_SET_PREFIX}${routeId}`);
  if (tripIds.length === 0) return [];

  const keys = tripIds.map((id: any) => `${BUS_LOCATION_PREFIX}${id}`);
  const values = await redis.mget(...keys);

  const activeLocations: BusLocationPayload[] = [];
  const staleTripIds: string[] = [];
  const isDemoMode = (process.env.DATA_MODE ?? "demo") === "demo";

  for (let i = 0; i < values.length; i++) {
    const val = values[i];
    const tripId = tripIds[i];
    if (val === null) {
      staleTripIds.push(String(tripId));
    } else {
      const payload = JSON.parse(val) as BusLocationPayload;
      if (!isDemoMode && (payload.source === "simulated" || payload.dataStatus === "simulated")) {
        continue;
      }
      activeLocations.push(payload);
    }
  }

  // Clean up stale trip IDs from route set to keep membership clean
  if (staleTripIds.length > 0) {
    for (const staleId of staleTripIds) {
      await redis.srem(`${BUS_ROUTE_SET_PREFIX}${routeId}`, staleId);
    }
  }

  return activeLocations;
}

export async function checkRedisConnection(): Promise<boolean> {
  if (useMock) return false; // Mock is not a real connection
  try {
    await redisInstance.ping();
    return true;
  } catch (error) {
    return false;
  }
}
