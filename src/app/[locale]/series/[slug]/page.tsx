import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ChevronRight, Layers } from 'lucide-react';
import { getPageContext, type PageParams } from '@/i18n/server';
import { LocaleLink } from '@/i18n/client-link';
import { BookCard } from '@/components/books/book-card';
import { SeriesReadingList, Section } from '@/components/layout/page-shell';
import { Badge } from '@/components/ui/badge';
import { getSeriesBySlug } from '@/lib/services/catalog';
import { getGeneral } from '@/lib/settings';
import { absoluteUrl } from '@/lib/utils';

export const revalidate = 120;

const statusKey = {
  ONGOING: 'statusOngoing',
  COMPLETED: 'statusCompleted',
  PLANNED: 'statusPlanned',
  HIATUS: 'statusHiatus',
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, dict } = await getPageContext(params as unknown as PageParams['params']);
  const { slug } = await params;
  const series = await getSeriesBySlug(slug, locale, dict);
  if (!series) return { title: dict.series.title };

  return {
    title: series.name,
    description: series.description ?? dict.series.subtitle,
    alternates: {
      canonical: absoluteUrl(`/${locale}/series/${series.slug}`),
      languages: Object.fromEntries(
        ['ar', 'fr', 'en'].map((code) => [code, absoluteUrl(`/${code}/series/${series.slug}`)]),
      ),
    },
    openGraph: {
      title: series.name,
      description: series.description ?? dict.series.subtitle,
      images: series.coverUrl ? [{ url: absoluteUrl(series.coverUrl) }] : undefined,
    },
  };
}

export default async function SeriesPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, dict } = await getPageContext(params as unknown as PageParams['params']);
  const { slug } = await params;
  const [series, general] = await Promise.all([getSeriesBySlug(slug, locale, dict), getGeneral()]);
  if (!series) notFound();

  return (
    <>
      <section className="relative overflow-hidden border-b border-border-subtle">
        {series.coverUrl ? (
          <div className="absolute inset-0 -z-10">
            <Image src={series.coverUrl} alt="" fill priority sizes="100vw" className="object-cover opacity-30" />
            <div className="absolute inset-0 bg-gradient-to-b from-void/85 via-void/90 to-void" />
          </div>
        ) : null}

        <div className="container-page py-14 md:py-20">
          <nav className="flex items-center gap-1.5 text-[0.75rem] text-smoke">
            <LocaleLink href="/series" locale={locale} className="hover:text-gold-bright">
              {dict.nav.series}
            </LocaleLink>
            <ChevronRight className="size-3 rtl:rotate-180" aria-hidden />
            <span className="text-ivory/70">{series.name}</span>
          </nav>

          <div className="mt-6 grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <Badge variant="gold">
                <Layers className="size-3" aria-hidden />
                {dict.series[statusKey[series.status]]}
              </Badge>
              <h1 className="mt-4 font-display text-4xl leading-tight text-ivory md:text-6xl">{series.name}</h1>
              {series.description ? (
                <p className="mt-4 max-w-2xl text-[0.98rem] leading-8 text-ivory/75">{series.description}</p>
              ) : null}
              {series.publicationInfo ? (
                <p className="mt-3 text-sm text-smoke">{series.publicationInfo}</p>
              ) : null}
            </div>

            <div className="rounded-lg border border-border-subtle bg-charcoal/50 p-5">
              <h2 className="text-[0.72rem] uppercase tracking-[0.2em] text-gold">
                {dict.series.readingOrder}
              </h2>
              <p className="mt-1 text-[0.72rem] text-smoke">{dict.series.readingOrderNote}</p>
              <div className="mt-4">
                <SeriesReadingList series={series} locale={locale} dict={dict} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {series.books.length > 0 ? (
        <Section>
          <div className="container-page">
            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-4">
              {series.books.map((entry) => (
                <div key={entry.book.id} className="relative">
                  <span className="absolute -start-1 -top-1 z-10 flex size-7 items-center justify-center rounded-full border border-gold/50 bg-void text-[0.7rem] text-gold-bright">
                    {entry.position}
                  </span>
                  <BookCard book={entry.book} locale={locale} dict={dict} currency={general.currency} />
                </div>
              ))}
            </div>
          </div>
        </Section>
      ) : (
        <Section>
          <div className="container-page">
            <p className="rounded-lg border border-dashed border-border-subtle px-6 py-16 text-center text-sm text-muted">
              {dict.series.noBooksYet}
            </p>
          </div>
        </Section>
      )}
    </>
  );
}
