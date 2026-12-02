import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { CheckCircle2, Download, Printer } from 'lucide-react';
import { getPageContext, type PageParams } from '@/i18n/server';
import { LocaleLink } from '@/i18n/client-link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getOrderForGuest } from '@/lib/services/commerce';
import { getGeneral, getPayments } from '@/lib/settings';
import { formatDate, formatDateTime, formatMoney } from '@/lib/format';
import { getWilayaName } from '@/lib/algeria';

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; number: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { locale, dict } = await getPageContext(params as unknown as PageParams['params']);
  const { number } = await params;
  const { t: token } = await searchParams;

  if (!token) notFound();
  const order = await getOrderForGuest(number, token);
  if (!order) notFound();

  const [general, payments] = await Promise.all([getGeneral(), getPayments(locale)]);
  const currency = general.currency;

  const statusLabels: Record<string, string> = {
    PENDING: dict.order.statusPending,
    CONFIRMED: dict.order.statusConfirmed,
    PREPARING: dict.order.statusPreparing,
    SHIPPED: dict.order.statusShipped,
    DELIVERED: dict.order.statusDelivered,
    CANCELLED: dict.order.statusCancelled,
    RETURNED: dict.order.statusReturned,
  };
  const paymentLabels: Record<string, string> = {
    PENDING: dict.order.payPending,
    AWAITING_TRANSFER: dict.order.payAwaiting,
    PARTIALLY_PAID: dict.order.payPartial,
    PAID: dict.order.payPaid,
    FAILED: dict.order.payFailed,
    REFUNDED: dict.order.payRefunded,
  };

  const paymentInstructions =
    order.paymentMethod === 'BANK_TRANSFER'
      ? payments.bankTransfer.instructions
      : order.paymentMethod === 'POSTAL_TRANSFER'
        ? payments.postalTransfer.instructions
        : '';

  const invoiceUrl = `/api/orders/${order.orderNumber}/invoice?t=${token}`;

  return (
    <div className="container-page max-w-4xl py-12 md:py-16">
      <div className="flex flex-col items-center text-center">
        <span className="flex size-14 items-center justify-center rounded-full border border-emerald-600/40 bg-emerald-950/40">
          <CheckCircle2 className="size-7 text-emerald-300" aria-hidden />
        </span>
        <h1 className="mt-5 font-display text-3xl text-ivory md:text-4xl">{dict.order.thankYou}</h1>
        <p className="mt-2 text-sm text-muted">{dict.order.keepOrderNumber}</p>
        <p className="tabular mt-4 rounded-sm border border-gold/40 bg-gold/[0.07] px-5 py-2 font-display text-2xl tracking-wider text-gold-bright">
          {order.orderNumber}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Badge variant={order.status === 'CANCELLED' ? 'crimson' : order.status === 'DELIVERED' ? 'success' : 'gold'}>
            {dict.order.status}: {statusLabels[order.status] ?? order.status}
          </Badge>
          <Badge variant={order.paymentStatus === 'PAID' ? 'success' : 'warning'}>
            {dict.order.paymentStatus}: {paymentLabels[order.paymentStatus] ?? order.paymentStatus}
          </Badge>
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section className="rounded-lg border border-border-subtle bg-charcoal/50 p-6">
          <h2 className="text-[0.72rem] uppercase tracking-[0.2em] text-gold">{dict.order.deliveryInfo}</h2>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-smoke">{dict.checkout.fullName}</dt>
              <dd className="text-ivory/85">{order.customerName}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-smoke">{dict.checkout.phone}</dt>
              <dd className="tabular text-ivory/85" dir="ltr">{order.customerPhone}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-smoke">{dict.checkout.wilaya}</dt>
              <dd className="text-ivory/85">{getWilayaName(order.delivery?.wilaya ?? '', locale)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-smoke">{dict.checkout.commune}</dt>
              <dd className="text-ivory/85">{order.delivery?.commune}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-smoke">{dict.checkout.address}</dt>
              <dd className="text-end text-ivory/85">{order.delivery?.address}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-lg border border-border-subtle bg-charcoal/50 p-6">
          <h2 className="text-[0.72rem] uppercase tracking-[0.2em] text-gold">{dict.order.payment}</h2>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-smoke">{dict.checkout.paymentMethod}</dt>
              <dd className="text-ivory/85">
                {order.paymentMethod === 'BANK_TRANSFER'
                  ? dict.checkout.bankTransfer
                  : order.paymentMethod === 'POSTAL_TRANSFER'
                    ? dict.checkout.postalTransfer
                    : dict.checkout.cod}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-smoke">{dict.order.placedOn}</dt>
              <dd className="text-ivory/85">{formatDateTime(order.createdAt, locale)}</dd>
            </div>
            {order.delivery?.estimatedDelivery ? (
              <div className="flex justify-between gap-4">
                <dt className="text-smoke">{dict.checkout.estimatedDelivery}</dt>
                <dd className="text-ivory/85">{order.delivery.estimatedDelivery}</dd>
              </div>
            ) : null}
          </dl>
          {paymentInstructions ? (
            <p className="mt-4 whitespace-pre-line rounded-xs border border-border-subtle bg-void/40 p-3 text-xs leading-6 text-ivory/75">
              {paymentInstructions}
            </p>
          ) : null}
        </section>
      </div>

      <section className="mt-6 rounded-lg border border-border-subtle bg-charcoal/50 p-6">
        <h2 className="text-[0.72rem] uppercase tracking-[0.2em] text-gold">{dict.order.items}</h2>
        <ul className="mt-4 divide-y divide-border-subtle">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center gap-4 py-3">
              <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded-xs bg-void">
                {item.coverSnapshot ? (
                  <Image src={item.coverSnapshot} alt="" fill sizes="44px" className="object-cover" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-ivory">{item.titleSnapshot}</p>
                <p className="text-[0.7rem] text-smoke">
                  {item.formatSnapshot} × {item.quantity}
                </p>
              </div>
              <p className="tabular text-sm text-gold-bright">
                {formatMoney(item.lineTotal, locale, currency)}
              </p>
            </li>
          ))}
        </ul>

        <dl className="mt-4 space-y-2 border-t border-border-subtle pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">{dict.checkout.subtotal}</dt>
            <dd className="tabular text-ivory">{formatMoney(order.subtotal, locale, currency)}</dd>
          </div>
          {Number(order.discountTotal) > 0 ? (
            <div className="flex justify-between text-emerald-300">
              <dt>{dict.checkout.discount}</dt>
              <dd className="tabular">−{formatMoney(order.discountTotal, locale, currency)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between">
            <dt className="text-muted">{dict.checkout.deliveryFee}</dt>
            <dd className="tabular text-ivory">{formatMoney(order.deliveryFee, locale, currency)}</dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-border-subtle pt-3">
            <dt className="text-ivory">{dict.order.total}</dt>
            <dd className="tabular font-display text-2xl text-gold-bright">
              {formatMoney(order.total, locale, currency)}
            </dd>
          </div>
        </dl>
      </section>

      {order.statusHistory.length > 0 ? (
        <section className="mt-6 rounded-lg border border-border-subtle p-6">
          <h2 className="text-[0.72rem] uppercase tracking-[0.2em] text-gold">{dict.order.status}</h2>
          <ol className="mt-3 space-y-2 text-sm">
            {order.statusHistory.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-4 text-ivory/75">
                <span>{statusLabels[entry.toStatus] ?? entry.toStatus}</span>
                <span className="text-xs text-smoke">{formatDateTime(entry.createdAt, locale)}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={invoiceUrl}>
              <Download aria-hidden />
              {dict.order.downloadInvoice}
            </a>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <a href={invoiceUrl} target="_blank" rel="noreferrer">
              <Printer aria-hidden />
              {dict.order.printInvoice}
            </a>
          </Button>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="ghost" size="sm">
            <LocaleLink href="/contact" locale={locale}>
              {dict.order.contactUs}
            </LocaleLink>
          </Button>
          <Button asChild size="sm">
            <LocaleLink href="/books" locale={locale}>
              {dict.cart.continueShopping}
            </LocaleLink>
          </Button>
        </div>
      </div>

      <p className="mt-6 text-center text-[0.68rem] text-smoke">
        {formatDate(order.createdAt, locale, 'long')} · {general.siteName}
      </p>
    </div>
  );
}
