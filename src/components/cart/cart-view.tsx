'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Loader2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from './cart-provider';
import { useQuote } from './use-quote';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { LocaleLink } from '@/i18n/client-link';
import { formatMoney, type CurrencyConfig } from '@/lib/format';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { cn } from '@/lib/utils';

export function CartView({
  locale,
  dict,
  currency,
}: {
  locale: Locale;
  dict: Dictionary;
  currency: CurrencyConfig;
}) {
  const { items, remove, setQuantity, clear, isReady, discountCode, setDiscountCode } = useCart();
  const [discountInput, setDiscountInput] = useState(discountCode);
  const router = useRouter();

  // Bumping `quoteAttempt` changes the quote signature, re-running the request.
  const [quoteAttempt, setQuoteAttempt] = useState(0);
  const { quote, loading, error: quoteError } = useQuote(items, locale, { discountCode, attempt: quoteAttempt });

  const lines = quote?.lines ?? [];

  const applyDiscount = () => setDiscountCode(discountInput.trim().toUpperCase());

  if (!isReady) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="size-6 animate-spin text-gold" aria-label={dict.common.loading} />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border-subtle px-6 py-20 text-center">
        <ShoppingBag className="mx-auto size-10 text-gold/40" aria-hidden />
        <p className="mt-4 font-display text-2xl text-ivory">{dict.cart.empty}</p>
        <p className="mt-2 text-sm text-muted">{dict.cart.emptySubtitle}</p>
        <Button asChild className="mt-6">
          <LocaleLink href="/books" locale={locale}>
            {dict.cart.browseBooks}
          </LocaleLink>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_0.6fr]">
      <div>
        {quoteError ? (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-crimson/50 bg-crimson/10 px-4 py-3 text-[0.8rem] text-[#ffb3ad]"
          >
            <span>{dict.cart.quoteFailed}</span>
            <Button size="sm" variant="outline" onClick={() => setQuoteAttempt((value) => value + 1)}>
              {dict.cart.quoteRetry}
            </Button>
          </div>
        ) : null}
        <ul className="divide-y divide-border-subtle border-y border-border-subtle">
          {items.map((item) => {
            const line = lines.find((entry) => entry.formatId === item.formatId);
            const issue = line?.issue;
            return (
              <li key={item.formatId} className="flex gap-4 py-5">
                <LocaleLink
                  href={`/books/${item.slug}`}
                  locale={locale}
                  className="relative h-32 w-22 shrink-0 overflow-hidden rounded-xs bg-void"
                >
                  {item.coverUrl ? (
                    <Image src={item.coverUrl} alt={item.title} fill sizes="88px" className="object-cover" />
                  ) : null}
                </LocaleLink>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <LocaleLink
                        href={`/books/${item.slug}`}
                        locale={locale}
                        className="font-display text-lg text-ivory hover:text-gold-bright"
                      >
                        {item.title}
                      </LocaleLink>
                      <p className="mt-0.5 text-xs text-smoke">
                        {dict.cart.format}: {line?.formatLabel ?? item.formatLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(item.formatId)}
                      className="flex items-center gap-1 text-[0.72rem] text-smoke transition-colors hover:text-[#ff9d95]"
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                      {dict.cart.remove}
                    </button>
                  </div>

                  {issue ? (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[0.75rem] text-amber-300">
                      <AlertTriangle className="size-3.5" aria-hidden />
                      {issue === 'insufficient_stock' ? dict.cart.stockWarning : dict.cart.unavailableItem}
                    </p>
                  ) : null}

                  <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
                    <div className="flex items-center rounded-sm border border-border-subtle">
                      <button
                        type="button"
                        aria-label={dict.common.previous}
                        onClick={() => setQuantity(item.formatId, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        className="flex size-9 items-center justify-center text-ash hover:text-ivory disabled:opacity-40"
                      >
                        <Minus className="size-3.5" aria-hidden />
                      </button>
                      <span className="tabular w-9 text-center text-sm text-ivory">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={dict.common.next}
                        onClick={() => setQuantity(item.formatId, item.quantity + 1)}
                        disabled={item.maxQuantity !== null && item.quantity >= item.maxQuantity}
                        className="flex size-9 items-center justify-center text-ash hover:text-ivory disabled:opacity-40"
                      >
                        <Plus className="size-3.5" aria-hidden />
                      </button>
                    </div>

                    <p className="tabular text-lg text-gold-bright">
                      {formatMoney((line?.unitPrice ?? item.unitPrice) * item.quantity, locale, currency)}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-5 flex items-center justify-between">
          <Button asChild variant="ghost" size="sm">
            <LocaleLink href="/books" locale={locale}>
              {dict.cart.continueShopping}
            </LocaleLink>
          </Button>
          <button
            type="button"
            onClick={clear}
            className="text-[0.72rem] text-smoke transition-colors hover:text-[#ff9d95]"
          >
            {dict.cart.clearCart}
          </button>
        </div>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-lg border border-border-subtle bg-charcoal/60 p-6">
          <h2 className="font-display text-xl text-ivory">{dict.cart.orderSummary}</h2>

          <div className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted">{dict.cart.subtotal}</span>
              <span className="tabular text-ivory">
                {formatMoney(quote?.subtotal ?? items.reduce((sum, row) => sum + row.unitPrice * row.quantity, 0), locale, currency)}
              </span>
            </div>

            {quote && quote.discount > 0 ? (
              <div className="flex items-center justify-between text-emerald-300">
                <span>
                  {dict.cart.discount} {quote.discountCode ? `(${quote.discountCode})` : ''}
                </span>
                <span className="tabular">−{formatMoney(quote.discount, locale, currency)}</span>
              </div>
            ) : null}

            <div className="flex items-center justify-between">
              <span className="text-muted">{dict.cart.delivery}</span>
              <span className="text-[0.75rem] text-smoke">{dict.cart.deliveryNote}</span>
            </div>

            <hr className="gold-rule opacity-40" />

            <div className="flex items-center justify-between">
              <span className="text-ivory">{dict.cart.total}</span>
              <span className="tabular font-display text-2xl text-gold-bright">
                {formatMoney(
                  quote ? quote.subtotal - quote.discount : items.reduce((sum, row) => sum + row.unitPrice * row.quantity, 0),
                  locale,
                  currency,
                )}
              </span>
            </div>
          </div>

          <div className="mt-5">
            <label htmlFor="discount" className="mb-1.5 block text-[0.75rem] text-muted">
              {dict.cart.discountCode}
            </label>
            <div className="flex gap-2">
              <Input
                id="discount"
                value={discountInput}
                onChange={(event) => setDiscountInput(event.target.value.toUpperCase())}
                placeholder={dict.cart.discountPlaceholder}
                className="h-9 text-xs"
                dir="ltr"
              />
              <Button type="button" variant="subtle" size="sm" onClick={applyDiscount}>
                {dict.cart.applyDiscount}
              </Button>
            </div>
            {quote?.discountError ? (
              <p className="mt-1.5 text-xs text-[#ff9d95]">{dict.cart.invalidDiscount}</p>
            ) : null}
            {quote && quote.discount > 0 ? (
              <p className="mt-1.5 text-xs text-emerald-300">{dict.cart.discountApplied}</p>
            ) : null}
          </div>

          <Button
            className="mt-6 w-full"
            size="lg"
            disabled={Boolean(quote?.hasIssues) || items.length === 0}
            onClick={() => router.push(`/${locale}/checkout`)}
          >
            {loading ? <Loader2 className="animate-spin" aria-hidden /> : null}
            {dict.cart.checkout}
          </Button>

          {quote?.hasIssues ? (
            <p className={cn('mt-2 text-center text-xs text-amber-300')}>{dict.cart.stockWarning}</p>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
