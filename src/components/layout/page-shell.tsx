import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { LocaleLink } from '@/i18n/client-link';
import { BookGrid } from '@/components/books/book-card';
import { Section, SectionHeading } from '@/components/ui/section';
import { Button } from '@/components/ui/button';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import type { BookView } from '@/lib/services/catalog';
import type { SeriesView } from '@/lib/services/catalog';
import { formatDate } from '@/lib/format';
import type { CurrencyConfig } from '@/lib/format';

/** Inner page hero: eyebrow, title, description and optional cover art. */
export { Section };

export function PageHero({
  eyebrow,
  title,
  description,
  imageUrl,
  children,
  compact = false,
}: {
  eyebrow?: string;
  title: string;
  description?: string | null;
  imageUrl?: string;
  children?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <section className="relative overflow-hidden border-b border-border-subtle">
      {imageUrl ? (
        <div className="absolute inset-0 -z-10">
          <Image src={imageUrl} alt="" fill priority sizes="100vw" className="object-cover opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-b from-void/80 via-void/85 to-void" />
        </div>
      ) : (
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(50%_60%_at_30%_0%,rgba(141,23,36,0.28),transparent_70%)]" />
      )}
      <div
        className={`container-page ${compact ? 'py-12 md:py-16' : 'py-16 md:py-24'} ${imageUrl ? '' : 'pt-16'}`}
      >
        <div className="max-w-3xl">
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h1 className="mt-3 font-display text-4xl leading-tight text-ivory md:text-6xl">{title}</h1>
          {description ? (
            <p className="mt-4 max-w-2xl text-[0.98rem] leading-8 text-ivory/75">{description}</p>
          ) : null}
          {children ? <div className="mt-7">{children}</div> : null}
        </div>
      </div>
    </section>
  );
}

/** Centered empty state used by lists (books, news, reviews…). */
export function EmptyState({ message, action }: { message: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-border-subtle bg-charcoal/40 px-6 py-16 text-center">
      <p className="text-sm text-muted">{message}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

/** "Continue reading" strip: a series in reading order, linked. */
export function SeriesReadingList({
  series,
  locale,
  dict,
}: {
  series: SeriesView;
  locale: Locale;
  dict: ReturnType<typeof getDictionary>;
}) {
  if (series.books.length === 0) {
    return <p className="text-sm text-muted">{dict.series.noBooksYet}</p>;
  }
  return (
    <ol className="relative space-y-3 border-s border-gold/25 ps-5">
      {series.books.map((entry) => (
        <li key={entry.book.id} className="relative">
          <span className="absolute -start-[1.65rem] top-2 flex size-3 items-center justify-center rounded-full border border-gold/60 bg-void">
            <span className="size-1 rounded-full bg-gold" />
          </span>
          <LocaleLink
            href={`/books/${entry.book.slug}`}
            locale={locale}
            className="group flex items-center justify-between gap-3 rounded-sm border border-transparent px-2 py-1.5 transition-colors hover:border-border-subtle hover:bg-charcoal/60"
          >
            <span className="flex items-center gap-3">
              <span className="tabular w-5 text-xs text-gold/70">{entry.position}</span>
              <span className="text-sm text-ivory group-hover:text-gold-bright">{entry.book.title}</span>
            </span>
            <ArrowRight className="size-3.5 text-smoke transition-colors group-hover:text-gold rtl:rotate-180" aria-hidden />
          </LocaleLink>
        </li>
      ))}
    </ol>
  );
}

/** Shared "latest releases" section used by the books page and the home page. */
export function BookStrip({
  title,
  description,
  books,
  locale,
  dict,
  currency,
  href,
  linkLabel,
}: {
  title: string;
  description?: string;
  books: BookView[];
  locale: Locale;
  dict: ReturnType<typeof getDictionary>;
  currency: CurrencyConfig;
  href?: string;
  linkLabel?: string;
}) {
  if (books.length === 0) return null;
  return (
    <Section>
      <div className="container-page">
        <SectionHeading
          title={title}
          description={description}
          action={
            href ? (
              <Button asChild variant="outline" size="sm">
                <LocaleLink href={href} locale={locale}>
                  {linkLabel ?? dict.common.viewAll}
                  <ArrowRight className="rtl:rotate-180" aria-hidden />
                </LocaleLink>
              </Button>
            ) : undefined
          }
        />
        <BookGrid books={books} locale={locale} dict={dict} currency={currency} />
      </div>
    </Section>
  );
}

export function MetaRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border-subtle py-2.5 text-sm last:border-0">
      <dt className="text-smoke">{label}</dt>
      <dd className="text-end text-ivory/85">{value}</dd>
    </div>
  );
}

export function PublicationDate({ date, locale }: { date: Date | null; locale: Locale }) {
  if (!date) return null;
  return <time dateTime={date.toISOString()}>{formatDate(date, locale, 'long')}</time>;
}
