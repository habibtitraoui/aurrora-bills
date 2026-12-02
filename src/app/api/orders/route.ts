import { NextResponse } from 'next/server';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { createOrder } from '@/lib/services/commerce';
import { createCheckoutSchema } from '@/lib/validations/public';

export const runtime = 'nodejs';

const ERROR_STATUS: Record<string, number> = {
  STOCK: 409,
  DELIVERY: 409,
  PAYMENT: 422,
  SERVER: 500,
};

/**
 * Guest checkout. Prices, discounts, delivery fees and stock are all resolved
 * again on the server; the browser only sends format ids, quantities and the
 * customer's delivery details.
 */
export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(`order:${ip}`, 6, 10 * 60_000);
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
    return NextResponse.json({ ok: false, error: 'INVALID_JSON' }, { status: 400 });
  }

  const locale = (payload as { locale?: string })?.locale;
  const dict = getDictionary((locale === 'fr' || locale === 'en' ? locale : 'ar') as Locale);
  const parsed = createCheckoutSchema(dict.validation).safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'INVALID_INPUT' }, { status: 422 });
  }

  const result = await createOrder(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: ERROR_STATUS[result.error] ?? 500 });
  }

  return NextResponse.json({
    ok: true,
    orderNumber: result.orderNumber,
    accessToken: result.accessToken,
    orderUrl: `/${parsed.data.locale}/order/${result.orderNumber}?t=${result.accessToken}`,
  });
}
