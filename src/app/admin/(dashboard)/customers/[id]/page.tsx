import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/admin/status-badge';
import { adminDict } from '@/i18n/admin';
import { getCustomerDetail } from '@/lib/services/customers';
import { formatDateTime, formatMoney } from '@/lib/format';
import { getGeneral } from '@/lib/settings';
import { getWilayaName } from '@/lib/algeria';

export const dynamic = 'force-dynamic';

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [customer, general] = await Promise.all([getCustomerDetail(id), getGeneral()]);
  if (!customer) notFound();

  return (
    <>
      <Link href="/admin/customers" className="mb-4 inline-flex items-center gap-1.5 text-[0.75rem] text-smoke hover:text-gold">
        <ArrowRight className="size-3.5 rotate-180" aria-hidden />
        {adminDict.nav.customers}
      </Link>

      <AdminPageHeader
        title={customer.name}
        subtitle={`${adminDict.customers.joined}: ${formatDateTime(customer.createdAt, 'ar')}`}
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_1.6fr]">
        <div className="space-y-4">
          <section className="admin-panel p-4">
            <h2 className="mb-3 text-sm text-ivory">{adminDict.customers.contact}</h2>
            <ul className="space-y-2 text-[0.78rem] text-ivory/85">
              <li className="flex items-center gap-2">
                <Phone className="size-3.5 text-gold" aria-hidden />
                <a href={`tel:${customer.phone}`} dir="ltr" className="hover:text-gold-bright">{customer.phone}</a>
              </li>
              {customer.email ? (
                <li className="flex items-center gap-2">
                  <Mail className="size-3.5 text-gold" aria-hidden />
                  <a href={`mailto:${customer.email}`} dir="ltr" className="hover:text-gold-bright">{customer.email}</a>
                </li>
              ) : null}
              <li className="flex items-center gap-2">
                <MapPin className="size-3.5 text-gold" aria-hidden />
                {customer.wilaya ? getWilayaName(customer.wilaya, 'ar') : ''} · {customer.commune}
              </li>
            </ul>
            {customer.addresses.length > 0 ? (
              <ul className="mt-3 space-y-1 border-t border-border-subtle pt-3 text-[0.72rem] text-smoke">
                {customer.addresses.map((address) => (
                  <li key={address.id}>
                    {address.label ? `${address.label} · ` : ''}
                    {getWilayaName(address.wilaya, 'ar')} · {address.address}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          <section className="admin-panel p-4">
            <h2 className="mb-3 text-sm text-ivory">{adminDict.customers.summary}</h2>
            <dl className="grid grid-cols-2 gap-3 text-[0.75rem]">
              <div>
                <dt className="text-smoke">{adminDict.customers.orders}</dt>
                <dd className="tabular mt-1 text-lg text-ivory">{customer.stats.orderCount}</dd>
              </div>
              <div>
                <dt className="text-smoke">{adminDict.customers.totalSpent}</dt>
                <dd className="tabular mt-1 text-lg text-gold-bright">
                  {formatMoney(customer.stats.totalSpent, 'ar', general.currency)}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2 className="text-sm text-ivory">{adminDict.customers.orderHistory}</h2>
            <span className="tabular text-[0.7rem] text-smoke">{customer.orders.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{adminDict.orders.number}</th>
                  <th>{adminDict.common.date}</th>
                  <th>{adminDict.orders.items}</th>
                  <th>{adminDict.orders.total}</th>
                  <th>{adminDict.orders.status}</th>
                  <th>{adminDict.orders.payment}</th>
                </tr>
              </thead>
              <tbody>
                {customer.orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link href={`/admin/orders/${order.id}`} className="tabular text-gold hover:underline">
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="text-[0.7rem] text-smoke">{formatDateTime(order.createdAt, 'ar')}</td>
                    <td className="tabular">{order.items.length}</td>
                    <td className="tabular whitespace-nowrap text-ivory">
                      {formatMoney(Number(order.total), 'ar', general.currency)}
                    </td>
                    <td><OrderStatusBadge status={order.status} /></td>
                    <td><PaymentStatusBadge status={order.paymentStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
