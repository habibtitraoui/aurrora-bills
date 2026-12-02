import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { SeriesForm } from '@/components/admin/series-form';
import { adminDict } from '@/i18n/admin';
import { getSeriesBooksOptions } from '@/lib/services/series-admin';
import { listLibraryImages } from '@/lib/upload';

export const dynamic = 'force-dynamic';

export default async function NewSeriesPage() {
  const [options, library] = await Promise.all([getSeriesBooksOptions(), listLibraryImages()]);

  return (
    <>
      <Link href="/admin/series" className="mb-4 inline-flex items-center gap-1.5 text-[0.75rem] text-smoke hover:text-gold">
        <ArrowRight className="size-3.5 rotate-180" aria-hidden />
        {adminDict.nav.series}
      </Link>

      <AdminPageHeader title={adminDict.series.newSeries} subtitle={adminDict.series.subtitle} />

      <div className="admin-panel p-4">
        <SeriesForm
          allBooks={options.map((book) => ({ id: book.id, title: book.title, slug: book.slug }))}
          library={library}
        />
      </div>
    </>
  );
}
