import { AdminPageHeader } from '@/components/admin/admin-shell';
import { ContentEditor } from '@/components/admin/content-editor';
import { adminDict } from '@/i18n/admin';
import { getContentForAdmin, localizedContent, type LocalizedKey } from '@/lib/settings';
import { listLibraryImages } from '@/lib/upload';
import { db, books } from '@/db';
import { desc } from 'drizzle-orm';
import type { Locale } from '@/i18n/config';

export const dynamic = 'force-dynamic';

export default async function ContentPage() {
  const blocks = Object.keys(localizedContent) as LocalizedKey[];
  const featured = await db
    .select({ id: books.id, title: books.title })
    .from(books)
    .orderBy(desc(books.updatedAt))
    .limit(60);
  const library = await listLibraryImages();

  const values: Record<string, Record<Locale, Record<string, unknown>>> = {};
  for (const key of blocks) {
    values[key] = await getContentForAdmin(key);
  }

  return (
    <>
      <AdminPageHeader title={adminDict.content.title} subtitle={adminDict.content.subtitle} />

      <p className="mb-4 rounded-sm border border-border-subtle bg-charcoal/40 px-3 py-2 text-[0.7rem] leading-5 text-smoke">
        الكتب المتاحة للربط:{' '}
        <span className="text-ivory/80">
          {featured.slice(0, 3).map((book) => `${book.title} (${book.id.slice(0, 8)}…)`).join(' · ')}
        </span>
      </p>

      <ContentEditor
        blocks={blocks as string[]}
        values={values as unknown as Record<string, Record<'ar' | 'fr' | 'en', Record<string, never>>>}
        library={library}
      />
    </>
  );
}
