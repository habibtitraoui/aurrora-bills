'use client';

import * as Dialog from '@radix-ui/react-dialog';
import Image from 'next/image';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useCart } from './cart-provider';
import { Button } from '@/components/ui/button';
import { formatMoney, type CurrencyConfig } from '@/lib/format';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { LocaleLink } from '@/i18n/client-link';

export function CartDrawer({
  locale,
  dict,
  currency,
}: {
  locale: Locale;
  dict: Dictionary;
  currency: CurrencyConfig;
}) {
  const { items, isOpen, closeCart, remove, setQuantity, subtotal } = useCart();
  const pathname = usePathname();
  const router = useRouter();

  const goToCheckout = () => {
    closeCart();
    router.push(`/${locale}/checkout`);
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => (open ? null : closeCart())}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-void/80 backdrop-blur-sm" />
        <Dialog.Content className="fixed inset-y-0 end-0 z-50 flex h-full w-[min(26rem,92vw)] flex-col border-s border-border-subtle bg-charcoal shadow-2xl outline-none">
          <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
            <div>
              <Dialog.Title className="font-display text-lg text-ivory">{dict.cart.title}</Dialog.Title>
              <p className="text-[0.72rem] text-smoke">
                {dict.cart.items.replace('{count}', String(items.reduce((n, row) => n + row.quantity, 0)))}
              </p>
            </div>
            <Dialog.Close className="rounded-sm p-1.5 text-muted transition-colors hover:text-ivory">
              <X className="size-4" />
              <span className="sr-only">{dict.common.close}</span>
            </Dialog.Close>
          </div>

          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
              <ShoppingBag className="size-10 text-gold/40" aria-hidden />
              <div>
                <p className="font-display text-lg text-ivory">{dict.cart.empty}</p>
                <p className="mt-1 text-sm text-muted">{dict.cart.emptySubtitle}</p>
              </div>
              <Button asChild variant="outline" size="sm" onClick={closeCart}>
                <LocaleLink href="/books" locale={locale}>
                  {dict.cart.browseBooks}
                </LocaleLink>
              </Button>
            </div>
          ) : (
            <>
              <ul className="flex-1 divide-y divide-border-subtle overflow-y-auto px-5">
                {items.map((item) => (
                  <li key={item.formatId} className="flex gap-3 py-4">
                    <LocaleLink
                      href={`/books/${item.slug}`}
                      locale={locale}
                      onClick={closeCart}
                      className="relative h-24 w-16 shrink-0 overflow-hidden rounded-xs bg-void"
                    >
                      {item.coverUrl ? (
                        <Image src={item.coverUrl} alt={item.title} fill sizes="64px" className="object-cover" />
                      ) : null}
                    </LocaleLink>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <LocaleLink
                        href={`/books/${item.slug}`}
                        locale={locale}
                        onClick={closeCart}
                        className="truncate text-sm text-ivory hover:text-gold-bright"
                      >
                        {item.title}
                      </LocaleLink>
                      <p className="text-[0.7rem] text-smoke">{item.formatLabel}</p>
                      <p className="tabular mt-1 text-sm text-gold-bright">
                        {formatMoney(item.unitPrice, locale, currency)}
                      </p>
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <div className="flex items-center rounded-sm border border-border-subtle">
                          <button
                            type="button"
                            aria-label={dict.common.previous}
                            onClick={() => setQuantity(item.formatId, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                            className="flex size-7 items-center justify-center text-ash transition-colors hover:text-ivory disabled:opacity-40"
                          >
                            <Minus className="size-3" aria-hidden />
                          </button>
                          <span className="tabular w-7 text-center text-xs text-ivory">{item.quantity}</span>
                          <button
                            type="button"
                            aria-label={dict.common.next}
                            onClick={() => setQuantity(item.formatId, item.quantity + 1)}
                            disabled={item.maxQuantity !== null && item.quantity >= item.maxQuantity}
                            className="flex size-7 items-center justify-center text-ash transition-colors hover:text-ivory disabled:opacity-40"
                          >
                            <Plus className="size-3" aria-hidden />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(item.formatId)}
                          className="flex items-center gap-1 text-[0.7rem] text-smoke transition-colors hover:text-[#ff9d95]"
                        >
                          <Trash2 className="size-3" aria-hidden />
                          {dict.cart.remove}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="border-t border-border-subtle px-5 py-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted">{dict.cart.subtotal}</span>
                  <span className="tabular text-lg text-ivory">
                    {formatMoney(subtotal, locale, currency)}
                  </span>
                </div>
                <p className="mt-1 text-[0.7rem] text-smoke">{dict.cart.deliveryNote}</p>
                <div className="mt-4 grid gap-2">
                  <Button onClick={goToCheckout} className="w-full" disabled={pathname.includes('/checkout')}>
                    {dict.cart.checkout}
                  </Button>
                  <Button asChild variant="ghost" size="sm" onClick={closeCart}>
                    <LocaleLink href="/books" locale={locale}>
                      {dict.cart.continueShopping}
                    </LocaleLink>
                  </Button>
                </div>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
