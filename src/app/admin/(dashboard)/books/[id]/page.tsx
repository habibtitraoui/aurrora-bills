import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { BookForm, type BookFormValues } from '@/components/admin/book-form';
import { adminDict } from '@/i18n/admin';
import {
  getBookForAdmin,
  getCategoryOptions,
  getSeriesOptions,
} from '@/lib/services/book-admin';
import { listLibraryImages } from '@/lib/upload';
import { toDateInput } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function EditBookPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const { saved } = await searchParams;
  const [book, categories, series, library] = await Promise.all([
    getBookForAdmin(id),
    getCategoryOptions(),
    getSeriesOptions(),
    listLibraryImages(),
  ]);
  if (!book) notFound();

  const initial: Partial<BookFormValues> = {
    id: book.id,
    title: book.title,
    subtitle: book.subtitle ?? '',
    slug: book.slug,
    code: book.code,
    authorName: book.authorName,
    categoryId: book.categoryId ?? '',
    coverUrl: book.coverUrl ?? '',
    coverOverlay: book.coverOverlay,
    shortDescription: book.shortDescription ?? '',
    fullDescription: book.fullDescription ?? '',
    themes: (book.themes ?? []).join(', '),
    sampleText: book.sampleText ?? '',
    publicationStatus: book.publicationStatus,
    publicationDate: toDateInput(book.publicationDate),
    isFeatured: book.isFeatured,
    isVerified: book.isVerified,
    originalLanguage: book.originalLanguage,
    genre: book.genre ?? '',
    isbn: book.isbn ?? '',
    publisher: book.publisher ?? '',
    pages: book.pages ? String(book.pages) : '',
    edition: book.edition ?? '',
    seriesId: book.seriesLinks[0]?.seriesId ?? '',
    seriesPosition: book.seriesLinks[0] ? String(book.seriesLinks[0].position) : '',
    formats: book.formats.map((format, index) => ({
      key: `existing-${format.id}`,
      id: format.id,
      type: format.type,
      label: format.label ?? '',
      sku: format.sku ?? '',
      price: Number(format.price).toString(),
      compareAtPrice: format.compareAtPrice ? Number(format.compareAtPrice).toString() : '',
      isDigital: format.isDigital,
      isAvailable: format.isAvailable,
      stock: format.stock === null ? '' : String(format.stock),
      digitalFileUrl: format.fileUrl ?? '',
      sortOrder: format.sortOrder ?? index,
    })),
    images: book.images
      .filter((image) => image.url !== book.coverUrl)
      .map((image) => ({ url: image.url, alt: image.alt ?? '' })),
    fr: {
      title: book.translations.find((row) => row.locale === 'fr')?.title ?? '',
      subtitle: book.translations.find((row) => row.locale === 'fr')?.subtitle ?? '',
      shortDescription: book.translations.find((row) => row.locale === 'fr')?.shortDescription ?? '',
      fullDescription: book.translations.find((row) => row.locale === 'fr')?.fullDescription ?? '',
    },
    en: {
      title: book.translations.find((row) => row.locale === 'en')?.title ?? '',
      subtitle: book.translations.find((row) => row.locale === 'en')?.subtitle ?? '',
      shortDescription: book.translations.find((row) => row.locale === 'en')?.shortDescription ?? '',
      fullDescription: book.translations.find((row) => row.locale === 'en')?.fullDescription ?? '',
    },
  };

  return (
    <>
      <Link href="/admin/books" className="mb-4 inline-flex items-center gap-1.5 text-[0.75rem] text-smoke hover:text-gold">
        <ArrowRight className="size-3.5 rotate-180" aria-hidden />
        {adminDict.nav.books}
      </Link>

      <AdminPageHeader
        title={book.title}
        subtitle={`${adminDict.books.editBook} · ${book.code}`}
        actions={
          book.publicationStatus === 'PUBLISHED' ? (
            <Link
              href={`/ar/books/${book.slug}`}
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 rounded-xs border border-border-subtle px-3 text-[0.75rem] text-ivory hover:border-gold/40"
            >
              <ExternalLink className="size-3.5" aria-hidden />
              {adminDict.common.preview}
            </Link>
          ) : null
        }
      />

      {saved ? (
        <p className="mb-4 rounded-xs bg-emerald-950/40 px-3 py-2 text-[0.78rem] text-emerald-200">
          {adminDict.books.updated}
        </p>
      ) : null}

      <div className="admin-panel p-4">
        <BookForm initial={initial} categories={categories} series={series} library={library} />
      </div>
    </>
  );
}
