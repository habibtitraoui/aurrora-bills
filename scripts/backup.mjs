#!/usr/bin/env node
/**
 * Database backup — creates a compressed custom-format dump in BACKUP_DIR.
 *
 *   npm run db:backup                 # full database
 *   npm run db:backup -- --data-only  # data only (schema from migrations)
 *   npm run db:backup -- --keep 30    # delete dumps older than 30 days
 *
 * Requires the `pg_dump` binary matching the server's major version. On Vercel
 * or any ephemeral host, run it from CI or a cron host that has pg_dump.
 */
import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import { createWriteStream, mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const args = process.argv.slice(2);
const dataOnly = args.includes('--data-only');
const keepIndex = args.indexOf('--keep');
const keepDays = keepIndex >= 0 ? Number(args[keepIndex + 1]) || 0 : 0;

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is not set. Copy .env.example to .env first.');
  process.exit(1);
}

const backupDir = path.resolve(process.env.BACKUP_DIR || '.local/backups');
mkdirSync(backupDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const file = path.join(backupDir, `aurora-${stamp}${dataOnly ? '-data' : ''}.dump`);

console.log(`→ pg_dump → ${file}`);

const result = spawnSync(
  'pg_dump',
  [
    `--dbname=${databaseUrl}`,
    '--format=custom',
    '--compress=9',
    '--no-owner',
    '--no-privileges',
    ...(dataOnly ? ['--data-only'] : []),
    `--file=${file}`,
  ],
  { stdio: 'inherit' },
);

if (result.error) {
  // No client binaries on this host (common on minimal containers): fall back to
  // a portable SQL dump generated through the `pg` driver.
  console.warn(`\npg_dump unavailable (${result.error.message}); falling back to a SQL dump via pg.`);
  await sqlDump(databaseUrl, file.replace(/\.dump$/, '.sql'));
  finish(file.replace(/\.dump$/, '.sql'));
  process.exit(0);
}
if (result.status !== 0) {
  console.error(`\npg_dump exited with status ${result.status}.`);
  process.exit(result.status ?? 1);
}

finish(file);

if (keepDays > 0) {
  const cutoff = Date.now() - keepDays * 24 * 60 * 60 * 1000;
  let removed = 0;
  for (const entry of readdirSync(backupDir)) {
    if (!entry.startsWith('aurora-') || !entry.endsWith('.dump')) continue;
    const full = path.join(backupDir, entry);
    if (statSync(full).mtimeMs < cutoff) {
      unlinkSync(full);
      removed += 1;
    }
  }
  if (removed > 0) console.log(`✓ removed ${removed} dump(s) older than ${keepDays} days`);
}

/**
 * Portable fallback: streams every row of every table as INSERT statements.
 * Slower than pg_dump but works anywhere the app itself can connect.
 */
async function sqlDump(url, target) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  const out = createWriteStream(target);
  let streamError = null;
  out.on('error', (error) => {
    streamError = error;
  });
  const write = (text) =>
    new Promise((resolve, reject) => {
      if (streamError) return reject(streamError);
      if (out.write(text)) resolve();
      else out.once('drain', resolve);
    });

  try {
    const { rows: tables } = await client.query(
      `select table_name from information_schema.tables
       where table_schema = 'public' and table_type = 'BASE TABLE'
       order by table_name`,
    );

    await write(`-- Aurora Bills SQL dump\n-- generated ${new Date().toISOString()}\n`);
    for (const { table_name: table } of tables) {
      const { rows } = await client.query(`select * from "${table}"`);
      await write(`\n-- ${table} (${rows.length} rows)\n`);
      if (rows.length === 0) continue;
      await write(`begin;\n`);
      for (const row of rows) {
        const columns = Object.keys(row).map((column) => `"${column}"`).join(', ');
        const values = Object.values(row)
          .map((value) => {
            if (value === null || value === undefined) return 'null';
            if (value instanceof Date) return `'${value.toISOString()}'`;
            if (typeof value === 'object') return `'${JSON.stringify(value).replace(/'/g, "''")}'`;
            if (typeof value === 'number' || typeof value === 'boolean') return String(value);
            return `'${String(value).replace(/'/g, "''")}'`;
          })
          .join(', ');
        await write(`insert into "${table}" (${columns}) values (${values});\n`);
      }
      await write(`commit;\n`);
    }
  } finally {
    await client.end();
    await new Promise((resolve) => out.end(resolve));
  }
}

function finish(file) {
  const size = (statSync(file).size / 1024 / 1024).toFixed(2);
  console.log(`✓ backup written: ${file} (${size} MB)`);
  if (file.endsWith('.sql')) {
    console.log(`  restore with: psql "$DATABASE_URL" -f "${file}"`);
  } else {
    console.log(`  restore with: pg_restore --dbname="$DATABASE_URL" --clean --if-exists "${file}"`);
  }
}
