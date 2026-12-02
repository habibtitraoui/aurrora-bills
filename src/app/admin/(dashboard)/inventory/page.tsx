import Link from 'next/link';
import Image from 'next/image';
import { Search } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { ActionForm } from '@/components/admin/action-form';
import { StockBadge } from '@/components/admin/status-badge';
import { adminDict } from '@/i18n/admin';
import { listInventory, listMovements } from '@/lib/services/inventory';
import { formatDateTime } from '@/lib/format';
import { adjustStockAction } from '@/app/admin/actions/catalog';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { value: 'all', label: adminDict.inventory.filterAll },
  { value: 'low', label: adminDict.inventory.filterLow },
  { value: 'out', label: adminDict.inventory.filterOut },
  { value: 'digital', label: adminDict.inventory.filterDigital },
] as const;

const MOVEMENT_LABEL: Record<string, string> = {
  INITIAL: 'رصيد افتتاحي',
  RESTOCK: adminDict.inventory.restock,
  RESERVE: 'حجز لطلب',
  RELEASE: 'تحرير حجز',
  DEDUCT: 'خصم (شحن)',
  DAMAGE: adminDict.inventory.damage,
  RETURN: adminDict.inventory.returned,
  ADJUSTMENT: adminDict.inventory.adjustment,
};

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = await searchParams;
  const filter = (FILTERS.some((item) => item.value === query.filter) ? query.filter : 'all') as
    | 'all'
    | 'low'
    | 'out'
    | 'digital';
  const q = query.q ?? '';
  const page = Math.max(1, Number(query.page) || 1);

  const [inventory, movements] = await Promise.all([
    listInventory({ q, filter, page, pageSize: 25 }),
    listMovements({ pageSize: 12 }),
  ]);

  const buildHref = (value: string) =>
    `/admin/inventory?filter=${value}${q ? `&q=${encodeURIComponent(q)}` : ''}`;

  return (
    <>
      <AdminPageHeader title={adminDict.inventory.title} subtitle={adminDict.inventory.subtitle} />

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section className="admin-panel">
          <div className="admin-panel-header">
            <form action="/admin/inventory" className="flex flex-1 items-center gap-2">
              {filter !== 'all' ? <input type="hidden" name="filter" value={filter} /> : null}
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-smoke" aria-hidden />
                <input type="search" name="q" defaultValue={q} className="admin-input ps-8" placeholder={adminDict.common.search} />
              </div>
              <button type="submit" className="h-9 rounded-xs border border-border-subtle px-3 text-[0.75rem] text-ivory hover:border-gold/40">
                {adminDict.common.search}
              </button>
            </form>
          </div>

          <div className="flex flex-wrap gap-1.5 border-b border-border-subtle px-3 py-2">
            {FILTERS.map((item) => (
              <Link
                key={item.value}
                href={buildHref(item.value)}
                className={cn(
                  'rounded-full border px-3 py-1 text-[0.72rem] transition-colors',
                  filter === item.value
                    ? 'border-gold/60 bg-gold/12 text-gold-bright'
                    : 'border-transparent text-ash hover:text-ivory',
                )}
              >
                {item.label}
                <span className="tabular ms-1 text-[0.62rem] text-smoke">
                  {inventory.counts[item.value]}
                </span>
              </Link>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{adminDict.inventory.book}</th>
                  <th>{adminDict.inventory.format}</th>
                  <th>{adminDict.inventory.onHand}</th>
                  <th>{adminDict.inventory.reserved}</th>
                  <th>{adminDict.inventory.available}</th>
                  <th>{adminDict.inventory.status}</th>
                  <th>{adminDict.inventory.adjust}</th>
                </tr>
              </thead>
              <tbody>
                {inventory.items.map((row) => (
                  <tr key={row.formatId}>
                    <td>
                      <Link href={`/admin/books/${row.bookId}`} className="text-ivory hover:text-gold-bright">
                        {row.bookTitle}
                      </Link>
                      <p className="tabular text-[0.62rem] text-smoke">{row.sku ?? row.bookCode}</p>
                    </td>
                    <td className="text-[0.72rem] text-muted">{row.formatLabel ?? row.formatType}</td>
                    <td className="tabular">{row.stock ?? '∞'}</td>
                    <td className="tabular text-smoke">{row.reserved}</td>
                    <td className="tabular">{row.available ?? '∞'}</td>
                    <td><StockBadge state={row.status} /></td>
                    <td>
                      {row.isDigital ? (
                        <span className="text-[0.66rem] text-smoke">—</span>
                      ) : (
                        <details className="group">
                          <summary className="cursor-pointer list-none text-[0.72rem] text-gold hover:underline">
                            {adminDict.inventory.adjust}
                          </summary>
                          <div className="mt-2 w-52">
                            <ActionForm action={adjustStockAction} submitLabel={adminDict.common.save}>
                              <input type="hidden" name="formatId" value={row.formatId} />
                              <select name="type" className="admin-select h-8 text-[0.72rem]" defaultValue="RESTOCK">
                                <option value="RESTOCK">{adminDict.inventory.restock}</option>
                                <option value="DAMAGE">{adminDict.inventory.damage}</option>
                                <option value="RETURN">{adminDict.inventory.returned}</option>
                                <option value="ADJUSTMENT">{adminDict.inventory.adjustment}</option>
                              </select>
                              <input
                                name="quantity"
                                type="number"
                                min={0}
                                defaultValue={row.stock ?? 0}
                                className="admin-input h-8 text-[0.72rem] tabular"
                              />
                              <input name="reason" className="admin-input h-8 text-[0.72rem]" placeholder={adminDict.common.reason} />
                            </ActionForm>
                          </div>
                        </details>
                      )}
                    </td>
                  </tr>
                ))}
                {inventory.items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-smoke">
                      {adminDict.common.noResults}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          {inventory.totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-border-subtle px-4 py-2.5 text-[0.72rem] text-smoke">
              <span>
                {adminDict.common.page} {inventory.page} {adminDict.common.of} {inventory.totalPages}
              </span>
              <div className="flex gap-3">
                {inventory.page > 1 ? (
                  <Link href={`${buildHref(filter)}&page=${inventory.page - 1}`} className="text-gold hover:underline">
                    {adminDict.common.previous}
                  </Link>
                ) : null}
                {inventory.page < inventory.totalPages ? (
                  <Link href={`${buildHref(filter)}&page=${inventory.page + 1}`} className="text-gold hover:underline">
                    {adminDict.common.next}
                  </Link>
                ) : null}
              </div>
            </div>
          ) : null}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2 className="text-sm text-ivory">{adminDict.inventory.latestMovements}</h2>
            <span className="text-[0.68rem] text-smoke">
              {adminDict.inventory.low}: {inventory.threshold}
            </span>
          </div>
          {movements.items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-smoke">{adminDict.common.noData}</p>
          ) : (
            <ul className="divide-y divide-border-subtle/60">
              {movements.items.map((row) => (
                <li key={row.movement.id} className="px-3 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[0.76rem] text-ivory">{row.book.title}</p>
                      <p className="text-[0.64rem] text-smoke">
                        {MOVEMENT_LABEL[row.movement.type] ?? row.movement.type}
                        {row.orderNumber ? ` · ${row.orderNumber}` : ''}
                      </p>
                      {row.movement.reason ? (
                        <p className="truncate text-[0.62rem] text-smoke">{row.movement.reason}</p>
                      ) : null}
                    </div>
                    <div className="text-end">
                      <p
                        className={cn(
                          'tabular text-[0.8rem]',
                          row.movement.quantity > 0 ? 'text-emerald-300' : 'text-[#ffb3ad]',
                        )}
                      >
                        {row.movement.quantity > 0 ? '+' : ''}
                        {row.movement.quantity}
                      </p>
                      <p className="text-[0.6rem] text-smoke">{formatDateTime(row.movement.createdAt, 'ar')}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <p className="mt-4 rounded-sm border border-border-subtle bg-charcoal/40 px-3 py-2 text-[0.7rem] leading-5 text-smoke">
        الحجز يُنشأ تلقائيًا عند إنشاء الطلب، ويُحرَّر عند الإلغاء، ويُخصم من المخزون عند الشحن. عودة الطلب تُعيد الكميات.
        الصورة المصغّرة: <Image src="/images/cover-demo.jpg" alt="" width={24} height={36} className="inline-block rounded-xs align-middle" />
      </p>
    </>
  );
}
