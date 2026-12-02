import type { Metadata } from 'next';
import Link from 'next/link';
import { SlidersHorizontal } from 'lucide-react';
import { getPageContext, type PageParams } from '@/i18n/server';
import { BookGrid } from '@/components/books/book-card';
import { BookSearch } from '@/components/books/book-search';
import { PageHero, EmptyState } from '@/components/layout/page-shell';
import { Button } from '@/components/ui/button';
import { getCategories, getCatalogLanguages, getSeriesList, listBooks } from '@/lib/services/catalog';
import { getGeneral } from '@/lib/settings';
import { absoluteUrl } from '@/lib/utils';
import { cn } from '@/lib/utils';

export const revalidate = 120;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { locale, dict } = await getPageContext(params);
  return {
    title: dict.books.title,
    description: dict.books.subtitle,
    alternates: {
      canonical: absoluteUrl(`/${locale}/books`),
      languages: Object.fromEntries(
        ['ar', 'fr', 'en'].map((code) => [code, absoluteUrl(`/${code}/books`)]),
      ),
    },
    openGraph: {
      title: `${dict.books.title} · ${dict.meta.siteName}`,
      description: dict.books.subtitle,
      url: absoluteUrl(`/${locale}/books`),
    },
  };
}

const SORTS = ['newest', 'price_asc', 'price_desc', 'title'] as const;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

export default async function BooksPage({
  params,
  searchParams,
}: PageParams & { searchParams: SearchParams }) {
  const { locale, dict } = await getPageContext(params);
  const query = await searchParams;

  const q = first(query.q);
  const category = first(query.category);
  const seriesSlug = first(query.series);
  const language = first(query.language);
  const format = first(query.format);
  const available = first(query.available) === '1';
  const sortParam = first(query.sort);
  const sort = (SORTS as readonly string[]).includes(sortParam) ? (sortParam as (typeof SORTS)[number]) : 'newest';
  const page = Math.max(1, Number(first(query.page)) || 1);

  const [result, categories, series, languages, general] = await Promise.all([
    listBooks(
      { q, category, series: seriesSlug, language, format, available, sort, page, pageSize: 12 },
      locale,
      dict,
    ),
    getCategories(locale),
    getSeriesList(locale, dict),
    getCatalogLanguages(),
    getGeneral(),
  ]);

  const base = `/${locale}/books`;
  const withParam = (key: string, value: string | null) => {
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, category, series: seriesSlug, language, format, sort })) {
      if (v && k !== key) search.set(k, String(v));
    }
    if (available && key !== 'available') search.set('available', '1');
    if (value) search.set(key, value);
    const qs = search.toString();
    return qs ? `${base}?${qs}` : base;
  };

  const sortLabels: Record<(typeof SORTS)[number], string> = {
    newest: dict.books.sortNewest,
    price_asc: dict.books.sortPriceAsc,
    price_desc: dict.books.sortPriceDesc,
    title: dict.books.sortTitle,
  };

  const languageLabels: Record<string, string> = {
    ar: dict.books.languageAr,
    fr: dict.books.languageFr,
    en: dict.books.languageEn,
  };

  const hasFilters = Boolean(q || category || seriesSlug || language || format || available);

  return (
    <>
      <PageHero eyebrow={dict.meta.siteName} title={dict.books.title} description={dict.books.subtitle} compact>
        <div className="max-w-xl">
          <BookSearch placeholder={dict.books.searchPlaceholder} initialValue={q} clearLabel={dict.common.clear} />
        </div>
      </PageHero>

      <div className="container-page grid gap-10 py-12 lg:grid-cols-[16rem_1fr]">
        {/* Filters */}
        <aside className="space-y-7">
          <div className="flex items-center gap-2 text-[0.72rem] uppercase tracking-[0.2em] text-gold">
            <SlidersHorizontal className="size-3.5" aria-hidden />
            {dict.common.filters}
          </div>

          <FilterGroup title={dict.books.category}>
            <FilterLink href={withParam('category', null)} active={!category} label={dict.common.all} />
            {categories.map((item) => (
              <FilterLink
                key={item.id}
                href={withParam('category', item.slug)}
                active={category === item.slug}
                label={item.name}
                count={item.bookCount}
              />
            ))}
          </FilterGroup>

          {series.length > 0 ? (
            <FilterGroup title={dict.books.series}>
              <FilterLink href={withParam('series', null)} active={!seriesSlug} label={dict.common.all} />
              {series.map((item) => (
                <FilterLink
                  key={item.id}
                  href={withParam('series', item.slug)}
                  active={seriesSlug === item.slug}
                  label={item.name}
                  count={item.bookCount}
                />
              ))}
            </FilterGroup>
          ) : null}

          {languages.length > 0 ? (
            <FilterGroup title={dict.books.language}>
              <FilterLink href={withParam('language', null)} active={!language} label={dict.common.all} />
              {languages.map((code) => (
                <FilterLink
                  key={code}
                  href={withParam('language', code)}
                  active={language === code}
                  label={languageLabels[code] ?? code.toUpperCase()}
                />
              ))}
            </FilterGroup>
          ) : null}

          <FilterGroup title={dict.books.format}>
            <FilterLink href={withParam('format', null)} active={!format} label={dict.common.all} />
            {(['PAPERBACK', 'HARDCOVER', 'SPECIAL', 'DIGITAL_PDF', 'DIGITAL_EPUB'] as const).map((type) => (
              <FilterLink
                key={type}
                href={withParam('format', type)}
                active={format === type}
                label={dict.formats[type]}
              />
            ))}
          </FilterGroup>

          <div>
            <Link
              href={withParam('available', available ? null : '1')}
              className={cn(
                'inline-flex items-center gap-2 text-[0.8rem] transition-colors',
                available ? 'text-gold-bright' : 'text-ash hover:text-ivory',
              )}
            >
              <span
                className={cn(
                  'flex size-4 items-center justify-center rounded-xs border',
                  available ? 'border-gold bg-gold/25' : 'border-border-strong',
                )}
              >
                {available ? <span className="size-1.5 rounded-full bg-gold" /> : null}
              </span>
              {dict.books.onlyAvailable}
            </Link>
          </div>

          {hasFilters ? (
            <Button asChild variant="ghost" size="sm" className="w-full justify-start px-0">
              <Link href={base}>{dict.common.resetFilters}</Link>
            </Button>
          ) : null}
        </aside>

        {/* Results */}
        <section>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-4">
            <p className="text-sm text-muted">
              {dict.books.resultsCount.replace('{count}', String(result.total))}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[0.75rem] text-smoke">{dict.common.sortBy}</span>
              {SORTS.map((option) => (
                <Link
                  key={option}
                  href={withParam('sort', option)}
                  className={cn(
                    'rounded-full border px-3 py-1 text-[0.72rem] transition-colors',
                    sort === option
                      ? 'border-gold/60 bg-gold/10 text-gold-bright'
                      : 'border-border-subtle text-ash hover:border-gold/30 hover:text-ivory',
                  )}
                >
                  {sortLabels[option]}
                </Link>
              ))}
            </div>
          </div>

          {result.items.length > 0 ? (
            <BookGrid books={result.items} locale={locale} dict={dict} currency={general.currency} />
          ) : (
            <EmptyState
              message={dict.books.noBooks}
              action={
                hasFilters ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href={base}>{dict.common.resetFilters}</Link>
                  </Button>
                ) : undefined
                }
            />
          )}

          {result.totalPages > 1 ? (
            <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
              {Array.from({ length: result.totalPages }, (_, index) => index + 1).map((number) => {
                const search = new URLSearchParams();
                if (q) search.set('q', q);
                if (category) search.set('category', category);
                if (seriesSlug) search.set('series', seriesSlug);
                if (language) search.set('language', language);
                if (format) search.set('format', format);
                if (available) search.set('available', '1');
                if (sort !== 'newest') search.set('sort', sort);
                if (number > 1) search.set('page', String(number));
                const qs = search.toString();
                return (
                  <Link
                    key={number}
                    href={qs ? `${base}?${qs}` : base}
                    aria-current={number === result.page ? 'page' : undefined}
                    className={cn(
                      'tabular flex size-9 items-center justify-center rounded-sm border text-sm transition-colors',
                      number === result.page
                        ? 'border-gold/60 bg-gold/15 text-gold-bright'
                        : 'border-border-subtle text-ash hover:text-ivory',
                    )}
                  >
                    {number}
                  </Link>
                );
              })}
            </nav>
          ) : null}
        </section>
      </div>
    </>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="mb-2.5 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-smoke">{title}</h2>
      <ul className="space-y-1.5">{children}</ul>
    </div>
  );
}

function FilterLink({
  href,
  label,
  active,
  count,
}: {
  href: string;
  label: string;
  active: boolean;
  count?: number;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? 'true' : undefined}
        className={cn(
          'flex items-center justify-between rounded-xs px-1.5 py-1 text-[0.82rem] transition-colors',
          active ? 'text-gold-bright' : 'text-ash hover:text-ivory',
        )}
      >
        <span>{label}</span>
        {typeof count === 'number' && count > 0 ? (
          <span className="tabular text-[0.7rem] text-smoke">{count}</span>
        ) : null}
      </Link>
    </li>
  );
}
