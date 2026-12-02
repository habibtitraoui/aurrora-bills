import Link from 'next/link';
import Image from 'next/image';
import { Plus } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { Badge } from '@/components/ui/badge';
import { adminDict } from '@/i18n/admin';
import { listSeriesForAdmin } from '@/lib/services/series-admin';

export const dynamic = 'force-dynamic';

const STATUS_LABEL: Record<string, string> = {
  ONGOING: adminDict.series.statusOngoing,
  COMPLETED: adminDict.series.statusCompleted,
  PLANNED: adminDict.series.statusPlanned,
  HIATUS: adminDict.series.statusHiatus,
};

export default async function AdminSeriesPage() {
  const series = await listSeriesForAdmin();

  return (
    <>
      <AdminPageHeader
        title={adminDict.series.title}
        subtitle={adminDict.series.subtitle}
        actions={
          <Link
            href="/admin/series/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-xs bg-gradient-to-b from-fire to-crimson px-3.5 text-[0.78rem] text-ivory"
          >
            <Plus className="size-3.5" aria-hidden />
            {adminDict.series.newSeries}
          </Link>
        }
      />

      {series.length === 0 ? (
        <div className="admin-panel px-4 py-12 text-center text-sm text-smoke">{adminDict.common.noResults}</div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {series.map((item) => (
            <article key={item.id} className="admin-panel overflow-hidden">
              <div className="relative h-28 bg-void">
                {item.coverUrl ? (
                  <Image src={item.coverUrl} alt="" fill sizes="320px" className="object-cover opacity-70" />
                ) : (
                  <div className="h-full bg-gradient-to-br from-burgundy/40 to-void" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal to-transparent" />
                <div className="absolute bottom-2 start-3 flex items-center gap-2">
                  <Badge variant="gold">{STATUS_LABEL[item.status]}</Badge>
                  <span className="tabular text-[0.68rem] text-ivory/80">
                    {item.bookCount} {adminDict.categories.booksCount}
                  </span>
                </div>
              </div>
              <div className="p-3">
                <h2 className="font-display text-lg text-ivory">{item.name}</h2>
                <p className="line-clamp-2 mt-1 text-[0.72rem] leading-5 text-smoke">
                  {item.description ?? adminDict.common.none}
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <Link href={`/admin/series/${item.id}`} className="text-[0.74rem] text-gold hover:underline">
                    {adminDict.series.editSeries}
                  </Link>
                  {item.isFeatured ? <Badge variant="crimson">{adminDict.common.preview}</Badge> : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
