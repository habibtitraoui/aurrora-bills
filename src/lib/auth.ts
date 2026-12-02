import { randomUUID } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { and, eq, gt, ne } from 'drizzle-orm';
import { SignJWT, jwtVerify } from 'jose';
import { cache } from 'react';
import { adminSessions, adminUsers, db, type AdminUser } from '@/db';
import { env } from './env';
import { verifyPassword } from './password';
import { getClientIp } from './rate-limit';
import { sha256 } from './crypto';

export const SESSION_COOKIE = 'ab_admin_session';
const SESSION_DAYS = 14;

const secret = new TextEncoder().encode(env.authSecret);

/* -------------------------------------------------------------------------- */
/* Sessions                                                                    */
/* -------------------------------------------------------------------------- */

async function signSessionToken(sessionId: string, userId: string, expiresAt: Date) {
  return new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(secret);
}

export async function createSession(user: AdminUser): Promise<void> {
  const sessionId = randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const token = await signSessionToken(sessionId, user.id, expiresAt);
  const requestHeaders = await headers();

  await db.insert(adminSessions).values({
    id: sessionId,
    adminUserId: user.id,
    tokenHash: sha256(token),
    ipAddress: getClientIp(requestHeaders),
    userAgent: requestHeaders.get('user-agent'),
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
    expires: expiresAt,
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    try {
      const { payload } = await jwtVerify(token, secret);
      if (typeof payload.sid === 'string') {
        await db.delete(adminSessions).where(eq(adminSessions.id, payload.sid));
      }
    } catch {
      // The token is already invalid; clearing the cookie is enough.
    }
  }

  cookieStore.delete(SESSION_COOKIE);
}

/**
 * Revokes every session of an administrator except the one making the request.
 *
 * Called after a password change: without it a stolen cookie would survive the
 * rotation, which is precisely when the user expects it to be invalidated.
 */
export async function revokeOtherSessions(userId: string): Promise<number> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  let currentSessionId: string | null = null;

  if (token) {
    try {
      const { payload } = await jwtVerify(token, secret);
      if (typeof payload.sid === 'string') currentSessionId = payload.sid;
    } catch {
      // An unreadable token simply means "keep none"; every row is revoked.
    }
  }

  const result = await db
    .delete(adminSessions)
    .where(
      currentSessionId
        ? and(eq(adminSessions.adminUserId, userId), ne(adminSessions.id, currentSessionId))
        : eq(adminSessions.adminUserId, userId),
    )
    .returning({ id: adminSessions.id });

  return result.length;
}

async function verifySessionToken(token: string): Promise<AdminUser | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    if (typeof payload.sid !== 'string' || typeof payload.sub !== 'string') return null;

    const rows = await db
      .select({ user: adminUsers })
      .from(adminSessions)
      .innerJoin(adminUsers, eq(adminSessions.adminUserId, adminUsers.id))
      .where(
        and(
          eq(adminSessions.id, payload.sid),
          eq(adminSessions.tokenHash, sha256(token)),
          gt(adminSessions.expiresAt, new Date()),
          eq(adminUsers.isActive, true),
        ),
      )
      .limit(1);

    return rows[0]?.user ?? null;
  } catch {
    return null;
  }
}

/** The signed-in administrator, or null. Cached per request. */
export const getAdmin = cache(async (): Promise<AdminUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
});

/** Page guard: redirects to the login screen when there is no valid session. */
export async function requireAdminPage(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect('/admin/login');
  return admin;
}

export async function authenticate(
  email: string,
  password: string,
): Promise<{ ok: true; user: AdminUser } | { ok: false; reason: 'invalid' | 'inactive' }> {
  const normalized = email.trim().toLowerCase();
  const rows = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, normalized))
    .limit(1);
  const user = rows[0];

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, reason: 'invalid' };
  }
  if (!user.isActive) {
    return { ok: false, reason: 'inactive' };
  }

  await db
    .update(adminUsers)
    .set({ lastLoginAt: new Date() })
    .where(eq(adminUsers.id, user.id));

  return { ok: true, user };
}
