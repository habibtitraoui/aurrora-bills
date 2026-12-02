import { NextResponse } from 'next/server';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { subscribeNewsletter } from '@/lib/services/content';
import { createNewsletterSchema } from '@/lib/validations/public';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const limit = checkRateLimit(`newsletter:${getClientIp(request.headers)}`, 8, 10 * 60_000);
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
  const parsed = createNewsletterSchema(dict.validation).safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'INVALID_INPUT' }, { status: 422 });
  }

  const result = await subscribeNewsletter(parsed.data);
  if (!result.ok) return NextResponse.json({ ok: false, error: 'SERVER' }, { status: 500 });

  return NextResponse.json({ ok: true, alreadySubscribed: result.alreadySubscribed });
}
