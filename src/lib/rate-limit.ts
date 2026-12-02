/**
 * Small in-memory rate limiter for public endpoints (login, checkout, forms).
 * It protects a single server instance; on multi-instance/serverless
 * deployments, swap it for a shared store (e.g. Upstash Redis) if abuse appears.
 */
type Entry = { count: number; resetAt: number };

const store = new Map<string, Entry>();

function prune(now: number) {
  if (store.size < 5000) return;
  for (const [key, entry] of store) {
    if (entry.resetAt <= now) store.delete(key);
  }
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { ok: boolean; remaining: number; retryAfter: number } {
  const now = Date.now();
  prune(now);
  const entry = store.get(key);

  if (!entry || entry.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfter: 0 };
  }

  entry.count += 1;
  if (entry.count > limit) {
    return { ok: false, remaining: 0, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { ok: true, remaining: limit - entry.count, retryAfter: 0 };
}

export function resetRateLimit(key: string) {
  store.delete(key);
}

/**
 * Headers a trusted reverse proxy / platform sets itself and that a client
 * cannot forge. `x-forwarded-for` is deliberately NOT in this list: it is
 * client-controlled, so trusting it would let anyone bypass every limit by
 * rotating the header value.
 */
const TRUSTED_IP_HEADERS = [
  'cf-connecting-ip', // Cloudflare
  'x-vercel-forwarded-for', // Vercel edge
  'x-real-ip', // nginx (proxy_set_header)
  'fly-client-ip', // Fly.io
  'true-client-ip', // Cloudflare Enterprise
] as const;

/**
 * Best-effort client IP for rate limiting.
 *
 * When a trusted platform header is present it is authoritative. Otherwise the
 * **last** `x-forwarded-for` hop is used: a proxy appends the address it saw,
 * so the last entry is the closest to the server, while the first entry is
 * attacker-controlled. With no header at all, every caller shares one bucket
 * (`unknown`), which is safe-by-default (limits tighten, they never loosen).
 */
export function getClientIp(headers: Headers): string {
  for (const name of TRUSTED_IP_HEADERS) {
    const value = headers.get(name);
    if (!value) continue;
    const candidate = name === 'x-vercel-forwarded-for' ? value.split(',')[0] : value;
    const ip = candidate.trim();
    if (ip) return ip;
  }

  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const hops = forwarded
      .split(',')
      .map((hop) => hop.trim())
      .filter(Boolean);
    const last = hops[hops.length - 1];
    if (last) return last;
  }

  return 'unknown';
}
