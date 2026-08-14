import dotenv from "dotenv";
import knex, { type Knex } from "knex";
import { mockDb } from "./mockDb.js";

dotenv.config();

const connection =
  process.env.DATABASE_URL ??
  "postgresql://tricity:tricity_dev@localhost:5432/tricity_bus";

const knexConfig = {
  client: "pg",
  connection,
  migrations: {
    directory: "./src/db/migrations",
  },
  seeds: {
    directory: "./src/db/seeds",
  },
};

const allowMock = process.env.ALLOW_MOCK_DATA === "true" && process.env.NODE_ENV !== "production";
let useMock = false;
let dbInstance: Knex;

try {
  dbInstance = knex(knexConfig);
} catch (e) {
  if (!allowMock) {
    console.error("Database connection initialization failed. Mock fallbacks are disabled in production.");
    throw e;
  }
  console.warn("Failed to initialize knex client, using mock database.");
  useMock = true;
  dbInstance = mockDb;
}

function proxifyQueryBuilder(qb: any, tableName: string): any {
  return new Proxy(qb, {
    get(target, prop, receiver) {
      if (prop === "then") {
        return (onfulfilled: any, onrejected: any) => {
          return target.then(onfulfilled, (err: any) => {
            if (
              err &&
              (err.code === "ECONNREFUSED" ||
                err.message?.includes("connection") ||
                err.message?.includes("ECONNREFUSED") ||
                err.message?.includes("AggregateError"))
            ) {
              if (!allowMock) {
                throw err;
              }
              console.warn("Database connection error detected. Switching to Mock DB.");
              useMock = true;
              return mockDb(tableName).then(onfulfilled, onrejected);
            }
            if (onrejected) return onrejected(err);
            throw err;
          });
        };
      }
      const value = Reflect.get(target, prop, receiver);
      if (typeof value === "function") {
        return (...methodArgs: any[]) => {
          const nextQb = value.apply(target, methodArgs);
          return proxifyQueryBuilder(nextQb, tableName);
        };
      }
      return value;
    },
  });
}

export const db: any = new Proxy((() => {}) as any, {
  apply(target, thisArg, argArray) {
    if (useMock) {
      return mockDb(argArray[0]);
    }
    try {
      const qb = dbInstance(argArray[0]);
      return proxifyQueryBuilder(qb, argArray[0]);
    } catch (e) {
      if (!allowMock) {
        throw e;
      }
      useMock = true;
      return mockDb(argArray[0]);
    }
  },
  get(target, prop, receiver) {
    if (useMock) {
      return Reflect.get(mockDb, prop, receiver);
    }
    if (prop === "raw") {
      return (...args: any[]) => {
        if (useMock) return (mockDb.raw as any)(...args);
        try {
          const promise = (dbInstance.raw as any)(...args);
          return promise.catch((err: any) => {
            if (
              err &&
              (err.code === "ECONNREFUSED" ||
                err.message?.includes("connection") ||
                err.message?.includes("ECONNREFUSED") ||
                err.message?.includes("AggregateError"))
            ) {
              if (!allowMock) {
                throw err;
              }
              console.warn("Database connection error on db.raw(). Switching to Mock DB.");
              useMock = true;
              return (mockDb.raw as any)(...args);
            }
            throw err;
          });
        } catch (e) {
          if (!allowMock) {
            throw e;
          }
          useMock = true;
          return (mockDb.raw as any)(...args);
        }
      };
    }
    return Reflect.get(dbInstance, prop, receiver);
  },
});

export async function checkDatabaseConnection(): Promise<boolean> {
  if (useMock) return false; // Simulated data is not a real connection
  try {
    await dbInstance.raw("SELECT 1");
    return true;
  } catch (error) {
    return false;
  }
}

export async function ensurePostGIS(): Promise<void> {
  if (useMock) return;
  try {
    await dbInstance.raw("CREATE EXTENSION IF NOT EXISTS postgis");
  } catch (e) {
    console.warn("PostGIS setup failed.");
    if (!allowMock) throw e;
    useMock = true;
  }
}
