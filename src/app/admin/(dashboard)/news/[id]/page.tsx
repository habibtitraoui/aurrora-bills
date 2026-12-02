import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { desc } from 'drizzle-orm';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { ActionForm } from '@/components/admin/action-form';
import { NewsForm, type NewsFormValues } from '@/components/admin/news-form';
import { adminDict } from '@/i18n/admin';
import { getAnnouncementForAdmin } from '@/lib/services/news-admin';
import { db, books } from '@/db';
import { listLibraryImages } from '@/lib/upload';
import { toDateTimeInput } from '@/lib/format';
import { deleteAnnouncementAction } from '@/app/admin/actions/content';

export const dynamic = 'force-dynamic';

export default async function EditAnnouncementPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const { saved } = await searchParams;
  const [post, bookRows, library] = await Promise.all([
    getAnnouncementForAdmin(id),
    db.select({ id: books.id, title: books.title }).from(books).orderBy(desc(books.updatedAt)).limit(100),
    listLibraryImages(),
  ]);
  if (!post) notFound();

  const fr = post.translations.find((row) => row.locale === 'fr');
  const en = post.translations.find((row) => row.locale === 'en');

  const initial: Partial<NewsFormValues> = {
    id: post.id,
    slug: post.slug,
    type: post.type,
    title: post.title,
    excerpt: post.excerpt ?? '',
    content: post.content,
    coverUrl: post.coverUrl ?? '',
    status: post.status,
    publishedAt: toDateTimeInput(post.publishedAt),
    eventDate: toDateTimeInput(post.eventDate),
    eventLocation: post.eventLocation ?? '',
    isFeatured: post.isFeatured,
    campaignSlug: post.campaignSlug ?? '',
    relatedBookId: post.relatedBookId ?? '',
    fr: {
      title: fr?.title ?? '',
      excerpt: fr?.excerpt ?? '',
      content: fr?.content ?? '',
      eventLocation: fr?.eventLocation ?? '',
    },
    en: {
      title: en?.title ?? '',
      excerpt: en?.excerpt ?? '',
      content: en?.content ?? '',
      eventLocation: en?.eventLocation ?? '',
    },
  };

  return (
    <>
      <Link href="/admin/news" className="mb-4 inline-flex items-center gap-1.5 text-[0.75rem] text-smoke hover:text-gold">
        <ArrowRight className="size-3.5 rotate-180" aria-hidden />
        {adminDict.nav.news}
      </Link>

      <AdminPageHeader
        title={post.title}
        subtitle={adminDict.news.editPost}
        actions={
          <>
            {post.status === 'PUBLISHED' ? (
              <Link
                href={`/ar/news/${post.slug}`}
                target="_blank"
                className="inline-flex h-9 items-center gap-1.5 rounded-xs border border-border-subtle px-3 text-[0.75rem] text-ivory hover:border-gold/40"
              >
                <ExternalLink className="size-3.5" aria-hidden />
                {adminDict.common.preview}
              </Link>
            ) : null}
            <ActionForm
              action={deleteAnnouncementAction}
              submitLabel={adminDict.common.delete}
              variant="danger"
              className="w-auto"
              confirm="هل تريد حذف هذا الخبر نهائيًا؟"
              confirmTitle="حذف الخبر"
            >
              <input type="hidden" name="id" value={post.id} />
            </ActionForm>
          </>
        }
      />

      {saved ? (
        <p className="mb-4 rounded-xs bg-emerald-950/40 px-3 py-2 text-[0.78rem] text-emerald-200">
          {adminDict.news.updated}
        </p>
      ) : null}

      <div className="admin-panel p-4">
        <NewsForm initial={initial} books={bookRows} library={library} />
      </div>
    </>
  );
}
