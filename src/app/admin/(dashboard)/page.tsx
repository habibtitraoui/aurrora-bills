import Link from 'next/link';
import {
  ArrowUpRight,
  BookOpen,
  Boxes,
  CircleDollarSign,
  Clock3,
  PackagePlus,
  ShoppingBag,
  Star,
  TriangleAlert,
  Users,
  Wallet,
} from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { KpiCard } from '@/components/admin/kpi-card';
import { OrderStatusBadge } from '@/components/admin/status-badge';
import { Button } from '@/components/ui/button';
import { adminDict } from '@/i18n/admin';
import { getAnalytics, resolveDateRange } from '@/lib/services/analytics';
import { getLowStockFormats } from '@/lib/services/analytics';
import { listReviewsForAdmin } from '@/lib/services/reviews';
import { getGeneral } from '@/lib/settings';
import { db, books } from '@/db';
import { and, eq } from 'drizzle-orm';
import { formatDateTime, formatMoney } from '@/lib/format';
import { getDictionary } from '@/i18n';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const dict = getDictionary('ar');
  const [analytics, lowStock, pendingReviews, general, unverified] = await Promise.all([
    getAnalytics(resolveDateRange('last30')),
    getLowStockFormats(5),
    listReviewsForAdmin({ status: 'PENDING', pageSize: 5 }),
    getGeneral(),
    db
      .select({ id: books.id, title: books.title, slug: books.slug })
      .from(books)
      .where(and(eq(books.isVerified, false), eq(books.publicationStatus, 'DRAFT')))
      .limit(5),
  ]);

  const { kpis } = analytics;
  const money = (value: number) => formatMoney(value, 'ar', general.currency);

  const quickActions = [
    { href: '/admin/books/new', label: adminDict.dashboard.addBook, icon: BookOpen },
    { href: '/admin/series/new', label: adminDict.dashboard.addSeries, icon: PackagePlus },
    { href: '/admin/inventory', label: adminDict.dashboard.updateInventory, icon: Boxes },
    { href: '/admin/orders?status=PENDING', label: adminDict.dashboard.pendingOrders, icon: ShoppingBag },
    { href: '/admin/news/new', label: adminDict.dashboard.publishAnnouncement, icon: ArrowUpRight },
    { href: '/admin/reviews', label: adminDict.dashboard.manageReviews, icon: Star },
  ];

  return (
    <>
      <AdminPageHeader
        title={adminDict.dashboard.title}
        subtitle={adminDict.dashboard.subtitle}
        actions={
          <Button asChild size="sm">
            <Link href="/admin/books/new">
              <BookOpen aria-hidden />
              {adminDict.dashboard.addBook}
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <KpiCard
          label={adminDict.kpi.totalSales}
          value={money(kpis.revenue)}
          hint={adminDict.kpi.revenueHint}
          icon={CircleDollarSign}
          tone="gold"
          href="/admin/analytics"
        />
        <KpiCard
          label={adminDict.kpi.pendingRevenue}
          value={money(kpis.pendingRevenue)}
          icon={Clock3}
          href="/admin/orders?status=PENDING"
        />
        <KpiCard
          label={adminDict.kpi.totalOrders}
          value={String(kpis.totalOrders)}
          icon={ShoppingBag}
          href="/admin/orders"
        />
        <KpiCard
          label={adminDict.kpi.pendingOrders}
          value={String(kpis.pendingOrders)}
          icon={Clock3}
          tone={kpis.pendingOrders > 0 ? 'fire' : 'default'}
          href="/admin/orders?status=PENDING"
        />
        <KpiCard
          label={adminDict.kpi.deliveredOrders}
          value={String(kpis.deliveredOrders)}
          icon={ShoppingBag}
          tone="success"
          href="/admin/orders?status=DELIVERED"
        />
        <KpiCard
          label={adminDict.kpi.cancelledOrders}
          value={String(kpis.cancelledOrders)}
          hint={`${adminDict.kpi.cancelledValue}: ${money(kpis.cancelledValue)}`}
          icon={TriangleAlert}
          tone={kpis.cancelledOrders > 0 ? 'muted' : 'default'}
          href="/admin/orders?status=CANCELLED"
        />
        <KpiCard
          label={adminDict.kpi.collected}
          value={money(kpis.collected)}
          icon={Wallet}
          tone="success"
        />
        <KpiCard
          label={adminDict.kpi.outstanding}
          value={money(kpis.outstanding)}
          icon={Wallet}
          tone={kpis.outstanding > 0 ? 'fire' : 'default'}
        />
        <KpiCard
          label={adminDict.kpi.availableStock}
          value={String(kpis.availableStock)}
          hint={`${kpis.physicalFormats} صيغة ورقية`}
          icon={Boxes}
          href="/admin/inventory"
        />
        <KpiCard
          label={adminDict.kpi.lowStock}
          value={String(kpis.lowStockCount)}
          hint={`${adminDict.kpi.outOfStock}: ${kpis.outOfStockCount}`}
          icon={TriangleAlert}
          tone={kpis.lowStockCount > 0 ? 'fire' : 'success'}
          href="/admin/inventory?filter=low"
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard label={adminDict.kpi.books} value={String(kpis.booksCount)} hint={`${adminDict.kpi.publishedBooks}: ${kpis.publishedBooksCount}`} icon={BookOpen} href="/admin/books" />
        <KpiCard label={adminDict.kpi.customers} value={String(kpis.customersCount)} icon={Users} href="/admin/customers" />
        <KpiCard label={adminDict.kpi.unitsSold} value={String(kpis.unitsSold)} icon={ShoppingBag} href="/admin/analytics" />
        <KpiCard label={adminDict.kpi.confirmedOrders} value={String(kpis.confirmedOrders)} icon={Clock3} href="/admin/orders?status=CONFIRMED" />
      </div>

      <section className="mt-6">
        <h2 className="mb-3 text-[0.72rem] uppercase tracking-[0.18em] text-gold">
          {adminDict.dashboard.quickActions}
        </h2>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
          {quickActions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="flex items-center gap-2 rounded-sm border border-border-subtle bg-charcoal/60 px-3 py-2.5 text-[0.78rem] text-ivory/85 transition-colors hover:border-gold/40 hover:text-gold-bright"
            >
              <action.icon className="size-4 text-gold/70" aria-hidden />
              {action.label}
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2 className="text-sm text-ivory">{adminDict.dashboard.recentOrders}</h2>
            <Link href="/admin/orders" className="text-[0.72rem] text-gold hover:text-gold-bright">
              {adminDict.dashboard.viewAll}
            </Link>
          </div>
          {analytics.recentOrders.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-smoke">{adminDict.dashboard.noOrders}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{adminDict.orders.number}</th>
                    <th>{adminDict.orders.customer}</th>
                    <th>{adminDict.orders.status}</th>
                    <th>{adminDict.orders.total}</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <Link href={`/admin/orders/${order.id}`} className="tabular text-gold hover:underline">
                          {order.orderNumber}
                        </Link>
                        <p className="text-[0.66rem] text-smoke">{formatDateTime(order.createdAt, 'ar')}</p>
                      </td>
                      <td>
                        <p className="truncate">{order.customerName}</p>
                        <p className="tabular text-[0.66rem] text-smoke" dir="ltr">{order.customerPhone}</p>
                      </td>
                      <td><OrderStatusBadge status={order.status} /></td>
                      <td className="tabular whitespace-nowrap">{money(Number(order.total))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2 className="text-sm text-ivory">{adminDict.dashboard.lowStock}</h2>
            <Link href="/admin/inventory" className="text-[0.72rem] text-gold hover:text-gold-bright">
              {adminDict.dashboard.viewAll}
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-smoke">{adminDict.dashboard.allStockHealthy}</p>
          ) : (
            <ul className="divide-y divide-border-subtle/60">
              {lowStock.map((row) => (
                <li key={row.formatId} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[0.8rem] text-ivory">{row.bookTitle}</p>
                    <p className="text-[0.66rem] text-smoke">{dict.formats[row.formatLabel as 'PAPERBACK'] ?? row.formatLabel}</p>
                  </div>
                  <span
                    className={`tabular rounded-full px-2 py-0.5 text-[0.68rem] ${
                      row.available === 0
                        ? 'bg-crimson/20 text-[#ffb3ad]'
                        : 'bg-amber-900/30 text-amber-200'
                    }`}
                  >
                    {row.available}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2 className="text-sm text-ivory">{adminDict.dashboard.latestReviews}</h2>
            <Link href="/admin/reviews" className="text-[0.72rem] text-gold hover:text-gold-bright">
              {adminDict.dashboard.viewAll}
            </Link>
          </div>
          {pendingReviews.items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-smoke">{adminDict.dashboard.noReviews}</p>
          ) : (
            <ul className="divide-y divide-border-subtle/60">
              {pendingReviews.items.map((review) => (
                <li key={review.id} className="px-4 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[0.8rem] text-ivory">{review.customerName}</p>
                    <span className="tabular text-[0.7rem] text-gold">{review.rating} / 5</span>
                  </div>
                  <p className="line-clamp-1 text-[0.7rem] text-smoke">{review.text}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2 className="text-sm text-ivory">{adminDict.dashboard.unverifiedBooks}</h2>
            <Link href="/admin/books" className="text-[0.72rem] text-gold hover:text-gold-bright">
              {adminDict.dashboard.viewAll}
            </Link>
          </div>
          <p className="px-4 pt-3 text-[0.7rem] leading-5 text-smoke">{adminDict.dashboard.unverifiedBooksHint}</p>
          {unverified.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-smoke">✓</p>
          ) : (
            <ul className="divide-y divide-border-subtle/60">
              {unverified.map((book) => (
                <li key={book.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <p className="truncate text-[0.8rem] text-ivory">{book.title}</p>
                  <Link href={`/admin/books/${book.id}`} className="text-[0.7rem] text-gold hover:underline">
                    {adminDict.common.edit}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
