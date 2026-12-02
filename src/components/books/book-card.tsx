import Image from 'next/image';
import { Star } from 'lucide-react';
import type { BookView } from '@/lib/services/catalog';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { formatMoney, type CurrencyConfig } from '@/lib/format';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { LocaleLink } from '@/i18n/client-link';
import { AddToCartButton } from './add-to-cart-button';

export function BookCard({
  book,
  locale,
  dict,
  currency,
  priority = false,
  className,
}: {
  book: BookView;
  locale: Locale;
  dict: Dictionary;
  currency: CurrencyConfig;
  priority?: boolean;
  className?: string;
}) {
  const format = book.formats.find((item) => item.isAvailable && (item.isDigital || (item.availableQuantity ?? 0) > 0));
  const lowStock =
    format && !format.isDigital && format.availableQuantity !== null && format.availableQuantity <= 3;

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-lg border border-border-subtle bg-charcoal/70 transition-all duration-500 hover:border-gold/40 hover:shadow-[0_30px_60px_-40px_rgba(198,161,106,0.45)]',
        className,
      )}
    >
      <LocaleLink href={`/books/${book.slug}`} className="relative block aspect-[2/3] overflow-hidden bg-void">
        {book.coverUrl ? (
          <Image
            src={book.coverUrl}
            alt={book.title}
            fill
            sizes="(max-width: 640px) 55vw, (max-width: 1024px) 33vw, 22vw"
            priority={priority}
            className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-burgundy-deep to-void p-6 text-center font-display text-lg text-gold/70">
            {book.title}
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-void/85 via-void/5 to-transparent opacity-80" />

        <div className="absolute start-3 top-3 flex flex-col items-start gap-1.5">
          {book.series ? (
            <span className="rounded-full border border-gold/35 bg-void/70 px-2.5 py-0.5 text-[0.65rem] text-gold-bright backdrop-blur">
              {dict.series.bookNumber.replace('{number}', String(book.series.position))}
            </span>
          ) : null}
          {book.isFeatured ? (
            <span className="rounded-full bg-fire/85 px-2.5 py-0.5 text-[0.65rem] text-ivory">
              {dict.common.featured}
            </span>
          ) : null}
        </div>

        <span
          className={cn(
            'absolute end-3 top-3 rounded-full px-2.5 py-0.5 text-[0.65rem] backdrop-blur',
            book.isAvailable
              ? lowStock
                ? 'bg-amber-500/20 text-amber-200'
                : 'bg-emerald-600/20 text-emerald-200'
              : 'bg-void/75 text-ash',
          )}
        >
          {book.isAvailable ? (lowStock ? dict.availability.lowStock : dict.availability.inStock) : dict.availability.outOfStock}
        </span>
      </LocaleLink>

      <div className="flex flex-1 flex-col p-4">
        {book.series ? (
          <p className="text-[0.68rem] uppercase tracking-[0.16em] text-gold/80">{book.series.name}</p>
        ) : book.category ? (
          <p className="text-[0.68rem] uppercase tracking-[0.16em] text-gold/70">{book.category.name}</p>
        ) : null}

        <h3 className="mt-1.5 font-display text-[1.15rem] leading-snug text-ivory">
          <LocaleLink href={`/books/${book.slug}`} className="transition-colors hover:text-gold-bright">
            {book.title}
          </LocaleLink>
        </h3>

        {book.shortDescription ? (
          <p className="mt-2 line-clamp-2 text-[0.8rem] leading-6 text-muted">{book.shortDescription}</p>
        ) : null}

        {book.ratingCount > 0 ? (
          <p className="mt-2 flex items-center gap-1.5 text-[0.72rem] text-gold/90">
            <Star className="size-3 fill-gold text-gold" aria-hidden />
            <span className="tabular">{formatNumber(Number(book.ratingAvg.toFixed(1)), locale)}</span>
            <span className="text-smoke">
              ({dict.reviews.reviewsCount.replace('{count}', String(book.ratingCount))})
            </span>
          </p>
        ) : null}

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-[0.65rem] uppercase tracking-[0.14em] text-smoke">{dict.books.from}</p>
              <p className="tabular font-display text-lg text-gold-bright">
                {book.price !== null ? formatMoney(book.price, locale, currency) : dict.books.priceUnavailable}
              </p>
            </div>
            {book.formats.length > 1 ? (
              <span className="text-[0.68rem] text-smoke">
                {dict.books.formatsCount.replace('{count}', String(book.formats.length))}
              </span>
            ) : null}
          </div>

          <AddToCartButton
            locale={locale}
            dict={dict}
            disabled={!format}
            payload={
              format
                ? {
                    formatId: format.id,
                    bookId: book.id,
                    slug: book.slug,
                    title: book.title,
                    formatLabel: format.label,
                    coverUrl: book.coverUrl,
                    unitPrice: format.price,
                    maxQuantity: format.availableQuantity,
                  }
                : null
            }
            className="mt-3 w-full"
            size="sm"
          />
        </div>
      </div>
    </article>
  );
}

export function BookGrid({
  books,
  locale,
  dict,
  currency,
}: {
  books: BookView[];
  locale: Locale;
  dict: Dictionary;
  currency: CurrencyConfig;
}) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {books.map((book, index) => (
        <BookCard
          key={book.id}
          book={book}
          locale={locale}
          dict={dict}
          currency={currency}
          priority={index < 4}
        />
      ))}
    </div>
  );
}
