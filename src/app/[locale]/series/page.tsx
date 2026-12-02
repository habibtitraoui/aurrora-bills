import type { Metadata } from 'next';
import type { Route } from 'next';
import { notFound } from 'next/navigation';
import { Layers } from 'lucide-react';
import { getPageContext, type PageParams } from '@/i18n/server';
import { LocaleLink } from '@/i18n/client-link';
import { PageHero, EmptyState, SeriesReadingList } from '@/components/layout/page-shell';
import { BookCard } from '@/components/books/book-card';
import { Badge } from '@/components/ui/badge';
import { getSeriesBySlug, getSeriesList } from '@/lib/services/catalog';
import { getGeneral } from '@/lib/settings';
import { absoluteUrl } from '@/lib/utils';

export const revalidate = 120;

export async function generateStaticParams() {
  try {
    const { getSeriesSlugs } = await import('@/lib/services/catalog');
    const series = await getSeriesSlugs();
    return series.flatMap((item) => ['ar', 'fr', 'en'].map((locale) => ({ locale, slug: item.slug })));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { locale, dict } = await getPageContext(params);
  return {
    title: dict.series.title,
    description: dict.series.subtitle,
    alternates: {
      canonical: absoluteUrl(`/${locale}/series`),
      languages: Object.fromEntries(
        ['ar', 'fr', 'en'].map((code) => [code, absoluteUrl(`/${code}/series`)]),
      ),
    },
  };
}

export default async function SeriesIndexPage({ params }: PageParams) {
  const { locale, dict } = await getPageContext(params);
  const [series, general] = await Promise.all([getSeriesList(locale, dict), getGeneral()]);
  const withBooks = series.filter((item) => item.bookCount > 0);
  const withoutBooks = series.filter((item) => item.bookCount === 0);

  return (
    <>
      <PageHero eyebrow={dict.nav.series} title={dict.series.title} description={dict.series.subtitle} compact />

      <div className="container-page space-y-16 py-12">
        {withBooks.length === 0 && withoutBooks.length === 0 ? (
          <EmptyState message={dict.series.noBooksYet} />
        ) : null}

        {withBooks.map((item) => (
          <section key={item.id} className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <Badge variant="gold">
                <Layers className="size-3" aria-hidden />
                {dict.series.booksCount.replace('{count}', String(item.bookCount))}
              </Badge>
              <h2 className="mt-3 font-display text-3xl text-ivory">{item.name}</h2>
              {item.description ? (
                <p className="mt-3 text-sm leading-7 text-muted">{item.description}</p>
              ) : null}
              {item.publicationInfo ? (
                <p className="mt-3 text-[0.8rem] leading-6 text-smoke">{item.publicationInfo}</p>
              ) : null}
              <p className="mt-4 text-[0.72rem] uppercase tracking-[0.16em] text-gold/80">
                {dict.series.readingOrder}
              </p>
              <p className="mt-1 text-[0.75rem] text-smoke">{dict.series.readingOrderNote}</p>
              <LocaleLink
                href={`/series/${item.slug}` as Route}
                locale={locale}
                className="mt-4 inline-block text-sm text-gold hover:text-gold-bright"
              >
                {dict.series.viewSeries} →
              </LocaleLink>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3">
                {item.books.map((entry) => (
                  <div key={entry.book.id} className="relative">
                    <span className="absolute -start-1 -top-1 z-10 flex size-7 items-center justify-center rounded-full border border-gold/50 bg-void text-[0.7rem] text-gold-bright">
                      {entry.position}
                    </span>
                    <BookCard
                      book={entry.book}
                      locale={locale}
                      dict={dict}
                      currency={general.currency}
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>
        ))}

        {withoutBooks.length > 0 ? (
          <section>
            <h2 className="mb-4 text-[0.72rem] uppercase tracking-[0.2em] text-gold">
              {dict.common.comingSoon}
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              {withoutBooks.map((item) => (
                <article key={item.id} className="rounded-lg border border-dashed border-border-subtle p-5">
                  <h3 className="font-display text-lg text-ivory">{item.name}</h3>
                  <p className="mt-1.5 text-xs text-smoke">{dict.series.noBooksYet}</p>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
