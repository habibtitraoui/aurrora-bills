import Link from 'next/link';
import { Search } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/admin/status-badge';
import { adminDict } from '@/i18n/admin';
import { listOrders } from '@/lib/services/orders';
import { getGeneral } from '@/lib/settings';
import { formatDateTime, formatMoney } from '@/lib/format';
import { getWilayaName } from '@/lib/algeria';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const STATUS_FILTERS = [
  { value: 'ALL', label: adminDict.common.all },
  { value: 'PENDING', label: adminDict.orders.statusPending },
  { value: 'CONFIRMED', label: adminDict.orders.statusConfirmed },
  { value: 'PREPARING', label: adminDict.orders.statusPreparing },
  { value: 'SHIPPED', label: adminDict.orders.statusShipped },
  { value: 'DELIVERED', label: adminDict.orders.statusDelivered },
  { value: 'CANCELLED', label: adminDict.orders.statusCancelled },
  { value: 'RETURNED', label: adminDict.orders.statusReturned },
];

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = await searchParams;
  const status = query.status ?? 'ALL';
  const q = query.q ?? '';
  const page = Math.max(1, Number(query.page) || 1);

  const [result, general] = await Promise.all([
    listOrders({ status, q, page, pageSize: 20 }),
    getGeneral(),
  ]);

  const buildHref = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (status !== 'ALL') params.set('status', status);
    if (page > 1) params.set('page', String(page));
    for (const [key, value] of Object.entries(updates)) {
      if (value === null) params.delete(key);
      else params.set(key, value);
    }
    const qs = params.toString();
    return qs ? `/admin/orders?${qs}` : '/admin/orders';
  };

  return (
    <>
      <AdminPageHeader title={adminDict.orders.title} subtitle={adminDict.orders.subtitle} />

      <div className="admin-panel">
        <div className="admin-panel-header gap-3">
          <form action="/admin/orders" className="flex flex-1 items-center gap-2">
            {status !== 'ALL' ? <input type="hidden" name="status" value={status} /> : null}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-smoke" aria-hidden />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder={adminDict.orders.searchPlaceholder}
                aria-label={adminDict.common.search}
                className="admin-input ps-8"
              />
            </div>
            <button type="submit" className="h-9 rounded-xs border border-border-subtle px-3 text-[0.75rem] text-ivory hover:border-gold/40">
              {adminDict.common.search}
            </button>
          </form>
          <p className="text-[0.72rem] text-smoke">
            {adminDict.common.results}: <span className="tabular text-ivory">{result.total}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-border-subtle px-3 py-2">
          {STATUS_FILTERS.map((filter) => (
            <Link
              key={filter.value}
              href={buildHref({ status: filter.value === 'ALL' ? null : filter.value, page: null })}
              className={cn(
                'rounded-full border px-3 py-1 text-[0.72rem] transition-colors',
                status === filter.value
                  ? 'border-gold/60 bg-gold/12 text-gold-bright'
                  : 'border-transparent text-ash hover:text-ivory',
              )}
            >
              {filter.label}
            </Link>
          ))}
        </div>

        {result.items.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-smoke">{adminDict.orders.noOrders}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{adminDict.orders.number}</th>
                  <th>{adminDict.orders.customer}</th>
                  <th>{adminDict.orders.delivery}</th>
                  <th>{adminDict.orders.status}</th>
                  <th>{adminDict.orders.paymentStatus}</th>
                  <th>{adminDict.orders.total}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {result.items.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link href={`/admin/orders/${order.id}`} className="tabular font-medium text-gold hover:underline">
                        {order.orderNumber}
                      </Link>
                      <p className="text-[0.66rem] text-smoke">{formatDateTime(order.createdAt, 'ar')}</p>
                    </td>
                    <td>
                      <p className="max-w-40 truncate">{order.customerName}</p>
                      <p className="tabular text-[0.66rem] text-smoke" dir="ltr">{order.customerPhone}</p>
                    </td>
                    <td className="text-[0.75rem]">
                      {getWilayaName(order.wilaya, 'ar')}
                      <p className="text-[0.66rem] text-smoke">{order.items.length} كتاب</p>
                    </td>
                    <td><OrderStatusBadge status={order.status} /></td>
                    <td><PaymentStatusBadge status={order.paymentStatus} /></td>
                    <td className="tabular whitespace-nowrap text-gold-bright">
                      {formatMoney(order.total, 'ar', general.currency)}
                    </td>
                    <td>
                      <Link href={`/admin/orders/${order.id}`} className="text-[0.72rem] text-gold hover:underline">
                        {adminDict.common.view}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {result.totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-border-subtle px-4 py-2.5 text-[0.72rem] text-smoke">
            <span>
              {adminDict.common.page} {result.page} {adminDict.common.of} {result.totalPages}
            </span>
            <div className="flex gap-2">
              {result.page > 1 ? (
                <Link href={buildHref({ page: String(result.page - 1) })} className="text-gold hover:underline">
                  {adminDict.common.previous}
                </Link>
              ) : null}
              {result.page < result.totalPages ? (
                <Link href={buildHref({ page: String(result.page + 1) })} className="text-gold hover:underline">
                  {adminDict.common.next}
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
