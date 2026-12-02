import Link from 'next/link';
import { Search } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { adminDict } from '@/i18n/admin';
import { listCustomers } from '@/lib/services/customers';
import { formatDateTime, formatMoney } from '@/lib/format';
import { getGeneral } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = await searchParams;
  const q = query.q ?? '';
  const page = Math.max(1, Number(query.page) || 1);
  const [result, general] = await Promise.all([
    listCustomers({ q, page, pageSize: 25 }),
    getGeneral(),
  ]);

  return (
    <>
      <AdminPageHeader title={adminDict.customers.title} subtitle={adminDict.customers.subtitle} />

      <div className="admin-panel">
        <div className="admin-panel-header">
          <form action="/admin/customers" className="flex flex-1 items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-smoke" aria-hidden />
              <input type="search" name="q" defaultValue={q} className="admin-input ps-8" placeholder={adminDict.customers.searchPlaceholder} />
            </div>
            <button type="submit" className="h-9 rounded-xs border border-border-subtle px-3 text-[0.75rem] text-ivory hover:border-gold/40">
              {adminDict.common.search}
            </button>
          </form>
          <p className="text-[0.72rem] text-smoke">
            {adminDict.common.results}: <span className="tabular text-ivory">{result.total}</span>
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th>{adminDict.customers.name}</th>
                <th>{adminDict.customers.phone}</th>
                <th>{adminDict.customers.location}</th>
                <th>{adminDict.customers.orders}</th>
                <th>{adminDict.customers.totalSpent}</th>
                <th>{adminDict.customers.lastOrder}</th>
                <th>{adminDict.customers.joined}</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((customer) => (
                <tr key={customer.id}>
                  <td>
                    <Link href={`/admin/customers/${customer.id}`} className="text-ivory hover:text-gold-bright">
                      {customer.name}
                    </Link>
                    {customer.email ? (
                      <p className="text-[0.64rem] text-smoke" dir="ltr">{customer.email}</p>
                    ) : null}
                  </td>
                  <td className="tabular text-[0.75rem]" dir="ltr">
                    <a href={`tel:${customer.phone}`} className="hover:text-gold">{customer.phone}</a>
                  </td>
                  <td className="text-[0.74rem] text-muted">
                    {customer.wilaya}
                    {customer.commune ? ` · ${customer.commune}` : ''}
                  </td>
                  <td className="tabular">{customer.stats.orderCount}</td>
                  <td className="tabular text-gold-bright">{formatMoney(customer.stats.totalSpent, 'ar', general.currency)}</td>
                  <td className="text-[0.68rem] text-smoke">
                    {customer.stats.lastOrderAt ? formatDateTime(customer.stats.lastOrderAt, 'ar') : adminDict.common.none}
                  </td>
                  <td className="text-[0.68rem] text-smoke">{formatDateTime(customer.createdAt, 'ar')}</td>
                </tr>
              ))}
              {result.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-smoke">
                    {adminDict.common.noResults}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        {result.totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-border-subtle px-4 py-2.5 text-[0.72rem] text-smoke">
            <span>
              {adminDict.common.page} {result.page} {adminDict.common.of} {result.totalPages}
            </span>
            <div className="flex gap-3">
              {result.page > 1 ? (
                <Link href={`/admin/customers?page=${result.page - 1}${q ? `&q=${encodeURIComponent(q)}` : ''}`} className="text-gold hover:underline">
                  {adminDict.common.previous}
                </Link>
              ) : null}
              {result.page < result.totalPages ? (
                <Link href={`/admin/customers?page=${result.page + 1}${q ? `&q=${encodeURIComponent(q)}` : ''}`} className="text-gold hover:underline">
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
