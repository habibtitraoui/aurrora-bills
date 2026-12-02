import Link from 'next/link';
import { Star } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/admin-shell';
import { ActionForm } from '@/components/admin/action-form';
import { ReviewStatusBadge } from '@/components/admin/status-badge';
import { Badge } from '@/components/ui/badge';
import { adminDict } from '@/i18n/admin';
import { getReviewStatusCounts, listReviewsForAdmin } from '@/lib/services/reviews';
import { formatDateTime } from '@/lib/format';
import { moderateReviewAction } from '@/app/admin/actions/catalog';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { value: 'PENDING', label: adminDict.reviews.filterPending },
  { value: 'APPROVED', label: adminDict.reviews.filterApproved },
  { value: 'REJECTED', label: adminDict.reviews.filterRejected },
  { value: 'HIDDEN', label: adminDict.reviews.filterHidden },
  { value: 'ALL', label: adminDict.reviews.filterAll },
] as const;

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const query = await searchParams;
  const status = (FILTERS.some((item) => item.value === query.status) ? query.status : 'PENDING') as string;
  const page = Math.max(1, Number(query.page) || 1);

  const [result, counts] = await Promise.all([
    listReviewsForAdmin({ status, page, pageSize: 15 }),
    getReviewStatusCounts(),
  ]);

  return (
    <>
      <AdminPageHeader title={adminDict.reviews.title} subtitle={adminDict.reviews.subtitle} />

      <div className="admin-panel">
        <div className="flex flex-wrap gap-1.5 border-b border-border-subtle px-3 py-2">
          {FILTERS.map((item) => (
            <Link
              key={item.value}
              href={item.value === 'ALL' ? '/admin/reviews' : `/admin/reviews?status=${item.value}`}
              className={cn(
                'rounded-full border px-3 py-1 text-[0.72rem] transition-colors',
                (item.value === 'ALL' ? 'ALL' : status) === item.value
                  ? 'border-gold/60 bg-gold/12 text-gold-bright'
                  : 'border-transparent text-ash hover:text-ivory',
              )}
            >
              {item.label}
              <span className="tabular ms-1 text-[0.62rem] text-smoke">
                {item.value === 'ALL'
                  ? Object.values(counts).reduce((sum, value) => sum + value, 0)
                  : counts[item.value] ?? 0}
              </span>
            </Link>
          ))}
          <p className="ms-auto self-center text-[0.66rem] text-smoke">{adminDict.reviews.approvalHint}</p>
        </div>

        {result.items.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-smoke">{adminDict.reviews.noReviews}</p>
        ) : (
          <ul className="divide-y divide-border-subtle/60">
            {result.items.map((review) => (
              <li key={review.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/books/${review.bookId}`} className="text-[0.82rem] text-ivory hover:text-gold-bright">
                        {review.bookTitle}
                      </Link>
                      <ReviewStatusBadge status={review.status} />
                      {review.isVerifiedPurchase ? <Badge variant="success">{adminDict.reviews.verified}</Badge> : null}
                      {review.isFeatured ? <Badge variant="gold">{adminDict.reviews.featured}</Badge> : null}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[0.7rem] text-smoke">
                      <span className="text-ivory/80">{review.customerName}</span>
                      <span>·</span>
                      <span className="flex items-center gap-0.5 text-gold">
                        {Array.from({ length: 5 }).map((_, index) => (
                          <Star
                            key={index}
                            className={cn('size-3', index < review.rating ? 'fill-current' : 'opacity-25')}
                            aria-hidden
                          />
                        ))}
                      </span>
                      <span>·</span>
                      <time className="tabular">{formatDateTime(review.createdAt, 'ar')}</time>
                    </div>
                    {review.title ? <p className="mt-2 text-[0.8rem] font-medium text-ivory">{review.title}</p> : null}
                    <p className="mt-1 max-w-3xl whitespace-pre-line text-[0.78rem] leading-6 text-muted">{review.text}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {review.status !== 'APPROVED' ? (
                      <ActionForm action={moderateReviewAction} submitLabel={adminDict.reviews.approve} variant="success">
                        <input type="hidden" name="reviewId" value={review.id} />
                        <input type="hidden" name="action" value="APPROVE" />
                      </ActionForm>
                    ) : null}
                    {review.status !== 'REJECTED' ? (
                      <ActionForm action={moderateReviewAction} submitLabel={adminDict.reviews.reject} variant="outline">
                        <input type="hidden" name="reviewId" value={review.id} />
                        <input type="hidden" name="action" value="REJECT" />
                      </ActionForm>
                    ) : null}
                    {review.status === 'APPROVED' ? (
                      <ActionForm action={moderateReviewAction} submitLabel={adminDict.reviews.hide} variant="outline">
                        <input type="hidden" name="reviewId" value={review.id} />
                        <input type="hidden" name="action" value="HIDE" />
                      </ActionForm>
                    ) : null}
                    <ActionForm
                      action={moderateReviewAction}
                      submitLabel={review.isFeatured ? adminDict.reviews.unfeature : adminDict.reviews.feature}
                      variant="outline"
                    >
                      <input type="hidden" name="reviewId" value={review.id} />
                      <input type="hidden" name="action" value={review.isFeatured ? 'UNFEATURE' : 'FEATURE'} />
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
                <Link href={`/admin/reviews?status=${status}&page=${result.page - 1}`} className="text-gold hover:underline">
                  {adminDict.common.previous}
                </Link>
              ) : null}
              {result.page < result.totalPages ? (
                <Link href={`/admin/reviews?status=${status}&page=${result.page + 1}`} className="text-gold hover:underline">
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
