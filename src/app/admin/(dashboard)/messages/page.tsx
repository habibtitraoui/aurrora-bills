import Link from 'next/link';
import { Mail, Search } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { ActionForm } from '@/components/admin/action-form';
import { Badge } from '@/components/ui/badge';
import { adminDict } from '@/i18n/admin';
import { listMessages } from '@/lib/services/messages';
import { formatDateTime } from '@/lib/format';
import { updateMessageStatusAction, deleteMessageAction } from '@/app/admin/actions/content';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { value: 'ALL', label: adminDict.common.all },
  { value: 'NEW', label: 'جديدة' },
  { value: 'READ', label: 'مقروءة' },
  { value: 'REPLIED', label: 'تم الرد' },
] as const;

const STATUS_LABEL: Record<string, { label: string; variant: 'warning' | 'info' | 'success' }> = {
  NEW: { label: 'جديدة', variant: 'warning' },
  READ: { label: 'مقروءة', variant: 'info' },
  REPLIED: { label: 'تم الرد', variant: 'success' },
};

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = await searchParams;
  const status = (FILTERS.some((item) => item.value === query.status) ? query.status : 'ALL') as string;
  const q = query.q ?? '';
  const page = Math.max(1, Number(query.page) || 1);

  const result = await listMessages({ status, q, page, pageSize: 20 });

  const buildHref = (value: string) =>
    value === 'ALL'
      ? `/admin/messages${q ? `?q=${encodeURIComponent(q)}` : ''}`
      : `/admin/messages?status=${value}${q ? `&q=${encodeURIComponent(q)}` : ''}`;

  return (
    <>
      <AdminPageHeader title={adminDict.messages.title} subtitle={adminDict.messages.subtitle} />

      <div className="admin-panel">
        <div className="admin-panel-header">
          <form action="/admin/messages" className="flex flex-1 items-center gap-2">
            {status !== 'ALL' ? <input type="hidden" name="status" value={status} /> : null}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-smoke" aria-hidden />
              <input type="search" name="q" defaultValue={q} className="admin-input ps-8" placeholder={adminDict.common.search} />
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
                <span className="tabular ms-1 text-[0.62rem] text-smoke">{result.counts[item.value] ?? 0}</span>
              ) : null}
            </Link>
          ))}
        </div>

        {result.items.length === 0 ? (
          <div className="px-4 py-16 text-center">
            <Mail className="mx-auto mb-3 size-8 text-gold/30" aria-hidden />
            <p className="text-sm text-smoke">{adminDict.messages.noMessages}</p>
          </div>
        ) : (
          <ul className="divide-y divide-border-subtle/60">
            {result.items.map((message) => (
              <li key={message.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[0.82rem] text-ivory">{message.name}</span>
                      <Badge variant={STATUS_LABEL[message.status]?.variant ?? 'info'}>
                        {STATUS_LABEL[message.status]?.label ?? message.status}
                      </Badge>
                      <Badge variant="muted">{message.locale.toUpperCase()}</Badge>
                      <time className="tabular text-[0.66rem] text-smoke">{formatDateTime(message.createdAt, 'ar')}</time>
                    </div>
                    <p className="mt-1 text-[0.74rem] text-muted">
                      {message.subject ? <span className="text-ivory/80">{message.subject} · </span> : null}
                      {message.email ? (
                        <a href={`mailto:${message.email}`} dir="ltr" className="hover:text-gold">
                          {message.email}
                        </a>
                      ) : null}
                      {message.phone ? (
                        <a href={`tel:${message.phone}`} dir="ltr" className="ms-2 hover:text-gold">
                          {message.phone}
                        </a>
                      ) : null}
                    </p>
                    <p className="mt-2 max-w-3xl whitespace-pre-line text-[0.78rem] leading-6 text-ivory/85">
                      {message.message}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {message.status !== 'READ' ? (
                      <ActionForm action={updateMessageStatusAction} submitLabel="تعليم كمقروءة" variant="outline">
                        <input type="hidden" name="id" value={message.id} />
                        <input type="hidden" name="status" value="READ" />
                      </ActionForm>
                    ) : null}
                    {message.status !== 'REPLIED' ? (
                      <ActionForm action={updateMessageStatusAction} submitLabel="تم الرد" variant="success">
                        <input type="hidden" name="id" value={message.id} />
                        <input type="hidden" name="status" value="REPLIED" />
                      </ActionForm>
                    ) : null}
                    <ActionForm
                      action={deleteMessageAction}
                      submitLabel={adminDict.common.delete}
                      variant="outline"
                      confirm="هل تريد حذف هذه الرسالة؟"
                      confirmTitle="حذف الرسالة"
                    >
                      <input type="hidden" name="id" value={message.id} />
                    </ActionForm>
                  </div>
                </div>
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
                <Link href={`/admin/messages?status=${status}&page=${result.page - 1}`} className="text-gold hover:underline">
                  {adminDict.common.previous}
                </Link>
              ) : null}
              {result.page < result.totalPages ? (
                <Link href={`/admin/messages?status=${status}&page=${result.page + 1}`} className="text-gold hover:underline">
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
