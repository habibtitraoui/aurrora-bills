import Link from 'next/link';
import Image from 'next/image';
import { Plus, Search } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { PublicationBadge } from '@/components/admin/status-badge';
import { Badge } from '@/components/ui/badge';
import { adminDict } from '@/i18n/admin';
import { getAnnouncementStatusCounts, listAnnouncementsForAdmin } from '@/lib/services/news-admin';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { value: 'ALL', label: adminDict.common.all },
  { value: 'PUBLISHED', label: adminDict.news.published },
  { value: 'DRAFT', label: adminDict.news.draft },
  { value: 'SCHEDULED', label: adminDict.news.scheduled },
] as const;

export default async function NewsAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = await searchParams;
  const status = (FILTERS.some((item) => item.value === query.status) ? query.status : 'ALL') as string;
  const q = query.q ?? '';
  const page = Math.max(1, Number(query.page) || 1);

  const [result, counts] = await Promise.all([
    listAnnouncementsForAdmin({ status, q, page, pageSize: 20 }),
    getAnnouncementStatusCounts(),
  ]);

  const buildHref = (value: string) =>
    value === 'ALL' ? '/admin/news' : `/admin/news?status=${value}`;

  return (
    <>
      <AdminPageHeader
        title={adminDict.news.title}
        subtitle={adminDict.news.subtitle}
        actions={
          <Link
            href="/admin/news/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-xs bg-gradient-to-b from-fire to-crimson px-3.5 text-[0.78rem] text-ivory"
          >
            <Plus className="size-3.5" aria-hidden />
            {adminDict.news.newPost}
          </Link>
        }
      />

      <div className="admin-panel">
        <div className="admin-panel-header">
          <form action="/admin/news" className="flex flex-1 items-center gap-2">
            {status !== 'ALL' ? <input type="hidden" name="status" value={status} /> : null}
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
                status === item.value
                  ? 'border-gold/60 bg-gold/12 text-gold-bright'
                  : 'border-transparent text-ash hover:text-ivory',
              )}
            >
              {item.label}
              {item.value !== 'ALL' ? (
                <span className="tabular ms-1 text-[0.62rem] text-smoke">{counts[item.value] ?? 0}</span>
              ) : null}
            </Link>
          ))}
        </div>

        {result.items.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-smoke">{adminDict.news.noPosts}</p>
        ) : (
          <ul className="divide-y divide-border-subtle/60">
            {result.items.map((post) => (
              <li key={post.id} className="flex items-center gap-3 px-4 py-3">
                <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xs bg-void">
                  {post.coverUrl ? (
                    <Image src={post.coverUrl} alt="" fill sizes="80px" className="object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/news/${post.id}`} className="text-[0.84rem] text-ivory hover:text-gold-bright">
                      {post.title}
                    </Link>
                    <Badge variant="muted">{adminDict.news.types[post.type]}</Badge>
                    <PublicationBadge status={post.status} />
                    {post.isFeatured ? <Badge variant="gold">{adminDict.news.featured}</Badge> : null}
                  </div>
                  <p className="mt-1 text-[0.68rem] text-smoke">
                    {post.publishedAt
                      ? `${adminDict.news.publishedAt}: ${formatDateTime(post.publishedAt, 'ar')}`
                      : adminDict.news.draft}
                    {post.eventDate ? ` · ${formatDateTime(post.eventDate, 'ar')}` : ''}
                    <span className="ms-2" dir="ltr">/{post.slug}</span>
                  </p>
                </div>
                <Link href={`/admin/news/${post.id}`} className="shrink-0 text-[0.72rem] text-gold hover:underline">
                  {adminDict.common.edit}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {result.totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-border-subtle px-4 py-2.5 text-[0.72rem] text-smoke">
            <span>
              {adminDict.common.page} {result.page} {adminDict.common.of} {result.totalPages}
            </span>
            <div className="flex gap-3">
              {result.page > 1 ? (
                <Link href={`/admin/news?page=${result.page - 1}${status !== 'ALL' ? `&status=${status}` : ''}`} className="text-gold hover:underline">
                  {adminDict.common.previous}
                </Link>
              ) : null}
              {result.page < result.totalPages ? (
                <Link href={`/admin/news?page=${result.page + 1}${status !== 'ALL' ? `&status=${status}` : ''}`} className="text-gold hover:underline">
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
