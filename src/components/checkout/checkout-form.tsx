'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Loader2, Lock } from 'lucide-react';
import { useCart } from '@/components/cart/cart-provider';
import { requestJson } from '@/lib/http-client';
import { useQuote } from '@/components/cart/use-quote';
import { Button } from '@/components/ui/button';
import { FieldError, FieldHint, Input, Label, Select, Textarea } from '@/components/ui/form';
import { LocaleLink } from '@/i18n/client-link';
import { formatMoney, type CurrencyConfig } from '@/lib/format';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { wilayas } from '@/lib/algeria';
import { cn } from '@/lib/utils';
import type { PaymentsContent } from '@/lib/validations/content';

type DeliveryZoneView = {
  code: string;
  homeFee: string;
  deskFee: string;
  estimatedDays: string | null;
};

export function CheckoutForm({
  locale,
  dict,
  currency,
  zones,
  payments,
  siteName,
}: {
  locale: Locale;
  dict: Dictionary;
  currency: CurrencyConfig;
  zones: DeliveryZoneView[];
  payments: PaymentsContent;
  siteName: string;
}) {
  const { items, isReady, clear, discountCode } = useCart();
  const router = useRouter();
  const [values, setValues] = useState({
    fullName: '',
    phone: '',
    email: '',
    wilayaCode: '',
    commune: '',
    address: '',
    instructions: '',
  });
  const [deliveryMethod, setDeliveryMethod] = useState<'HOME' | 'DESK'>('HOME');
  const [paymentMethod, setPaymentMethod] = useState<'CASH_ON_DELIVERY' | 'BANK_TRANSFER' | 'POSTAL_TRANSFER'>(
    'CASH_ON_DELIVERY',
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { quote } = useQuote(items, locale, {
    wilayaCode: values.wilayaCode || undefined,
    deliveryMethod,
    discountCode,
  });

  const zone = zones.find((item) => item.code === values.wilayaCode);
  const communes = useMemo(
    () => wilayas.find((item) => item.code === values.wilayaCode)?.communes ?? [],
    [values.wilayaCode],
  );

  const enabledPayments = useMemo(() => {
    const options: {
      value: typeof paymentMethod;
      label: string;
      description: string;
      instructions: string;
    }[] = [];
    if (payments.cod.enabled) {
      options.push({
        value: 'CASH_ON_DELIVERY',
        label: dict.checkout.cod,
        description: dict.checkout.codDescription,
        instructions: payments.cod.instructions,
      });
    }
    if (payments.bankTransfer.enabled) {
      options.push({
        value: 'BANK_TRANSFER',
        label: dict.checkout.bankTransfer,
        description: dict.checkout.bankTransferDescription,
        instructions: payments.bankTransfer.instructions,
      });
    }
    if (payments.postalTransfer.enabled) {
      options.push({
        value: 'POSTAL_TRANSFER',
        label: dict.checkout.postalTransfer,
        description: dict.checkout.postalTransferDescription,
        instructions: payments.postalTransfer.instructions,
      });
    }
    return options;
  }, [payments, dict.checkout]);

  useEffect(() => {
    if (enabledPayments.length > 0 && !enabledPayments.some((option) => option.value === paymentMethod)) {
      setPaymentMethod(enabledPayments[0].value);
    }
  }, [enabledPayments, paymentMethod]);

  useEffect(() => {
    if (values.wilayaCode) {
      setValues((current) => ({ ...current, commune: '' }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values.wilayaCode]);

  const update =
    (key: keyof typeof values) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setValues((current) => ({ ...current, [key]: event.target.value }));

  const deliveryAvailable = quote ? quote.deliveryAvailable : true;
  const blocked = Boolean(quote?.hasIssues) || (Boolean(values.wilayaCode) && !deliveryAvailable);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (items.length === 0) {
      setError(dict.checkout.emptyCart);
      return;
    }
    if (blocked) {
      setError(dict.checkout.stockError);
      return;
    }
    setSubmitting(true);

    // Never retried automatically: a checkout must not be submitted twice.
    const result = await requestJson<{ ok?: boolean; error?: string; orderUrl?: string }>('/api/orders', {
      method: 'POST',
      body: {
        ...values,
        deliveryMethod,
        paymentMethod,
        discountCode,
        locale,
        items: items.map((item) => ({ formatId: item.formatId, quantity: item.quantity })),
      },
      timeoutMs: 30_000,
    });

    if (!result.ok || !result.data?.ok || !result.data.orderUrl) {
      // Transport errors carry `error`; a 2xx body without orderUrl falls back
      // to the server's own error code.
      const code = result.ok ? result.data?.error : result.error;
      setError(
        code === 'STOCK'
          ? dict.checkout.stockError
          : code === 'DELIVERY'
            ? dict.checkout.noDelivery
            : code === 'RATE_LIMITED'
              ? dict.checkout.rateLimit
              : dict.checkout.error,
      );
      setSubmitting(false);
      return;
    }

    clear();
    router.push(result.data.orderUrl);
  }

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
        <p className="font-display text-2xl text-ivory">{dict.checkout.emptyCart}</p>
        <Button asChild className="mt-6">
          <LocaleLink href="/books" locale={locale}>
            {dict.cart.browseBooks}
          </LocaleLink>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr]" noValidate>
      <div className="space-y-8">
        {/* Customer */}
        <section className="rounded-lg border border-border-subtle bg-charcoal/50 p-6">
          <h2 className="font-display text-xl text-ivory">{dict.checkout.customerInfo}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="fullName" required>
                {dict.checkout.fullName}
              </Label>
              <Input id="fullName" value={values.fullName} onChange={update('fullName')} required autoComplete="name" minLength={2} />
            </div>
            <div>
              <Label htmlFor="phone" required>
                {dict.checkout.phone}
              </Label>
              <Input
                id="phone"
                type="tel"
                dir="ltr"
                value={values.phone}
                onChange={update('phone')}
                required
                autoComplete="tel"
                inputMode="tel"
                placeholder={dict.checkout.phonePlaceholder}
              />
            </div>
            <div>
              <Label htmlFor="email">{dict.checkout.emailOptional}</Label>
              <Input id="email" type="email" dir="ltr" value={values.email} onChange={update('email')} autoComplete="email" />
            </div>
          </div>
        </section>

        {/* Delivery */}
        <section className="rounded-lg border border-border-subtle bg-charcoal/50 p-6">
          <h2 className="font-display text-xl text-ivory">{dict.order.deliveryInfo}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="wilaya" required>
                {dict.checkout.wilaya}
              </Label>
              <Select id="wilaya" value={values.wilayaCode} onChange={update('wilayaCode')} required>
                <option value="">{dict.checkout.selectWilaya}</option>
                {wilayas.map((wilaya) => (
                  <option key={wilaya.code} value={wilaya.code}>
                    {wilaya.code} — {locale === 'ar' ? wilaya.ar : wilaya.fr}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="commune" required>
                {dict.checkout.commune}
              </Label>
              {communes.length > 0 ? (
                <Select id="commune" value={values.commune} onChange={update('commune')} required>
                  <option value="">{dict.checkout.selectCommune}</option>
                  {communes.map((commune) => (
                    <option key={`${commune.ar}-${commune.latin}`} value={locale === 'ar' ? commune.ar : commune.latin}>
                      {locale === 'ar' ? commune.ar : commune.latin}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input id="commune" value={values.commune} onChange={update('commune')} required />
              )}
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="address" required>
                {dict.checkout.address}
              </Label>
              <Input
                id="address"
                value={values.address}
                onChange={update('address')}
                required
                minLength={5}
                placeholder={dict.checkout.addressPlaceholder}
                autoComplete="street-address"
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="instructions">{dict.checkout.instructionsOptional}</Label>
              <Textarea id="instructions" value={values.instructions} onChange={update('instructions')} rows={3} maxLength={600} />
            </div>
          </div>

          <fieldset className="mt-6">
            <legend className="mb-2 text-[0.8rem] font-medium text-ivory/85">{dict.checkout.deliveryMethod}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  {
                    value: 'HOME' as const,
                    label: dict.checkout.homeDelivery,
                    fee: zone ? formatMoney(zone.homeFee, locale, currency) : null,
                    available: true,
                  },
                  {
                    value: 'DESK' as const,
                    label: dict.checkout.deskDelivery,
                    fee: zone ? formatMoney(zone.deskFee, locale, currency) : null,
                    available: true,
                  },
                ]
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setDeliveryMethod(option.value)}
                  aria-pressed={deliveryMethod === option.value}
                  disabled={!option.available}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-sm border px-4 py-3 text-start text-sm transition-colors disabled:opacity-45',
                    deliveryMethod === option.value
                      ? 'border-gold/60 bg-gold/[0.08] text-ivory'
                      : 'border-border-subtle text-ivory/80 hover:border-gold/30',
                  )}
                >
                  <span>{option.label}</span>
                  {option.fee ? <span className="tabular text-xs text-gold-bright">{option.fee}</span> : null}
                </button>
              ))}
            </div>
            {!deliveryAvailable ? (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-300">
                <AlertTriangle className="size-3.5" aria-hidden />
                {dict.checkout.noDelivery}
              </p>
            ) : null}
            {zone?.estimatedDays ? (
              <FieldHint>
                {dict.checkout.estimatedDelivery}: {zone.estimatedDays}
              </FieldHint>
            ) : null}
          </fieldset>
        </section>

        {/* Payment */}
        <section className="rounded-lg border border-border-subtle bg-charcoal/50 p-6">
          <h2 className="font-display text-xl text-ivory">{dict.checkout.paymentMethod}</h2>
          <div className="mt-5 space-y-2">
            {enabledPayments.map((option) => (
              <label
                key={option.value}
                className={cn(
                  'flex cursor-pointer gap-3 rounded-sm border p-4 transition-colors',
                  paymentMethod === option.value
                    ? 'border-gold/60 bg-gold/[0.08]'
                    : 'border-border-subtle hover:border-gold/30',
                )}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value={option.value}
                  checked={paymentMethod === option.value}
                  onChange={() => setPaymentMethod(option.value)}
                  className="mt-1 size-4 accent-gold"
                />
                <span>
                  <span className="block text-sm text-ivory">{option.label}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted">{option.description}</span>
                  {paymentMethod === option.value && option.instructions ? (
                    <span className="mt-2 block whitespace-pre-line rounded-xs border border-border-subtle bg-void/40 p-3 text-xs leading-6 text-ivory/75">
                      {option.instructions}
                    </span>
                  ) : null}
                </span>
              </label>
            ))}
            {enabledPayments.length === 0 ? (
              <p className="text-sm text-muted">{dict.checkout.noDelivery}</p>
            ) : null}
          </div>
        </section>
      </div>

      {/* Summary */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-lg border border-border-subtle bg-charcoal/70 p-6">
          <h2 className="font-display text-xl text-ivory">{dict.checkout.summary}</h2>

          <ul className="mt-4 space-y-3">
            {items.map((item) => {
              const line = quote?.lines.find((entry) => entry.formatId === item.formatId);
              return (
                <li key={item.formatId} className="flex gap-3">
                  <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded-xs bg-void">
                    {item.coverUrl ? <Image src={item.coverUrl} alt="" fill sizes="44px" className="object-cover" /> : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.82rem] text-ivory">{item.title}</p>
                    <p className="text-[0.7rem] text-smoke">
                      {line?.formatLabel ?? item.formatLabel} × {item.quantity}
                    </p>
                  </div>
                  <p className="tabular text-[0.8rem] text-gold-bright">
                    {formatMoney((line?.unitPrice ?? item.unitPrice) * item.quantity, locale, currency)}
                  </p>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 space-y-2.5 border-t border-border-subtle pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">{dict.checkout.subtotal}</span>
              <span className="tabular text-ivory">{formatMoney(quote?.subtotal ?? 0, locale, currency)}</span>
            </div>
            {quote && quote.discount > 0 ? (
              <div className="flex justify-between text-emerald-300">
                <span>{dict.checkout.discount}</span>
                <span className="tabular">−{formatMoney(quote.discount, locale, currency)}</span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span className="text-muted">{dict.checkout.deliveryFee}</span>
              <span className="tabular text-ivory">
                {quote?.deliveryFee === 0
                  ? dict.checkout.freeDelivery
                  : quote?.deliveryFee != null
                    ? formatMoney(quote.deliveryFee, locale, currency)
                    : dict.checkout.selectWilayaFirst}
              </span>
            </div>
            <div className="flex items-baseline justify-between border-t border-border-subtle pt-3">
              <span className="text-ivory">{dict.checkout.total}</span>
              <span className="tabular font-display text-2xl text-gold-bright">
                {formatMoney(quote?.total ?? 0, locale, currency)}
              </span>
            </div>
          </div>

          <FieldError>{error}</FieldError>

          <Button type="submit" size="lg" className="mt-5 w-full" disabled={submitting || blocked}>
            {submitting ? <Loader2 className="animate-spin" aria-hidden /> : <Lock aria-hidden />}
            {submitting ? dict.checkout.placingOrder : dict.checkout.placeOrder}
          </Button>

          <p className="mt-3 text-center text-[0.68rem] leading-5 text-smoke">{dict.checkout.secureNote}</p>
          <p className="mt-1 text-center text-[0.68rem] text-smoke">{siteName}</p>
        </div>
      </aside>
    </form>
  );
}
