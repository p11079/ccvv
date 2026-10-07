import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.ts";

const { Pool } = pg;

// Check if PostgreSQL environment variables are configured
export const isPostgresConfigured = (): boolean => {
  return !!(
    process.env.SQL_HOST &&
    process.env.SQL_USER &&
    process.env.SQL_PASSWORD &&
    process.env.SQL_DB_NAME
  );
};

let poolInstance: pg.Pool | null = null;
let dbInstance: any = null;

export function getDb() {
  if (!isPostgresConfigured()) {
    return null;
  }

  if (!dbInstance) {
    try {
      console.log("[Postgres] Initializing connection pool to:", process.env.SQL_HOST);
      poolInstance = new Pool({
        host: process.env.SQL_HOST,
        user: process.env.SQL_USER,
        password: process.env.SQL_PASSWORD,
        database: process.env.SQL_DB_NAME,
        connectionTimeoutMillis: 5000,
      });

      poolInstance.on("error", (err) => {
        console.error("Unexpected error on idle SQL pool client:", err);
      });

      dbInstance = drizzle(poolInstance, { schema });
    } catch (error) {
      console.error("[Postgres] Failed to initialize connection pool:", error);
      dbInstance = null;
    }
  }

  return dbInstance;
}

export { schema };
