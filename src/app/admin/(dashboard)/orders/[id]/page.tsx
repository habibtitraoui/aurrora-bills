import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, FileDown, Printer } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { ActionForm } from '@/components/admin/action-form';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/admin/status-badge';
import { adminDict } from '@/i18n/admin';
import { getOrderById, ORDER_STATUS_FLOW } from '@/lib/services/orders';
import { getGeneral } from '@/lib/settings';
import { formatDateTime, formatMoney } from '@/lib/format';
import { getWilayaName } from '@/lib/algeria';
import {
  changeStatusAction,
  recordPaymentAction,
  saveNotesAction,
  updateDeliveryAction,
} from '@/app/admin/actions/orders';

export const dynamic = 'force-dynamic';

const STATUS_LABEL: Record<string, string> = {
  PENDING: adminDict.orders.statusPending,
  CONFIRMED: adminDict.orders.statusConfirmed,
  PREPARING: adminDict.orders.statusPreparing,
  SHIPPED: adminDict.orders.statusShipped,
  DELIVERED: adminDict.orders.statusDelivered,
  CANCELLED: adminDict.orders.statusCancelled,
  RETURNED: adminDict.orders.statusReturned,
};

const PAYMENT_LABEL: Record<string, string> = {
  PENDING: adminDict.orders.pending,
  AWAITING_TRANSFER: adminDict.orders.awaitingTransfer,
  PARTIALLY_PAID: adminDict.orders.partiallyPaid,
  PAID: adminDict.orders.paid,
  FAILED: adminDict.orders.failed,
  REFUNDED: adminDict.orders.refunded,
};

const METHOD_LABEL: Record<string, string> = {
  CASH_ON_DELIVERY: 'الدفع عند الاستلام',
  BANK_TRANSFER: 'تحويل بنكي',
  POSTAL_TRANSFER: 'تحويل بريدي',
};

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [order, general] = await Promise.all([getOrderById(id), getGeneral()]);
  if (!order) notFound();

  const money = (value: string | number) => formatMoney(value, 'ar', general.currency);
  const nextStatuses = ORDER_STATUS_FLOW[order.status] ?? [];
  const paid = order.payments
    .filter((payment) => payment.status === 'PAID')
    .reduce((sum, payment) => sum + Number(payment.amount), 0);
  const remaining = Math.max(0, Number(order.total) - paid);
  const invoiceUrl = `/api/admin/orders/${order.id}/invoice`;

  return (
    <>
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-1.5 text-[0.75rem] text-smoke hover:text-gold">
        <ArrowRight className="size-3.5 rotate-180" aria-hidden />
        {adminDict.nav.orders}
      </Link>

      <AdminPageHeader
        title={order.orderNumber}
        subtitle={formatDateTime(order.createdAt, 'ar')}
        actions={
          <>
            <a
              href={invoiceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xs border border-border-subtle px-3 text-[0.75rem] text-ivory hover:border-gold/40"
            >
              <FileDown className="size-3.5" aria-hidden />
              {adminDict.orders.printInvoice}
            </a>
            <a
              href={invoiceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xs border border-border-subtle px-3 text-[0.75rem] text-ivory hover:border-gold/40"
            >
              <Printer className="size-3.5" aria-hidden />
              {adminDict.common.print}
            </a>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          {/* Items */}
          <section className="admin-panel">
            <div className="admin-panel-header">
              <h2 className="text-sm text-ivory">{adminDict.orders.items}</h2>
              <div className="flex items-center gap-2">
                <OrderStatusBadge status={order.status} />
                <PaymentStatusBadge status={order.paymentStatus} />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{adminDict.inventory.book}</th>
                    <th>{adminDict.inventory.format}</th>
                    <th>{adminDict.common.price}</th>
                    <th>{adminDict.common.quantity}</th>
                    <th>{adminDict.orders.total}</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        {item.bookId ? (
                          <Link href={`/admin/books/${item.bookId}`} className="hover:text-gold-bright">
                            {item.titleSnapshot}
                          </Link>
                        ) : (
                          item.titleSnapshot
                        )}
                        <p className="tabular text-[0.64rem] text-smoke">{item.skuSnapshot ?? ''}</p>
                      </td>
                      <td className="text-[0.75rem]">{item.formatSnapshot}</td>
                      <td className="tabular">{money(item.unitPrice)}</td>
                      <td className="tabular">{item.quantity}</td>
                      <td className="tabular text-gold-bright">{money(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="space-y-1.5 border-t border-border-subtle px-4 py-3 text-[0.8rem]">
              <div className="flex justify-between">
                <dt className="text-smoke">{adminDict.orders.subtotal}</dt>
                <dd className="tabular">{money(order.subtotal)}</dd>
              </div>
              {Number(order.discountTotal) > 0 ? (
                <div className="flex justify-between text-emerald-300">
                  <dt>
                    {adminDict.orders.discount} {order.discountCode ? `(${order.discountCode})` : ''}
                  </dt>
                  <dd className="tabular">−{money(order.discountTotal)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-smoke">{adminDict.orders.deliveryFee}</dt>
                <dd className="tabular">{money(order.deliveryFee)}</dd>
              </div>
              <div className="flex justify-between border-t border-border-subtle pt-2 text-base">
                <dt className="text-ivory">{adminDict.orders.total}</dt>
                <dd className="tabular font-display text-gold-bright">{money(order.total)}</dd>
              </div>
            </dl>
          </section>

          {/* Status history */}
          <section className="admin-panel">
            <div className="admin-panel-header">
              <h2 className="text-sm text-ivory">{adminDict.orders.history}</h2>
            </div>
            {order.statusHistory.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-smoke">{adminDict.common.noData}</p>
            ) : (
              <ol className="space-y-2 px-4 py-3 text-[0.78rem]">
                {order.statusHistory.map((entry) => (
                  <li key={entry.id} className="flex items-center justify-between gap-3">
                    <span className="text-ivory">
                      {STATUS_LABEL[entry.toStatus] ?? entry.toStatus}
                      {entry.note ? <span className="text-smoke"> — {entry.note}</span> : null}
                    </span>
                    <span className="text-[0.68rem] text-smoke">{formatDateTime(entry.createdAt, 'ar')}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* Notes */}
          <section className="admin-panel">
            <div className="admin-panel-header">
              <h2 className="text-sm text-ivory">{adminDict.orders.internalNotes}</h2>
            </div>
            <div className="p-4">
              <ActionForm action={saveNotesAction} submitLabel={adminDict.common.save} variant="outline">
                <input type="hidden" name="orderId" value={order.id} />
                <textarea
                  name="notes"
                  defaultValue={order.notes ?? ''}
                  rows={3}
                  className="admin-textarea"
                  placeholder={adminDict.common.notes}
                />
              </ActionForm>
            </div>
          </section>
        </div>

        <div className="space-y-4">
          {/* Status workflow */}
          <section className="admin-panel">
            <div className="admin-panel-header">
              <h2 className="text-sm text-ivory">{adminDict.orders.changeStatus}</h2>
            </div>
            <div className="p-4">
              {nextStatuses.length === 0 ? (
                <p className="text-[0.78rem] text-smoke">لا توجد خطوة تالية لهذه الحالة.</p>
              ) : (
                <ActionForm action={changeStatusAction} submitLabel={adminDict.common.confirm} size="md" className="w-full">
                  <input type="hidden" name="orderId" value={order.id} />
                  <label className="admin-label">{adminDict.orders.nextStatuses}</label>
                  <select name="status" className="admin-select" defaultValue={nextStatuses[0]}>
                    {nextStatuses.map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABEL[status] ?? status}
                      </option>
                    ))}
                  </select>
                  <input name="note" className="admin-input" placeholder={`${adminDict.common.notes} (${adminDict.common.optional})`} />
                </ActionForm>
              )}
              <p className="mt-3 text-[0.68rem] leading-5 text-smoke">{adminDict.orders.stockWarning}</p>
            </div>
          </section>

          {/* Customer & delivery */}
          <section className="admin-panel">
            <div className="admin-panel-header">
              <h2 className="text-sm text-ivory">{adminDict.orders.deliveries}</h2>
            </div>
            <dl className="space-y-1.5 px-4 py-3 text-[0.8rem]">
              <div className="flex justify-between gap-3">
                <dt className="text-smoke">{adminDict.orders.customer}</dt>
                <dd>{order.customerName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-smoke">{adminDict.orders.customerPhone}</dt>
                <dd className="tabular" dir="ltr">{order.customerPhone}</dd>
              </div>
              {order.customerEmail ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-smoke">{adminDict.orders.customerEmail}</dt>
                  <dd dir="ltr" className="truncate">{order.customerEmail}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-3">
                <dt className="text-smoke">{adminDict.customers.wilaya}</dt>
                <dd>{getWilayaName(order.wilaya, 'ar')}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-smoke">{adminDict.customers.commune}</dt>
                <dd>{order.delivery?.commune}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-smoke">{adminDict.customers.address}</dt>
                <dd className="text-end">{order.delivery?.address}</dd>
              </div>
              {order.delivery?.method ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-smoke">{adminDict.orders.method}</dt>
                  <dd>{order.delivery.method === 'DESK' ? 'مكتب' : 'منزل'}</dd>
                </div>
              ) : null}
              {order.customerId ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-smoke">{adminDict.nav.customers}</dt>
                  <dd>
                    <Link href={`/admin/customers/${order.customerId}`} className="text-gold hover:underline">
                      {adminDict.common.view}
                    </Link>
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="border-t border-border-subtle p-4">
              <ActionForm action={updateDeliveryAction} submitLabel={adminDict.orders.updateDelivery} variant="outline">
                <input type="hidden" name="orderId" value={order.id} />
                <div className="space-y-2">
                  <input
                    name="provider"
                    defaultValue={order.delivery?.provider ?? order.deliveryProvider ?? ''}
                    className="admin-input"
                    placeholder={adminDict.orders.provider}
                  />
                  <input
                    name="trackingNumber"
                    defaultValue={order.delivery?.trackingNumber ?? order.trackingNumber ?? ''}
                    className="admin-input"
                    placeholder={adminDict.orders.tracking}
                    dir="ltr"
                  />
                  <input
                    name="estimatedDelivery"
                    defaultValue={order.delivery?.estimatedDelivery ?? order.estimatedDelivery ?? ''}
                    className="admin-input"
                    placeholder="المدة التقديرية (مثال: 2–4 أيام)"
                  />
                  <select name="status" className="admin-select" defaultValue={order.delivery?.status ?? 'PENDING'}>
                    <option value="PENDING">قيد التحضير</option>
                    <option value="READY">جاهز للتسليم</option>
                    <option value="SHIPPED">تم الشحن</option>
                    <option value="DELIVERED">تم التسليم</option>
                    <option value="RETURNED">مرتجع</option>
                  </select>
                </div>
              </ActionForm>
            </div>
          </section>

          {/* Payments */}
          <section className="admin-panel">
            <div className="admin-panel-header">
              <h2 className="text-sm text-ivory">{adminDict.orders.payments}</h2>
              <span className="tabular text-[0.72rem] text-smoke">
                {adminDict.orders.paid}: {money(paid)} / {money(order.total)}
              </span>
            </div>
            {order.payments.length > 0 ? (
              <ul className="divide-y divide-border-subtle/60">
                {order.payments.map((payment) => (
                  <li key={payment.id} className="flex items-center justify-between px-4 py-2 text-[0.78rem]">
                    <div>
                      <p className="tabular text-ivory">{money(payment.amount)}</p>
                      <p className="text-[0.66rem] text-smoke">
                        {METHOD_LABEL[payment.method] ?? payment.method}
                        {payment.reference ? ` · ${payment.reference}` : ''}
                      </p>
                    </div>
                    <PaymentStatusBadge status={payment.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-4 text-center text-[0.78rem] text-smoke">{adminDict.orders.pending}</p>
            )}

            {remaining > 0 && order.status !== 'CANCELLED' ? (
              <div className="border-t border-border-subtle p-4">
                <ActionForm action={recordPaymentAction} submitLabel={adminDict.orders.recordPayment} variant="success">
                  <input type="hidden" name="orderId" value={order.id} />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      name="amount"
                      type="number"
                      step="0.01"
                      min="0.01"
                      defaultValue={remaining.toFixed(2)}
                      className="admin-input tabular"
                      placeholder={adminDict.orders.amount}
                    />
                    <select name="method" className="admin-select" defaultValue={order.paymentMethod}>
                      <option value="CASH_ON_DELIVERY">الدفع عند الاستلام</option>
                      <option value="BANK_TRANSFER">تحويل بنكي</option>
                      <option value="POSTAL_TRANSFER">تحويل بريدي</option>
                    </select>
                  </div>
                  <input name="reference" className="admin-input" placeholder={adminDict.orders.reference} dir="ltr" />
                </ActionForm>
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </>
  );
}
