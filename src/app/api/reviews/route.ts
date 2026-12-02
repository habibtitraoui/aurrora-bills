import { NextResponse } from 'next/server';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { submitReview } from '@/lib/services/content';
import { createReviewSchema } from '@/lib/validations/public';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const limit = checkRateLimit(`review:${getClientIp(request.headers)}`, 5, 30 * 60_000);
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
  const parsed = createReviewSchema(dict.validation).safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'INVALID_INPUT', issues: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const result = await submitReview(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: result.error === 'BOOK_NOT_FOUND' ? 404 : 422 });
  }

  return NextResponse.json({
    ok: true,
    verified: result.verified,
    autoApproved: result.autoApproved,
  });
}
