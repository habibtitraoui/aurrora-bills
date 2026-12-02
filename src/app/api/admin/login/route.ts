import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticate, createSession } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { checkRateLimit, getClientIp, resetRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

const schema = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(1).max(200),
});

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`login:${ip}`, 8, 10 * 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, error: 'RATE_LIMITED' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'INVALID_INPUT' }, { status: 400 });
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'INVALID_INPUT' }, { status: 422 });
  }

  /*
   * Per-account limit on top of the per-IP one.
   *
   * IP buckets are only as trustworthy as the proxy that fills them: an
   * attacker who can rotate the address header gets a fresh bucket per attempt.
   * Counting failures against the target address as well makes credential
   * stuffing against one administrator impossible regardless of source IP.
   * The counter is reset on a successful login, so a legitimate user who
   * mistyped a few times is not locked out for the rest of the window.
   */
  const accountKey = `login-account:${parsed.data.email.trim().toLowerCase()}`;
  const accountLimit = checkRateLimit(accountKey, 5, 10 * 60_000);
  if (!accountLimit.ok) {
    await logAudit({
      action: 'admin.login.throttled',
      entity: 'admin_user',
      metadata: { email: parsed.data.email, retryAfter: accountLimit.retryAfter },
    });
    return NextResponse.json(
      { ok: false, error: 'RATE_LIMITED' },
      { status: 429, headers: { 'Retry-After': String(accountLimit.retryAfter) } },
    );
  }

  const result = await authenticate(parsed.data.email, parsed.data.password);

  if (!result.ok) {
    await logAudit({
      action: 'admin.login.failed',
      entity: 'admin_user',
      metadata: { email: parsed.data.email, reason: result.reason },
    });
    return NextResponse.json(
      { ok: false, error: result.reason === 'inactive' ? 'INACTIVE' : 'INVALID' },
      { status: 401 },
    );
  }

  await createSession(result.user);
  resetRateLimit(`login:${ip}`);
  resetRateLimit(accountKey);
  await logAudit({
    adminId: result.user.id,
    action: 'admin.login',
    entity: 'admin_user',
    entityId: result.user.id,
  });

  return NextResponse.json({ ok: true });
}
