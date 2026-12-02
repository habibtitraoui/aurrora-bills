import { NextResponse } from 'next/server';
import { sql } from 'drizzle-orm';
import { db } from '@/db';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Liveness + readiness probe.
 *
 * - 200 `{ ok: true }`  → process is up and the database answered within 2 s.
 * - 503 `{ ok: false }` → database unreachable/slow; the platform should pull
 *   the instance out of rotation instead of serving error pages.
 *
 * Point uptime monitors at this route. It never leaks connection strings,
 * versions or error messages — only which dependency failed.
 */
export async function GET() {
  const startedAt = Date.now();

  try {
    await Promise.race([
      db.execute(sql`select 1`),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2000)),
    ]);

    return NextResponse.json(
      {
        ok: true,
        checks: { database: 'ok' },
        durationMs: Date.now() - startedAt,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    logger.error('health check failed', error, { durationMs: Date.now() - startedAt });
    return NextResponse.json(
      {
        ok: false,
        checks: { database: 'unavailable' },
        durationMs: Date.now() - startedAt,
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
