import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkRateLimit, getClientIp, resetRateLimit } from './rate-limit';

const headersOf = (pairs: Record<string, string>) => new Headers(pairs);

describe('rate-limit', () => {
  it('counts requests inside one window and blocks past the limit', () => {
    resetRateLimit('test:counter');
    assert.equal(checkRateLimit('test:counter', 2, 60_000).ok, true);
    assert.equal(checkRateLimit('test:counter', 2, 60_000).ok, true);
    const blocked = checkRateLimit('test:counter', 2, 60_000);
    assert.equal(blocked.ok, false);
    assert.ok(blocked.retryAfter > 0);
  });

  it('prefers a platform header the client cannot forge', () => {
    const headers = headersOf({
      'x-forwarded-for': '1.1.1.1',
      'cf-connecting-ip': '203.0.113.7',
    });
    assert.equal(getClientIp(headers), '203.0.113.7');
  });

  it('uses the last proxy hop when only x-forwarded-for is present', () => {
    // A client can prepend a fake hop; the proxy appends the real one last.
    const headers = headersOf({ 'x-forwarded-for': '6.6.6.6, 198.51.100.4' });
    assert.equal(getClientIp(headers), '198.51.100.4');
  });

  it('falls back to one shared bucket when no address header exists', () => {
    assert.equal(getClientIp(headersOf({})), 'unknown');
  });
});
