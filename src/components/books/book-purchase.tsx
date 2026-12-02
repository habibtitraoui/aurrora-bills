'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Minus, Loader2, Plus, ShoppingBag, Zap } from 'lucide-react';
import { useCart } from '@/components/cart/cart-provider';
import { Button } from '@/components/ui/button';
import { formatMoney, type CurrencyConfig } from '@/lib/format';
import type { FormatView } from '@/lib/services/catalog';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { cn } from '@/lib/utils';

export function BookPurchase({
  bookId,
  slug,
  title,
  coverUrl,
  formats,
  locale,
  dict,
  currency,
}: {
  bookId: string;
  slug: string;
  title: string;
  coverUrl: string | null;
  formats: FormatView[];
  locale: Locale;
  dict: Dictionary;
  currency: CurrencyConfig;
}) {
  const purchasable = useMemo(
    () => formats.filter((format) => format.isAvailable && (format.isDigital || (format.availableQuantity ?? 0) > 0)),
    [formats],
  );
  const [selectedId, setSelectedId] = useState(purchasable[0]?.id ?? formats[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const { add } = useCart();
  const router = useRouter();

  const selected = formats.find((format) => format.id === selectedId) ?? formats[0];
  const isDigital = selected?.isDigital ?? false;
  const max = isDigital ? 10 : (selected?.availableQuantity ?? 0);
  const canBuy = Boolean(selected) && selected.isAvailable && (isDigital || max > 0);
  const safeQuantity = Math.min(Math.max(quantity, 1), Math.max(1, max));

  const addToCart = () => {
    if (!selected || !canBuy) return;
    add(
      {
        formatId: selected.id,
        bookId,
        slug,
        title,
        formatLabel: selected.label,
        coverUrl,
        unitPrice: selected.price,
        maxQuantity: selected.availableQuantity,
      },
      safeQuantity,
    );
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2200);
  };

  const buyNow = () => {
    if (!selected || !canBuy) return;
    add(
      {
        formatId: selected.id,
        bookId,
        slug,
        title,
        formatLabel: selected.label,
        coverUrl,
        unitPrice: selected.price,
        maxQuantity: selected.availableQuantity,
      },
      safeQuantity,
    );
    router.push(`/${locale}/checkout`);
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-[0.72rem] uppercase tracking-[0.18em] text-smoke">{dict.book.selectFormat}</p>
        <div className="grid gap-2">
          {formats.length === 0 ? (
            <p className="rounded-sm border border-border-subtle px-3 py-2.5 text-sm text-muted">
              {dict.book.unavailable}
            </p>
          ) : null}
          {formats.map((format) => {
            const available = format.isAvailable && (format.isDigital || (format.availableQuantity ?? 0) > 0);
            return (
              <button
                key={format.id}
                type="button"
                onClick={() => {
                  setSelectedId(format.id);
                  setQuantity(1);
                }}
                aria-pressed={format.id === selectedId}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-sm border px-3.5 py-2.5 text-start transition-colors',
                  format.id === selectedId
                    ? 'border-gold/60 bg-gold/[0.08]'
                    : 'border-border-subtle hover:border-gold/30',
                  !available && 'opacity-50',
                )}
              >
                <span className="flex flex-col">
                  <span className="text-sm text-ivory">{format.label}</span>
                  <span className="text-[0.68rem] text-smoke">
                    {available
                      ? format.isDigital
                        ? dict.availability.digital
                        : format.availableQuantity !== null && format.availableQuantity <= 3
                          ? dict.book.stockLeft.replace('{count}', String(format.availableQuantity))
                          : dict.availability.inStock
                      : dict.availability.outOfStock}
                  </span>
                </span>
                <span className="tabular flex items-center gap-2 text-sm text-gold-bright">
                  {format.compareAtPrice ? (
                    <span className="text-[0.72rem] text-smoke line-through">
                      {formatMoney(format.compareAtPrice, locale, currency)}
                    </span>
                  ) : null}
                  {formatMoney(format.price, locale, currency)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div>
          <p className="mb-2 text-[0.72rem] uppercase tracking-[0.18em] text-smoke">{dict.book.quantity}</p>
          <div className="flex h-11 items-center rounded-sm border border-border-subtle">
            <button
              type="button"
              aria-label={dict.common.previous}
              onClick={() => setQuantity(safeQuantity - 1)}
              disabled={safeQuantity <= 1}
              className="flex size-10 items-center justify-center text-ash transition-colors hover:text-ivory disabled:opacity-35"
            >
              <Minus className="size-3.5" aria-hidden />
            </button>
            <span className="tabular w-10 text-center text-sm text-ivory">{safeQuantity}</span>
            <button
              type="button"
              aria-label={dict.common.next}
              onClick={() => setQuantity(safeQuantity + 1)}
              disabled={!isDigital && safeQuantity >= max}
              className="flex size-10 items-center justify-center text-ash transition-colors hover:text-ivory disabled:opacity-35"
            >
              <Plus className="size-3.5" aria-hidden />
            </button>
          </div>
        </div>

        {selected ? (
          <div className="pb-1">
            <p className="text-[0.68rem] uppercase tracking-[0.16em] text-smoke">{dict.cart.total}</p>
            <p className="tabular font-display text-2xl text-gold-bright">
              {formatMoney(selected.price * safeQuantity, locale, currency)}
            </p>
          </div>
        ) : null}
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <Button type="button" size="lg" onClick={addToCart} disabled={!canBuy} variant="primary">
          {added ? <Check aria-hidden /> : <ShoppingBag aria-hidden />}
          {added ? dict.book.addedToCart : dict.book.addToCart}
        </Button>
        <Button type="button" size="lg" variant="outline" onClick={buyNow} disabled={!canBuy}>
          <Zap aria-hidden />
          {dict.book.buyNow}
        </Button>
      </div>

      {!canBuy ? <p className="text-xs text-smoke">{dict.book.unavailable}</p> : null}
    </div>
  );
}
