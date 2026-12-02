import Link from 'next/link';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { KpiCard } from '@/components/admin/kpi-card';
import { OrderStatusBadge } from '@/components/admin/status-badge';
import {
  DistributionChart,
  OrdersTrendChart,
  SalesTrendChart,
} from '@/components/admin/analytics-charts';
import { adminDict } from '@/i18n/admin';
import { DATE_PRESETS, getAnalytics, resolveDateRange } from '@/lib/services/analytics';
import { formatDateTime, formatMoney, formatNumber } from '@/lib/format';
import { getGeneral } from '@/lib/settings';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const PRESET_LABEL: Record<string, string> = {
  today: adminDict.analytics.presets.today,
  yesterday: adminDict.analytics.presets.yesterday,
  last7: adminDict.analytics.presets.last7,
  last30: adminDict.analytics.presets.last30,
  this_month: adminDict.analytics.presets.thisMonth,
  last_month: adminDict.analytics.presets.previousMonth,
  this_year: adminDict.analytics.presets.thisYear,
  custom: adminDict.analytics.presets.custom,
  all: adminDict.analytics.presets.all,
};

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = await searchParams;
  const range = resolveDateRange(query.range, query.from, query.to);
  const [analytics, general] = await Promise.all([getAnalytics(range), getGeneral()]);
  const { currency } = general;
  const money = (value: number) => formatMoney(value, 'ar', currency);

  const avgOrder = analytics.kpis.deliveredOrders
    ? analytics.kpis.revenue / analytics.kpis.deliveredOrders
    : 0;

  return (
    <>
      <AdminPageHeader title={adminDict.analytics.title} subtitle={adminDict.analytics.subtitle} />

      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {DATE_PRESETS.filter((preset) => preset !== 'custom').map((preset) => (
          <Link
            key={preset}
            href={`/admin/analytics?range=${preset}`}
            className={cn(
              'rounded-full border px-3 py-1 text-[0.72rem] transition-colors',
              range.preset === preset
                ? 'border-gold/60 bg-gold/12 text-gold-bright'
                : 'border-transparent text-ash hover:text-ivory',
            )}
          >
            {PRESET_LABEL[preset] ?? preset}
          </Link>
        ))}
        <form action="/admin/analytics" className="ms-auto flex items-center gap-1.5">
          <input type="hidden" name="range" value="custom" />
          <input
            type="date"
            name="from"
            defaultValue={range.from ? range.from.toISOString().slice(0, 10) : ''}
            className="admin-input h-8 w-36 text-[0.72rem]"
            aria-label="من"
          />
          <input
            type="date"
            name="to"
            defaultValue={range.to ? range.to.toISOString().slice(0, 10) : ''}
            className="admin-input h-8 w-36 text-[0.72rem]"
            aria-label="إلى"
          />
          <button type="submit" className="h-8 rounded-xs border border-border-subtle px-2.5 text-[0.72rem] text-ivory hover:border-gold/40">
            {adminDict.common.apply}
          </button>
        </form>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={adminDict.analytics.revenue} value={money(analytics.kpis.revenue)} hint={adminDict.analytics.ordersIncluded} tone="gold" />
        <KpiCard label={adminDict.analytics.orders} value={formatNumber(analytics.kpis.totalOrders, 'ar')} hint={`${adminDict.orders.statusDelivered}: ${analytics.kpis.deliveredOrders}`} />
        <KpiCard label={adminDict.analytics.units} value={formatNumber(analytics.kpis.unitsSold, 'ar')} />
        <KpiCard label={adminDict.dashboard.avgOrder} value={money(avgOrder)} hint={adminDict.dashboard.paid} tone="success" />
        <KpiCard label={adminDict.dashboard.collected} value={money(analytics.kpis.collected)} tone="success" />
        <KpiCard label={adminDict.dashboard.outstanding} value={money(analytics.kpis.outstanding)} tone="warning" />
        <KpiCard label={adminDict.orders.statusCancelled} value={formatNumber(analytics.kpis.cancelledOrders, 'ar')} hint={money(analytics.kpis.cancelledValue)} tone="crimson" />
        <KpiCard label={adminDict.dashboard.lowStock} value={formatNumber(analytics.kpis.lowStockCount, 'ar')} hint={`${adminDict.dashboard.outOfStock}: ${analytics.kpis.outOfStockCount}`} tone="warning" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section className="admin-panel p-4">
          <h2 className="mb-2 text-sm text-ivory">{adminDict.analytics.revenueTrend}</h2>
          <SalesTrendChart data={analytics.daily} currency={currency} />
        </section>
        <section className="admin-panel p-4">
          <h2 className="mb-2 text-sm text-ivory">{adminDict.analytics.ordersOverTime}</h2>
          <OrdersTrendChart data={analytics.daily} />
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2 className="text-sm text-ivory">{adminDict.analytics.bestSellers}</h2>
          </div>
          {analytics.bestSellers.length === 0 ? (
            <p className="px-4 py-8 text-center text-[0.78rem] text-smoke">{adminDict.analytics.noData}</p>
          ) : (
            <ol className="divide-y divide-border-subtle/60">
              {analytics.bestSellers.map((row, index) => (
                <li key={`${row.title}-${index}`} className="flex items-center gap-2 px-3 py-2">
                  <span className="tabular w-4 text-[0.7rem] text-gold">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-[0.76rem] text-ivory">{row.title}</span>
                  <span className="tabular text-[0.7rem] text-smoke">{row.units}</span>
                  <span className="tabular w-20 text-end text-[0.7rem] text-gold-bright">{money(row.revenue)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2 className="text-sm text-ivory">{adminDict.analytics.salesByFormat}</h2>
          </div>
          {analytics.salesByFormat.length === 0 ? (
            <p className="px-4 py-8 text-center text-[0.78rem] text-smoke">{adminDict.analytics.noData}</p>
          ) : (
            <>
              <DistributionChart data={analytics.salesByFormat} />
              <ul className="space-y-1 px-4 pb-3">
                {analytics.salesByFormat.map((row) => (
                  <li key={row.name} className="flex items-center justify-between text-[0.7rem] text-muted">
                    <span className="truncate">{row.name}</span>
                    <span className="tabular text-ivory/80">{row.units}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2 className="text-sm text-ivory">{adminDict.analytics.salesBySeries}</h2>
          </div>
          {analytics.salesBySeries.length === 0 ? (
            <p className="px-4 py-8 text-center text-[0.78rem] text-smoke">{adminDict.analytics.noData}</p>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{adminDict.books.series}</th>
                  <th>{adminDict.analytics.units}</th>
                  <th>{adminDict.analytics.revenue}</th>
                </tr>
              </thead>
              <tbody>
                {analytics.salesBySeries.map((row) => (
                  <tr key={row.name}>
                    <td className="text-[0.75rem]">{row.name}</td>
                    <td className="tabular">{row.units}</td>
                    <td className="tabular text-gold-bright">{money(row.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2 className="text-sm text-ivory">{adminDict.analytics.ordersByWilaya}</h2>
          </div>
          <table className="admin-table">
            <thead>
              <tr>
                <th>{adminDict.customers.wilaya}</th>
                <th>{adminDict.analytics.orders}</th>
                <th>{adminDict.analytics.revenue}</th>
              </tr>
            </thead>
            <tbody>
              {analytics.ordersByWilaya.map((row) => (
                <tr key={row.code}>
                  <td className="text-[0.75rem]">{row.name}</td>
                  <td className="tabular">{row.orders}</td>
                  <td className="tabular text-gold-bright">{money(row.revenue)}</td>
                </tr>
              ))}
              {analytics.ordersByWilaya.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-[0.78rem] text-smoke">
                    {adminDict.analytics.noData}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2 className="text-sm text-ivory">{adminDict.dashboard.recentOrders}</h2>
            <Link href="/admin/orders" className="text-[0.7rem] text-gold hover:underline">
              {adminDict.dashboard.viewAll}
            </Link>
          </div>
          <table className="admin-table">
            <thead>
              <tr>
                <th>{adminDict.orders.number}</th>
                <th>{adminDict.customers.name}</th>
                <th>{adminDict.orders.total}</th>
                <th>{adminDict.orders.status}</th>
                <th>{adminDict.common.date}</th>
              </tr>
            </thead>
            <tbody>
              {analytics.recentOrders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <Link href={`/admin/orders/${order.id}`} className="tabular text-gold hover:underline">
                      {order.orderNumber}
                    </Link>
                  </td>
                  <td className="text-[0.74rem]">{order.customerName}</td>
                  <td className="tabular whitespace-nowrap">{money(Number(order.total))}</td>
                  <td><OrderStatusBadge status={order.status} /></td>
                  <td className="text-[0.66rem] text-smoke">{formatDateTime(order.createdAt, 'ar')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
