/**
 * Browser-side JSON client used by every form and mutation in the app.
 *
 * The raw `fetch` calls it replaces had no timeout (a hung request left the
 * submit button spinning forever) and no retry (a transient 429/503 surfaced as
 * a generic failure, even though the server sends `Retry-After`).
 *
 * Semantics:
 *   - GET requests and idempotent calls retry on 429/502/503/504 with the
 *     server's `Retry-After` honoured (capped), plus jittered backoff;
 *   - POST requests never retry unless `retryUnsafe: true` is passed, because a
 *     checkout must not be submitted twice;
 *   - every attempt is aborted after `timeoutMs` so the UI can recover.
 */

export type ApiFailure = { ok: false; status: number; error: string; retryAfter: number };
export type ApiSuccess<T> = { ok: true; data: T; status: number };
export type ApiResult<T> = ApiSuccess<T> | ApiFailure;

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
  retries?: number;
  retryUnsafe?: boolean;
};

const RETRYABLE_STATUS = new Set([429, 502, 503, 504]);

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** `Retry-After` is either seconds or an HTTP date; both are returned in ms. */
function retryAfterMs(response: Response): number {
  const header = response.headers.get('retry-after');
  if (!header) return 0;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(header);
  return Number.isNaN(date) ? 0 : Math.max(0, date - Date.now());
}

export async function requestJson<T>(url: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  const {
    method = 'GET',
    body,
    headers = {},
    timeoutMs = 20_000,
    retryUnsafe = false,
    retries = method === 'GET' || retryUnsafe ? 2 : 0,
  } = options;

  let lastError = 'NETWORK';
  let lastStatus = 0;
  let lastRetryAfter = 0;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method,
        headers: body === undefined ? headers : { 'Content-Type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
        // Same-origin session cookie must travel with the request.
        credentials: 'same-origin',
      });

      if (RETRYABLE_STATUS.has(response.status) && attempt < retries) {
        lastStatus = response.status;
        lastRetryAfter = retryAfterMs(response);
        const backoff = lastRetryAfter || 400 * 2 ** attempt + Math.random() * 200;
        await sleep(Math.min(backoff, 5_000));
        continue;
      }

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        return {
          ok: false,
          status: response.status,
          error: (payload as { error?: string } | null)?.error ?? `HTTP_${response.status}`,
          retryAfter: Math.ceil(retryAfterMs(response) / 1000),
        };
      }

      return { ok: true, data: payload as T, status: response.status };
    } catch (error) {
      lastStatus = 0;
      lastError =
        error instanceof DOMException && error.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK';
      if (attempt < retries) {
        await sleep(Math.min(400 * 2 ** attempt + Math.random() * 200, 5_000));
        continue;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  return { ok: false, status: lastStatus, error: lastError, retryAfter: Math.ceil(lastRetryAfter / 1000) };
}

/** Human-readable cause for the copy each form shows under the field. */
export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}
