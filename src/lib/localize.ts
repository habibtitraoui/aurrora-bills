import type { Locale } from '@/i18n/config';

/**
 * Returns the row for the requested locale, falling back to Arabic (the
 * original language of the catalog) when a translation is missing.
 */
export function pickTranslation<T extends { locale: string }>(
  rows: T[] | null | undefined,
  locale: Locale,
): T | undefined {
  if (!rows?.length) return undefined;
  return rows.find((row) => row.locale === locale) ?? rows.find((row) => row.locale === 'ar');
}

/** First non-empty value, used to keep official titles when a translation is blank. */
export function firstNonEmpty(...values: Array<string | null | undefined>): string | null {
  for (const value of values) {
    if (value && value.trim().length > 0) return value;
  }
  return null;
}
