import type { MetadataRoute } from 'next';
import { locales, type Locale } from '@/i18n/config';
import { getPublishedBookSlugs, getSeriesSlugs } from '@/lib/services/catalog';
import { getAnnouncementSlugs } from '@/lib/services/content';
import { env } from '@/lib/env';

const staticPaths = ['', '/about', '/books', '/series', '/news', '/reviews', '/contact', '/faq', '/terms', '/privacy'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.siteUrl;
  const entries: MetadataRoute.Sitemap = [];

  const localized = (path: string, alternates: Record<string, string> = {}) =>
    locales.map((locale: Locale) => ({
      url: `${base}/${locale}${path}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: path === '' ? 1 : 0.7,
      alternates: {
        languages: Object.fromEntries(
          locales.map((code) => [
            code,
            `${base}/${code}${alternates[code] ?? path}`,
          ]),
        ),
      },
    }));

  for (const path of staticPaths) entries.push(...localized(path));

  try {
    const [books, series, announcements] = await Promise.all([
      getPublishedBookSlugs(),
      getSeriesSlugs(),
      getAnnouncementSlugs(),
    ]);

    for (const book of books) {
      for (const locale of locales) {
        entries.push({
          url: `${base}/${locale}/books/${book.slug}`,
          lastModified: book.updatedAt,
          changeFrequency: 'monthly',
          priority: 0.9,
        });
      }
    }
    for (const item of series) {
      for (const locale of locales) {
        entries.push({
          url: `${base}/${locale}/series/${item.slug}`,
          lastModified: item.updatedAt,
          changeFrequency: 'monthly',
          priority: 0.6,
        });
      }
    }
    for (const item of announcements) {
      for (const locale of locales) {
        entries.push({
          url: `${base}/${locale}/news/${item.slug}`,
          lastModified: item.updatedAt,
          changeFrequency: 'monthly',
          priority: 0.5,
        });
      }
    }
  } catch {
    // The database may be unreachable while building; static routes still ship.
  }

  return entries;
}
