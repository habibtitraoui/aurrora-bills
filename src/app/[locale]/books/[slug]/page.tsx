import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BookOpen, ChevronRight, Layers } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { getPageContext, type PageParams } from '@/i18n/server';
import { LocaleLink } from '@/i18n/client-link';
import { BookGallery } from '@/components/books/book-gallery';
import { BookPurchase } from '@/components/books/book-purchase';
import { BookCard } from '@/components/books/book-card';
import { ShareButton } from '@/components/share/share-button';
import { RatingSummary } from '@/components/reviews/stars';
import { ReviewCard } from '@/components/reviews/review-card';
import { MetaRow, PublicationDate, Section } from '@/components/layout/page-shell';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  getBookBySlug,
  getRelatedBooks,
  getPublishedBookSlugs,
} from '@/lib/services/catalog';
import { getApprovedReviews } from '@/lib/services/content';
import { serializeJsonLd } from '@/lib/json-ld';
import { getGeneral, getSocial } from '@/lib/settings';
import { formatDate, formatMoney } from '@/lib/format';
import { absoluteUrl, truncate } from '@/lib/utils';
import { getDictionary } from '@/i18n';

export const revalidate = 120;

export async function generateStaticParams() {
  try {
    const books = await getPublishedBookSlugs();
    return books.slice(0, 50).flatMap((book) =>
      ['ar', 'fr', 'en'].map((locale) => ({ locale, slug: book.slug })),
    );
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = raw === 'fr' || raw === 'en' ? raw : 'ar';
  const dict = getDictionary(locale);
  const book = await getBookBySlug(slug, locale, dict);
  if (!book) return { title: dict.books.noBooks };

  const description = truncate(book.shortDescription ?? book.fullDescription ?? dict.meta.siteDescription, 160);
  const url = absoluteUrl(`/${locale}/books/${book.slug}`);
  const images = book.coverUrl
    ? [{ url: absoluteUrl(book.coverUrl), width: 800, height: 1200, alt: book.title }]
    : undefined;

  return {
    title: book.title,
    description,
    alternates: {
      canonical: url,
      languages: Object.fromEntries(
        ['ar', 'fr', 'en'].map((code) => [code, absoluteUrl(`/${code}/books/${book.slug}`)]),
      ),
    },
    openGraph: {
      type: 'article',
      title: book.title,
      description,
      url,
      siteName: dict.meta.siteName,
      images,
      locale,
    },
    twitter: { card: 'summary_large_image', title: book.title, description, images: images?.map((i) => i.url) },
    other: {
      'books:author': book.authorName,
      ...(book.isbn ? { 'books:isbn': book.isbn } : {}),
      ...(book.price !== null ? { 'product:price:amount': String(book.price), 'product:price:currency': 'DZD' } : {}),
    },
  };
}

export default async function BookPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, dict } = await getPageContext(params as unknown as PageParams['params']);
  const { slug } = await params;

  const book = await getBookBySlug(slug, locale, dict);
  if (!book) notFound();

  const [related, reviews, general, social] = await Promise.all([
    getRelatedBooks(book, locale, dict, 4),
    getApprovedReviews({ bookId: book.id, limit: 6 }),
    getGeneral(),
    getSocial(),
  ]);

  const path = `/${locale}/books/${book.slug}`;
  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: book.title,
    ...(book.subtitle ? { alternativeHeadline: book.subtitle } : {}),
    author: { '@type': 'Person', name: book.authorName },
    inLanguage: book.originalLanguage,
    ...(book.isbn ? { isbn: book.isbn } : {}),
    ...(book.publisher ? { publisher: book.publisher } : {}),
    ...(book.pages ? { numberOfPages: book.pages } : {}),
    ...(book.publicationDate ? { datePublished: book.publicationDate.toISOString().slice(0, 10) } : {}),
    description: truncate(book.shortDescription ?? book.fullDescription ?? '', 300),
    image: book.coverUrl ? absoluteUrl(book.coverUrl) : undefined,
    url: absoluteUrl(path),
    ...(book.ratingCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(book.ratingAvg.toFixed(1)),
            reviewCount: book.ratingCount,
          },
        }
      : {}),
    ...(book.price !== null
      ? {
          offers: {
            '@type': 'Offer',
            price: book.price,
            priceCurrency: 'DZD',
            availability: book.isAvailable
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
            url: absoluteUrl(path),
          },
        }
      : {}),
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: dict.nav.home, item: absoluteUrl(`/${locale}`) },
      { '@type': 'ListItem', position: 2, name: dict.nav.books, item: absoluteUrl(`/${locale}/books`) },
      { '@type': 'ListItem', position: 3, name: book.title, item: absoluteUrl(path) },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd([productLd, breadcrumbLd]) }}
      />

      <div className="border-b border-border-subtle bg-void/60">
        <nav aria-label="Breadcrumb" className="container-page flex flex-wrap items-center gap-1.5 py-4 text-[0.75rem] text-smoke">
          <LocaleLink href="/" locale={locale} className="hover:text-gold-bright">
            {dict.nav.home}
          </LocaleLink>
          <ChevronRight className="size-3 rtl:rotate-180" aria-hidden />
          <LocaleLink href="/books" locale={locale} className="hover:text-gold-bright">
            {dict.nav.books}
          </LocaleLink>
          <ChevronRight className="size-3 rtl:rotate-180" aria-hidden />
          <span className="text-ivory/70">{book.title}</span>
        </nav>
      </div>

      <div className="container-page grid gap-12 py-12 lg:grid-cols-[0.9fr_1.1fr] lg:py-16">
        <div className="mx-auto w-full max-w-sm lg:sticky lg:top-24 lg:self-start">
          <BookGallery
            coverUrl={book.coverUrl}
            title={book.title}
            images={book.images}
            galleryLabel={dict.book.gallery}
          />
          <div className="mt-4 flex justify-center">
            <ShareButton
              title={book.title}
              label={dict.book.share}
              copiedLabel={dict.common.linkCopied}
              path={path}
            />
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            {book.series ? (
              <Badge variant="gold">
                <Layers className="size-3" aria-hidden />
                {book.series.name}
              </Badge>
            ) : null}
            {book.category ? <Badge variant="muted">{book.category.name}</Badge> : null}
            {book.isVerified ? <Badge variant="success">{dict.book.details}</Badge> : null}
          </div>

          <h1 className="mt-4 font-display text-4xl leading-tight text-ivory md:text-5xl">{book.title}</h1>
          {book.subtitle ? <p className="mt-2 text-lg text-gold/85">{book.subtitle}</p> : null}

          <p className="mt-3 text-sm text-muted">
            {dict.book.by}{' '}
            <LocaleLink href="/about" locale={locale} className="text-gold-bright hover:underline">
              {book.authorName}
            </LocaleLink>
          </p>

          {book.ratingCount > 0 ? (
            <RatingSummary
              value={Number(book.ratingAvg)}
              count={book.ratingCount}
              countLabel={dict.reviews.basedOn.replace('{count}', String(book.ratingCount))}
              className="mt-3"
            />
          ) : null}

          {book.shortDescription ? (
            <p className="mt-5 text-[0.98rem] leading-8 text-ivory/80">{book.shortDescription}</p>
          ) : null}

          <div className="mt-7 rounded-lg border border-border-subtle bg-charcoal/50 p-5">
            <BookPurchase
              bookId={book.id}
              slug={book.slug}
              title={book.title}
              coverUrl={book.coverUrl}
              formats={book.formats}
              locale={locale}
              dict={dict}
              currency={general.currency}
            />
          </div>

          {book.series ? (
            <LocaleLink
              href={`/series/${book.series.slug}`}
              locale={locale}
              className="mt-5 inline-flex items-center gap-2 text-sm text-gold hover:text-gold-bright"
            >
              <BookOpen className="size-4" aria-hidden />
              {dict.series.bookNumber.replace('{number}', String(book.series.position))} · {book.series.name}
            </LocaleLink>
          ) : null}

          <dl className="mt-8 grid gap-x-8 sm:grid-cols-2">
            <MetaRow label={dict.book.genre} value={book.genre || '—'} />
            <MetaRow
              label={dict.book.publicationDate}
              value={book.publicationDate ? formatDate(book.publicationDate, locale, 'long') : '—'}
            />
            <MetaRow
              label={dict.book.language}
              value={{
                ar: dict.books.languageAr,
                fr: dict.books.languageFr,
                en: dict.books.languageEn,
              }[book.originalLanguage as 'ar' | 'fr' | 'en'] ?? book.originalLanguage.toUpperCase()}
            />
            <MetaRow label={dict.book.pages} value={book.pages ? `${book.pages}` : '—'} />
            <MetaRow label={dict.book.publisher} value={book.publisher || '—'} />
            <MetaRow label={dict.book.isbn} value={book.isbn || '—'} />
            <MetaRow label={dict.book.edition} value={book.edition || '—'} />
            <MetaRow label={dict.book.code} value={<span className="tabular">{book.code}</span>} />
          </dl>
        </div>
      </div>

      {book.fullDescription || book.themes.length > 0 ? (
        <Section tone="raised">
          <div className="container-page grid gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <h2 className="font-display text-2xl text-ivory">{dict.book.synopsis}</h2>
              <div className="prose-editorial mt-4 max-w-none">
                {book.fullDescription ? (
                  <ReactMarkdown>{book.fullDescription}</ReactMarkdown>
                ) : (
                  <p>{book.shortDescription}</p>
                )}
              </div>
            </div>
            <aside className="space-y-6">
              {book.themes.length > 0 ? (
                <div>
                  <h2 className="text-[0.72rem] uppercase tracking-[0.2em] text-gold">{dict.book.themes}</h2>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {book.themes.map((theme) => (
                      <li key={theme} className="rounded-full border border-border-strong px-3 py-1 text-xs text-ivory/80">
                        {theme}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {book.sampleText ? (
                <div className="rounded-lg border border-gold/20 bg-gold/[0.04] p-5">
                  <h2 className="text-[0.72rem] uppercase tracking-[0.2em] text-gold">{dict.book.sample}</h2>
                  <p className="mt-3 whitespace-pre-line text-sm leading-7 text-ivory/80">{book.sampleText}</p>
                  <p className="mt-3 text-[0.7rem] text-smoke">{dict.book.sampleNote}</p>
                </div>
              ) : null}

              <div className="rounded-lg border border-border-subtle p-5">
                <h2 className="text-[0.72rem] uppercase tracking-[0.2em] text-gold">{dict.footer.followUs}</h2>
                <a
                  href={social.instagram}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-2 block text-sm text-gold-bright hover:underline"
                >
                  @auroraabills
                </a>
              </div>
            </aside>
          </div>
        </Section>
      ) : null}

      <Section>
        <div className="container-page">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-2xl text-ivory">
              {dict.book.reviews}{' '}
              <span className="text-sm font-normal text-smoke">({book.ratingCount})</span>
            </h2>
            <Button asChild variant="outline" size="sm">
              <LocaleLink href={`/reviews?book=${book.slug}`} locale={locale}>
                {dict.book.writeReview}
              </LocaleLink>
            </Button>
          </div>

          {reviews.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {reviews.map((review) => (
                <ReviewCard key={review.id} review={review} locale={locale} dict={dict} showBook={false} />
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border-subtle px-6 py-12 text-center text-sm text-muted">
              {dict.book.noReviews} {dict.book.beFirst}
            </p>
          )}
        </div>
      </Section>

      {related.length > 0 ? (
        <Section tone="raised">
          <div className="container-page">
            <div className="mb-8 flex items-end justify-between">
              <h2 className="font-display text-2xl text-ivory">{dict.book.relatedBooks}</h2>
              <Link href={`/${locale}/books`} className="text-sm text-gold hover:text-gold-bright">
                {dict.common.viewAll}
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-4">
              {related.map((entry) => (
                <BookCard
                  key={entry.book.id}
                  book={entry.book}
                  locale={locale}
                  dict={dict}
                  currency={general.currency}
                />
              ))}
            </div>
            <div className="mt-8">
              <Button asChild variant="ghost">
                <LocaleLink href="/books" locale={locale}>
                  <ArrowLeft className="rtl:rotate-180" aria-hidden />
                  {dict.nav.books}
                </LocaleLink>
              </Button>
            </div>
          </div>
        </Section>
      ) : null}

      <p className="sr-only">
        {formatMoney(book.price, locale, general.currency)} — <PublicationDate date={book.publishedAt} locale={locale} />
      </p>
    </>
  );
}
