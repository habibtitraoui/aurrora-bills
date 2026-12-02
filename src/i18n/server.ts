import { notFound } from 'next/navigation';
import { getDictionary, type Dictionary } from './index';
import { defaultLocale, isValidLocale, type Locale } from './config';

export type PageParams = { params: Promise<{ locale: string }> };

/** Resolves the `[locale]` segment for a page, 404ing on unknown locales. */
export async function resolveLocale(params: PageParams['params']): Promise<Locale> {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  return locale ?? defaultLocale;
}

/** Locale + dictionary pair, the most common need in a page. */
export async function getPageContext(
  params: PageParams['params'],
): Promise<{ locale: Locale; dict: Dictionary }> {
  const locale = await resolveLocale(params);
  return { locale, dict: getDictionary(locale) };
}
