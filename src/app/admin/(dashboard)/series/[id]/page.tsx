import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { ActionForm } from '@/components/admin/action-form';
import { SeriesForm } from '@/components/admin/series-form';
import { adminDict } from '@/i18n/admin';
import { getSeriesBooksOptions, getSeriesForAdmin } from '@/lib/services/series-admin';
import { listLibraryImages } from '@/lib/upload';
import { deleteSeriesAction } from '@/app/admin/actions/series';

export const dynamic = 'force-dynamic';

export default async function EditSeriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const { saved } = await searchParams;
  const [series, options, library] = await Promise.all([
    getSeriesForAdmin(id),
    getSeriesBooksOptions(),
    listLibraryImages(),
  ]);
  if (!series) notFound();

  const books = series.books.map((link) => ({
    id: link.book.id,
    title: link.book.title,
    slug: link.book.slug,
  }));

  return (
    <>
      <Link href="/admin/series" className="mb-4 inline-flex items-center gap-1.5 text-[0.75rem] text-smoke hover:text-gold">
        <ArrowRight className="size-3.5 rotate-180" aria-hidden />
        {adminDict.nav.series}
      </Link>

      <AdminPageHeader
        title={series.name}
        subtitle={adminDict.series.editSeries}
        actions={
          <>
            <Link
              href={`/ar/series/${series.slug}`}
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 rounded-xs border border-border-subtle px-3 text-[0.75rem] text-ivory hover:border-gold/40"
            >
              <ExternalLink className="size-3.5" aria-hidden />
              {adminDict.common.preview}
            </Link>
            <ActionForm
              action={deleteSeriesAction}
              submitLabel={adminDict.common.delete}
              variant="danger"
              className="w-auto"
              confirm="هل تريد حذف هذه السلسلة؟ لا يمكن التراجع."
              confirmTitle="حذف السلسلة"
            >
              <input type="hidden" name="id" value={series.id} />
            </ActionForm>
          </>
        }
      />

      {saved ? (
        <p className="mb-4 rounded-xs bg-emerald-950/40 px-3 py-2 text-[0.78rem] text-emerald-200">
          {adminDict.series.updated}
        </p>
      ) : null}

      <div className="admin-panel p-4">
        <SeriesForm
          initial={{
            id: series.id,
            name: series.name,
            slug: series.slug,
            description: series.description ?? '',
            coverUrl: series.coverUrl ?? '',
            status: series.status,
            publicationInfo: series.publicationInfo ?? '',
            isFeatured: series.isFeatured,
            sortOrder: series.sortOrder,
            books,
            fr: {
              name: series.translations.find((row) => row.locale === 'fr')?.name ?? '',
              description: series.translations.find((row) => row.locale === 'fr')?.description ?? '',
              publicationInfo: series.translations.find((row) => row.locale === 'fr')?.publicationInfo ?? '',
            },
            en: {
              name: series.translations.find((row) => row.locale === 'en')?.name ?? '',
              description: series.translations.find((row) => row.locale === 'en')?.description ?? '',
              publicationInfo: series.translations.find((row) => row.locale === 'en')?.publicationInfo ?? '',
            },
          }}
          allBooks={options.map((book) => ({ id: book.id, title: book.title, slug: book.slug }))}
          library={library}
        />
      </div>
    </>
  );
}
