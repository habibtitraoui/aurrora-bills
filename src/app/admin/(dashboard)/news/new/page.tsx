import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { NewsForm } from '@/components/admin/news-form';
import { adminDict } from '@/i18n/admin';
import { db, books } from '@/db';
import { desc } from 'drizzle-orm';
import { listLibraryImages } from '@/lib/upload';

export const dynamic = 'force-dynamic';

export default async function NewAnnouncementPage() {
  const [bookRows, library] = await Promise.all([
    db.select({ id: books.id, title: books.title }).from(books).orderBy(desc(books.updatedAt)).limit(100),
    listLibraryImages(),
  ]);

  return (
    <>
      <Link href="/admin/news" className="mb-4 inline-flex items-center gap-1.5 text-[0.75rem] text-smoke hover:text-gold">
        <ArrowRight className="size-3.5 rotate-180" aria-hidden />
        {adminDict.nav.news}
      </Link>

      <AdminPageHeader title={adminDict.news.newPost} subtitle={adminDict.news.subtitle} />

      <div className="admin-panel p-4">
        <NewsForm books={bookRows} library={library} />
      </div>
    </>
  );
}
