import { NextRequest, NextResponse } from 'next/server';
import { defaultLocale, isValidLocale, LOCALE_COOKIE, locales } from '@/i18n/config';

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Picks the best supported locale from an Accept-Language header. */
function negotiateLocale(header: string | null): string | null {
  if (!header) return null;
  const ranked = header
    .split(',')
    .map((part) => {
      const [tag, q] = part.trim().split(';q=');
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);

  for (const { tag } of ranked) {
    if (isValidLocale(tag)) return tag;
    const base = tag.split('-')[0];
    if (isValidLocale(base)) return base;
  }
  return null;
}

/**
 * Locale routing for the public website.
 * Every public URL is prefixed with a locale (/ar, /fr, /en); Arabic is the default.
 * Admin routes, API routes and static files are left untouched.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const hasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );

  if (hasLocale) {
    const locale = pathname.split('/')[1];
    const response = NextResponse.next();
    if (request.cookies.get(LOCALE_COOKIE)?.value !== locale) {
      response.cookies.set(LOCALE_COOKIE, locale, {
        path: '/',
        maxAge: ONE_YEAR,
        sameSite: 'lax',
      });
    }
    return response;
  }

  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isValidLocale(cookieLocale)
    ? cookieLocale
    : (negotiateLocale(request.headers.get('accept-language')) ?? defaultLocale);

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === '/' ? '' : pathname}`;

  const response = NextResponse.redirect(url);
  response.cookies.set(LOCALE_COOKIE, locale, {
    path: '/',
    maxAge: ONE_YEAR,
    sameSite: 'lax',
  });
  return response;
}

export const config = {
  matcher: [
    '/((?!api|admin|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|images|uploads|fonts|.*\\..*).*)',
  ],
};
