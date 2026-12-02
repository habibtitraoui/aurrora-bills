import { NextResponse } from 'next/server';
import { createQuoteSchema } from '@/lib/validations/public';
import { quoteCart } from '@/lib/services/commerce';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';

/**
 * Server-side cart pricing. The browser never sends prices: it sends format
 * ids and quantities, and the server returns the authoritative amounts.
 */
export async function POST(request: Request) {
  const limit = checkRateLimit(`quote:${getClientIp(request.headers)}`, 120, 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'RATE_LIMITED' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const parsed = createQuoteSchema().safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });
  }

  const quote = await quoteCart(parsed.data);
  return NextResponse.json(quote, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
