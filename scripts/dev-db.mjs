#!/usr/bin/env node
/**
 * Local PostgreSQL for development — no Docker required.
 *
 *   node scripts/dev-db.mjs            start the server and keep it running
 *   node scripts/dev-db.mjs --setup    start, apply migrations, seed, stop
 *   node scripts/dev-db.mjs --migrate  start, apply migrations, stop
 *   node scripts/dev-db.mjs --seed     start, seed, stop
 *
 * The cluster is stored in PG_DATA_DIR (default .local/pgdata) and survives
 * restarts. Production deployments use a managed PostgreSQL via DATABASE_URL.
 */
import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.resolve(root, process.env.PG_DATA_DIR || '.local/pgdata');
const port = Number(process.env.PG_PORT || 5433);
const user = process.env.PG_USER || 'postgres';
const password = process.env.PG_PASSWORD || 'postgres';
const database = process.env.PG_DATABASE || 'aurora';
const flags = new Set(process.argv.slice(2));

const connectionString = (db = database) =>
  `postgresql://${user}:${password}@127.0.0.1:${port}/${db}`;

async function isRunning() {
  const client = new pg.Client({
    connectionString: connectionString('postgres'),
    connectionTimeoutMillis: 1500,
  });
  try {
    await client.connect();
    await client.query('select 1');
    await client.end();
    return true;
  } catch {
    return false;
  }
}

async function ensureDatabase() {
  const client = new pg.Client({ connectionString: connectionString('postgres') });
  await client.connect();
  const { rows } = await client.query('select 1 from pg_database where datname = $1', [database]);
  if (rows.length === 0) {
    await client.query(`create database "${database}"`);
    console.log(`[db] created database "${database}"`);
  }
  await client.end();
}

function run(binary, args) {
  const result = spawnSync(path.join(root, 'node_modules', '.bin', binary), args, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: connectionString() },
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

async function main() {
  let server = null;
  const alreadyRunning = await isRunning();

  if (!alreadyRunning) {
    server = new EmbeddedPostgres({
      databaseDir: dataDir,
      user,
      password,
      port,
      persistent: true,
    });
    if (!existsSync(path.join(dataDir, 'PG_VERSION'))) {
      console.log(`[db] initialising PostgreSQL cluster in ${dataDir}`);
      await server.initialise();
    }
    await server.start();
    console.log(`[db] PostgreSQL is listening on 127.0.0.1:${port}`);
  } else {
    console.log(`[db] PostgreSQL is already running on 127.0.0.1:${port}`);
  }

  await ensureDatabase();

  let stopping = false;
  const shutdown = async (code = 0) => {
    if (stopping) return;
    stopping = true;
    if (server) await server.stop().catch(() => undefined);
    process.exit(code);
  };
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());

  if (flags.has('--migrate') || flags.has('--setup')) {
    run('drizzle-kit', ['migrate']);
  }
  if (flags.has('--seed') || flags.has('--setup')) {
    run('tsx', ['src/db/seed.ts']);
  }

  if (flags.size > 0) {
    await shutdown();
    return;
  }

  console.log(`[db] DATABASE_URL="${connectionString()}"`);
  console.log('[db] Press Ctrl+C to stop.');
  await new Promise(() => {});
}

main().catch((error) => {
  console.error('[db] failed to start PostgreSQL:', error);
  process.exit(1);
});
