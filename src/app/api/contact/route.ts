import { NextResponse } from 'next/server';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { notifyContactMessage } from '@/lib/email';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { createContactMessage } from '@/lib/services/content';
import { getContact } from '@/lib/settings';
import { createContactSchema } from '@/lib/validations/public';
import { env } from '@/lib/env';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const limit = checkRateLimit(`contact:${getClientIp(request.headers)}`, 5, 15 * 60_000);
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
  const activeLocale = (locale === 'fr' || locale === 'en' ? locale : 'ar') as Locale;
  const dict = getDictionary(activeLocale);
  const parsed = createContactSchema(dict.validation).safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'INVALID_INPUT' }, { status: 422 });
  }

  const stored = await createContactMessage(parsed.data);
  if (!stored.ok) {
    return NextResponse.json({ ok: false, error: 'SERVER' }, { status: 500 });
  }

  const contact = await getContact(activeLocale);
  await notifyContactMessage(
    {
      name: parsed.data.name,
      email: parsed.data.email || null,
      subject: parsed.data.subject || null,
      message: parsed.data.message,
    },
    contact.email || env.smtp.notificationEmail,
  ).catch(() => undefined);

  return NextResponse.json({ ok: true });
}
