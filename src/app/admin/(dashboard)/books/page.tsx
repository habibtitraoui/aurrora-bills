import Link from 'next/link';
import Image from 'next/image';
import { Plus, Search } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { PublicationBadge } from '@/components/admin/status-badge';
import { adminDict } from '@/i18n/admin';
import { listBooksForAdmin } from '@/lib/services/book-admin';
import { formatMoney } from '@/lib/format';
import { getGeneral } from '@/lib/settings';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const STATUS_FILTERS = [
  { value: 'ALL', label: adminDict.common.all },
  { value: 'PUBLISHED', label: adminDict.books.published },
  { value: 'DRAFT', label: adminDict.books.draft },
  { value: 'SCHEDULED', label: adminDict.books.scheduled },
  { value: 'ARCHIVED', label: adminDict.books.archived },
];

export default async function AdminBooksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = await searchParams;
  const status = query.status ?? 'ALL';
  const q = query.q ?? '';
  const page = Math.max(1, Number(query.page) || 1);

  const [result, general] = await Promise.all([
    listBooksForAdmin({ status, q, page, pageSize: 20 }),
    getGeneral(),
  ]);

  return (
    <>
      <AdminPageHeader
        title={adminDict.books.title}
        subtitle={adminDict.books.subtitle}
        actions={
          <Link
            href="/admin/books/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-xs bg-gradient-to-b from-fire to-crimson px-3.5 text-[0.78rem] text-ivory"
          >
            <Plus className="size-3.5" aria-hidden />
            {adminDict.books.newBook}
          </Link>
        }
      />

      <div className="admin-panel">
        <div className="admin-panel-header">
          <form action="/admin/books" className="flex flex-1 items-center gap-2">
            {status !== 'ALL' ? <input type="hidden" name="status" value={status} /> : null}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-smoke" aria-hidden />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder={adminDict.common.search}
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
              href={
                filter.value === 'ALL'
                  ? q
                    ? `/admin/books?q=${encodeURIComponent(q)}`
                    : '/admin/books'
                  : `/admin/books?status=${filter.value}${q ? `&q=${encodeURIComponent(q)}` : ''}`
              }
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
          <p className="px-4 py-12 text-center text-sm text-smoke">{adminDict.common.noResults}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th />
                  <th>{adminDict.books.titleAr}</th>
                  <th>{adminDict.books.category}</th>
                  <th>{adminDict.books.formats}</th>
                  <th>{adminDict.common.salePrice}</th>
                  <th>{adminDict.inventory.available}</th>
                  <th>{adminDict.books.publicationStatus}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {result.items.map((book) => {
                  const minPrice = book.formats.length
                    ? Math.min(...book.formats.map((format) => Number((format as unknown as { price: string }).price)))
                    : null;
                  return (
                    <tr key={book.id}>
                      <td className="w-12">
                        <div className="relative h-14 w-10 overflow-hidden rounded-xs bg-void">
                          {book.coverUrl ? (
                            <Image src={book.coverUrl} alt="" fill sizes="40px" className="object-cover" />
                          ) : null}
                        </div>
                      </td>
                      <td>
                        <Link href={`/admin/books/${book.id}`} className="text-ivory hover:text-gold-bright">
                          {book.title}
                        </Link>
                        <p className="tabular text-[0.64rem] text-smoke">{book.code}</p>
                        {!book.isVerified ? (
                          <span className="mt-0.5 inline-block rounded-full bg-amber-900/30 px-1.5 text-[0.6rem] text-amber-200">
                            بحاجة لمراجعة
                          </span>
                        ) : null}
                      </td>
                      <td className="text-[0.75rem] text-muted">{book.categoryName ?? adminDict.common.none}</td>
                      <td className="tabular text-[0.75rem]">{book.formats.length}</td>
                      <td className="tabular whitespace-nowrap text-gold-bright">
                        {minPrice !== null ? formatMoney(minPrice, 'ar', general.currency) : adminDict.common.none}
                      </td>
                      <td className="tabular">{book.availableUnits}</td>
                      <td><PublicationBadge status={book.publicationStatus} /></td>
                      <td>
                        <Link href={`/admin/books/${book.id}`} className="text-[0.72rem] text-gold hover:underline">
                          {adminDict.common.edit}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {result.totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-border-subtle px-4 py-2.5 text-[0.72rem] text-smoke">
            <span>
              {adminDict.common.page} {result.page} {adminDict.common.of} {result.totalPages}
            </span>
            <div className="flex gap-3">
              {result.page > 1 ? (
                <Link href={`/admin/books?page=${result.page - 1}${status !== 'ALL' ? `&status=${status}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`} className="text-gold hover:underline">
                  {adminDict.common.previous}
                </Link>
              ) : null}
              {result.page < result.totalPages ? (
                <Link href={`/admin/books?page=${result.page + 1}${status !== 'ALL' ? `&status=${status}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`} className="text-gold hover:underline">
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
