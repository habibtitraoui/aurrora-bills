import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { requestJson } from './http-client';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
}

describe('http-client', () => {
  it('returns parsed data on success', async () => {
    globalThis.fetch = (async () => jsonResponse({ ok: true })) as typeof fetch;
    const result = await requestJson<{ ok: boolean }>('/api/x');
    assert.equal(result.ok, true);
    if (result.ok) assert.deepEqual(result.data, { ok: true });
  });

  it('surfaces the server error code and status', async () => {
    globalThis.fetch = (async () =>
      jsonResponse({ ok: false, error: 'RATE_LIMITED' }, { status: 429, headers: { 'Retry-After': '7' } })) as typeof fetch;
    const result = await requestJson('/api/x', { method: 'POST' });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.error, 'RATE_LIMITED');
      assert.equal(result.status, 429);
      assert.equal(result.retryAfter, 7);
    }
  });

  it('does not retry a POST by default (no double checkout)', async () => {
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      return jsonResponse({ error: 'X' }, { status: 503 });
    }) as typeof fetch;
    const result = await requestJson('/api/orders', { method: 'POST' });
    assert.equal(calls, 1);
    assert.equal(result.ok, false);
  });

  it('retries an unsafe call when explicitly allowed', async () => {
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      return calls === 1 ? jsonResponse({ error: 'X' }, { status: 503 }) : jsonResponse({ ok: true });
    }) as typeof fetch;
    const result = await requestJson('/api/x', { method: 'POST', retryUnsafe: true, retries: 1 });
    assert.equal(calls, 2);
    assert.equal(result.ok, true);
  });

  it('reports a timeout as TIMEOUT rather than hanging', async () => {
    globalThis.fetch = ((_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () =>
          reject(new DOMException('aborted', 'AbortError')),
        );
      })) as typeof fetch;
    const result = await requestJson('/api/slow', { timeoutMs: 20, retries: 0 });
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error, 'TIMEOUT');
  });
});
