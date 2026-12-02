import { BadgeCheck, Quote } from 'lucide-react';
import { LocaleLink } from '@/i18n/client-link';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n';
import type { ReviewView } from '@/lib/services/content';
import { Stars } from './stars';
import { cn } from '@/lib/utils';

export function ReviewCard({
  review,
  locale,
  dict,
  showBook = true,
  className,
}: {
  review: ReviewView;
  locale: Locale;
  dict: Dictionary;
  showBook?: boolean;
  className?: string;
}) {
  return (
    <article
      className={cn(
        'relative flex h-full flex-col rounded-lg border border-border-subtle bg-charcoal/55 p-6',
        className,
      )}
    >
      <Quote className="size-6 text-gold/30" aria-hidden />
      <Stars value={review.rating} className="mt-2" label={`${review.rating} / 5`} />

      {review.title ? (
        <h3 className="mt-3 font-display text-lg text-ivory">{review.title}</h3>
      ) : null}

      <p className="mt-2 flex-1 text-sm leading-7 text-ivory/80">{review.text}</p>

      <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4 text-[0.72rem]">
        <span className="flex items-center gap-2 text-muted">
          <span className="flex size-7 items-center justify-center rounded-full bg-gold/15 text-[0.7rem] text-gold-bright">
            {review.customerName.trim().slice(0, 1)}
          </span>
          {review.customerName}
          {review.isVerifiedPurchase ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-700/40 bg-emerald-950/40 px-2 py-0.5 text-emerald-200">
              <BadgeCheck className="size-3" aria-hidden />
              {dict.reviews.verifiedPurchase}
            </span>
          ) : null}
        </span>
        {showBook ? (
          <LocaleLink
            href={`/books/${review.bookSlug}`}
            locale={locale}
            className="text-gold/80 transition-colors hover:text-gold-bright"
          >
            {review.bookTitle}
          </LocaleLink>
        ) : null}
      </footer>
    </article>
  );
}
