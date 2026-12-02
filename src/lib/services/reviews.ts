import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { books, db, reviews, type ReviewStatus } from '@/db';
import { refreshBookRating } from './content';

export type AdminReviewRow = {
  id: string;
  bookId: string;
  bookTitle: string;
  bookSlug: string;
  customerName: string;
  rating: number;
  title: string | null;
  text: string;
  status: ReviewStatus;
  isFeatured: boolean;
  isVerifiedPurchase: boolean;
  createdAt: Date;
};

export async function listReviewsForAdmin(filters: {
  status?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}) {
  const conditions = [];
  if (filters.status && filters.status !== 'ALL') {
    conditions.push(eq(reviews.status, filters.status as ReviewStatus));
  }
  if (filters.q?.trim()) {
    const pattern = `%${filters.q.trim().replace(/[%_\\]/g, '\\$&')}%`;
    conditions.push(or(ilike(reviews.customerName, pattern), ilike(reviews.text, pattern), ilike(books.title, pattern)));
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const pageSize = Math.min(Math.max(filters.pageSize ?? 20, 1), 100);
  const [totals] = await db
    .select({ total: count() })
    .from(reviews)
    .innerJoin(books, eq(books.id, reviews.bookId))
    .where(where);
  const total = Number(totals?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);

  const rows = await db
    .select({
      id: reviews.id,
      bookId: reviews.bookId,
      bookTitle: books.title,
      bookSlug: books.slug,
      customerName: reviews.customerName,
      rating: reviews.rating,
      title: reviews.title,
      text: reviews.text,
      status: reviews.status,
      isFeatured: reviews.isFeatured,
      isVerifiedPurchase: reviews.isVerifiedPurchase,
      createdAt: reviews.createdAt,
    })
    .from(reviews)
    .innerJoin(books, eq(books.id, reviews.bookId))
    .where(where)
    .orderBy(desc(reviews.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return { items: rows as AdminReviewRow[], total, page, pageSize, totalPages };
}

export async function getReviewStatusCounts(): Promise<Record<string, number>> {
  const rows = await db
    .select({ status: reviews.status, total: count() })
    .from(reviews)
    .groupBy(reviews.status);
  const map: Record<string, number> = { PENDING: 0, APPROVED: 0, REJECTED: 0, HIDDEN: 0 };
  for (const row of rows) map[row.status] = Number(row.total);
  return map;
}

/** Moderation actions; the public book rating is recomputed on every change. */
export async function moderateReview(input: {
  reviewId: string;
  action: 'APPROVE' | 'REJECT' | 'HIDE' | 'FEATURE' | 'UNFEATURE';
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const [review] = await db.select().from(reviews).where(eq(reviews.id, input.reviewId)).limit(1);
  if (!review) return { ok: false, error: 'REVIEW_NOT_FOUND' };

  if (input.action === 'FEATURE' || input.action === 'UNFEATURE') {
    await db
      .update(reviews)
      .set({ isFeatured: input.action === 'FEATURE' })
      .where(eq(reviews.id, input.reviewId));
    return { ok: true };
  }

  const status: ReviewStatus =
    input.action === 'APPROVE' ? 'APPROVED' : input.action === 'REJECT' ? 'REJECTED' : 'HIDDEN';

  await db
    .update(reviews)
    .set({ status, moderatedAt: new Date() })
    .where(eq(reviews.id, input.reviewId));

  await refreshBookRating(review.bookId);
  return { ok: true };
}
