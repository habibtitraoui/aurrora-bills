import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    'DATABASE_URL is not set. Copy .env.example to .env and point it at your PostgreSQL database.',
  );
}

/**
 * A single connection pool is shared across the whole server process.
 * `max` is intentionally modest: serverless platforms and small Postgres
 * instances degrade quickly when many idle connections are held open.
 */
const globalForDb = globalThis as unknown as { __auroraPool?: Pool };

export const pool =
  globalForDb.__auroraPool ??
  new Pool({
    connectionString,
    max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForDb.__auroraPool = pool;
}

export const db = drizzle(pool, { schema });

export type Db = typeof db;
export type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
export * from './schema';
