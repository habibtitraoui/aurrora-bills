import Image from 'next/image';
import { ArrowRight, BookOpen } from 'lucide-react';
import { LocaleLink } from '@/i18n/client-link';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n';
import type { SeriesView } from '@/lib/services/catalog';
import { cn } from '@/lib/utils';

const statusKey = {
  ONGOING: 'statusOngoing',
  COMPLETED: 'statusCompleted',
  PLANNED: 'statusPlanned',
  HIATUS: 'statusHiatus',
} as const;

export function SeriesCard({
  series,
  locale,
  dict,
  className,
}: {
  series: SeriesView;
  locale: Locale;
  dict: Dictionary;
  className?: string;
}) {
  return (
    <article
      className={cn(
        'group relative overflow-hidden rounded-lg border border-border-subtle bg-charcoal/55 transition-colors hover:border-gold/35',
        className,
      )}
    >
      <div className="grid md:grid-cols-[1.1fr_1fr]">
        <div className="relative aspect-[16/10] md:aspect-auto md:min-h-64">
          {series.coverUrl ? (
            <Image
              src={series.coverUrl}
              alt={series.name}
              fill
              sizes="(max-width: 768px) 100vw, 45vw"
              className="object-cover opacity-80 transition-transform duration-[1.2s] group-hover:scale-[1.03]"
            />
          ) : (
            <div className="h-full bg-gradient-to-br from-burgundy/50 to-void" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/20 to-transparent md:bg-gradient-to-r md:from-transparent md:to-charcoal" />
        </div>

        <div className="flex flex-col p-6">
          <p className="eyebrow">{dict.series[statusKey[series.status]]}</p>
          <h3 className="mt-2 font-display text-2xl leading-snug text-ivory">{series.name}</h3>
          {series.description ? (
            <p className="mt-2 line-clamp-3 text-sm leading-7 text-muted">{series.description}</p>
          ) : null}

          <div className="mt-4 flex items-center gap-2 text-[0.75rem] text-smoke">
            <BookOpen className="size-3.5" aria-hidden />
            {dict.series.booksCount.replace('{count}', String(series.bookCount))}
          </div>

          {series.books.length > 0 ? (
            <ol className="mt-4 space-y-1.5 border-s border-border-subtle ps-3 text-[0.8rem] text-ivory/75">
              {series.books.slice(0, 3).map((entry) => (
                <li key={entry.book.id} className="flex gap-2">
                  <span className="tabular text-gold/80">{entry.position}.</span>
                  <span className="truncate">{entry.book.title}</span>
                </li>
              ))}
            </ol>
          ) : null}

          <LocaleLink
            href={`/series/${series.slug}`}
            locale={locale}
            className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[0.82rem] text-gold transition-colors hover:text-gold-bright"
          >
            {dict.series.viewSeries}
            <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden />
          </LocaleLink>
        </div>
      </div>
    </article>
  );
}
