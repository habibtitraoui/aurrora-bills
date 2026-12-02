import type { Locale } from './config';
import { ar, type Dictionary } from './dictionaries/ar';
import { en } from './dictionaries/en';
import { fr } from './dictionaries/fr';

const dictionaries: Record<Locale, Dictionary> = { ar, fr, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export type { Dictionary };

/** Replaces `{name}` placeholders in a dictionary string. */
export function interpolate(
  template: string,
  params: Record<string, string | number> = {},
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in params ? String(params[key]) : `{${key}}`,
  );
}

const LOCALE_PREFIX = /^\/(ar|fr|en)(\/|$)/;

/** Prefixes an internal public path with the active locale. */
export function withLocale(href: string, locale: Locale): string {
  if (!href.startsWith('/')) return href;
  if (LOCALE_PREFIX.test(href)) return href;
  if (href.startsWith('/admin') || href.startsWith('/api')) return href;
  return href === '/' ? `/${locale}` : `/${locale}${href}`;
}

/** Returns the same path in another locale (used by the language switcher). */
export function switchLocalePath(pathname: string, locale: Locale): string {
  if (LOCALE_PREFIX.test(pathname)) {
    return pathname.replace(LOCALE_PREFIX, `/${locale}$2`);
  }
  return `/${locale}${pathname === '/' ? '' : pathname}`;
}
