import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { BookForm } from '@/components/admin/book-form';
import { adminDict } from '@/i18n/admin';
import { getCategoryOptions, getSeriesOptions } from '@/lib/services/book-admin';
import { listLibraryImages } from '@/lib/upload';

export const dynamic = 'force-dynamic';

export default async function NewBookPage() {
  const [categories, series, library] = await Promise.all([
    getCategoryOptions(),
    getSeriesOptions(),
    listLibraryImages(),
  ]);

  return (
    <>
      <Link href="/admin/books" className="mb-4 inline-flex items-center gap-1.5 text-[0.75rem] text-smoke hover:text-gold">
        <ArrowRight className="size-3.5 rotate-180" aria-hidden />
        {adminDict.nav.books}
      </Link>

      <AdminPageHeader title={adminDict.books.newBook} subtitle={adminDict.books.subtitle} />

      <div className="admin-panel p-4">
        <BookForm categories={categories} series={series} library={library} />
      </div>
    </>
  );
}
