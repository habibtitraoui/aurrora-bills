import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db, adminUsers } from '@/db';
import { getAdmin, revokeOtherSessions } from '@/lib/auth';
import { hashPassword, verifyPassword } from '@/lib/password';
import { logAudit } from '@/lib/audit';
import { checkRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const schema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(10, 'WEAK').max(200),
    confirmPassword: z.string().min(10).max(200),
  })
  .refine((data) => data.newPassword === data.confirmPassword, { message: 'MISMATCH', path: ['confirmPassword'] });

export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: 'UNAUTHORIZED' }, { status: 401 });

  // 5 attempts per 15 minutes per administrator. `checkRateLimit` returns an
  // object, so the `.ok` flag must be read explicitly (an object is always
  // truthy and the previous `!(await ...)` never fired).
  const limit = checkRateLimit(`password:${admin.id}`, 5, 15 * 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: 'RATE_LIMITED' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }

  const payload = await request.json().catch(() => null);
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const error = issue?.message === 'MISMATCH' ? 'MISMATCH' : issue?.path[0] === 'newPassword' ? 'WEAK' : 'INVALID_INPUT';
    return NextResponse.json({ ok: false, error }, { status: 422 });
  }

  const [user] = await db.select().from(adminUsers).where(eq(adminUsers.id, admin.id)).limit(1);
  if (!user) return NextResponse.json({ ok: false, error: 'UNAUTHORIZED' }, { status: 401 });

  if (!verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
    return NextResponse.json({ ok: false, error: 'WRONG_PASSWORD' }, { status: 422 });
  }

  if (verifyPassword(parsed.data.newPassword, user.passwordHash)) {
    return NextResponse.json({ ok: false, error: 'SAME_PASSWORD' }, { status: 422 });
  }

  await db
    .update(adminUsers)
    .set({ passwordHash: hashPassword(parsed.data.newPassword), updatedAt: new Date() })
    .where(eq(adminUsers.id, admin.id));

  // Any other device holding a session cookie for this account is now stale.
  const revoked = await revokeOtherSessions(admin.id);

  await logAudit({
    adminId: admin.id,
    action: 'admin.password_change',
    entity: 'admin_user',
    entityId: admin.id,
    metadata: { revokedSessions: revoked },
  });

  return NextResponse.json({ ok: true, revokedSessions: revoked });
}
