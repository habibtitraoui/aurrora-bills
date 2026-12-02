import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import {
  announcements,
  announcementTranslations,
  books,
  contactMessages,
  db,
  newsletterSubscribers,
  orderItems,
  orders,
  reviews,
  type Announcement,
  type AnnouncementTranslation,
  type AnnouncementType,
  type Book,
} from '@/db';
import type { Dictionary } from '@/i18n/dictionaries/ar';
import type { Locale } from '@/i18n/config';
import { firstNonEmpty, pickTranslation } from '@/lib/localize';
import { logger } from '@/lib/logger';
import { getGeneral } from '@/lib/settings';
import { normalizePhone, toNumber } from '@/lib/utils';
import type { ReviewInput } from '@/lib/validations/public';
import { publishedCondition, toBookView, type BookView } from './catalog';

/* -------------------------------------------------------------------------- */
/* Announcements                                                               */
/* -------------------------------------------------------------------------- */

export type AnnouncementView = {
  id: string;
  slug: string;
  type: AnnouncementType;
  title: string;
  excerpt: string | null;
  content: string;
  coverUrl: string | null;
  publishedAt: Date | null;
  eventDate: Date | null;
  eventLocation: string | null;
  isFeatured: boolean;
  campaignSlug: string | null;
  relatedBook: BookView | null;
};

type AnnouncementFull = Announcement & {
  translations: AnnouncementTranslation[];
  relatedBook: Book | null;
};

export function announcementTypeLabel(type: AnnouncementType, dict: Dictionary): string {
  const keys: Record<AnnouncementType, keyof Dictionary['news']> = {
    RELEASE: 'typeRelease',
    EXHIBITION: 'typeExhibition',
    SIGNING: 'typeSigning',
    NEWS: 'typeNews',
    WRITING: 'typeWriting',
    PROJECT: 'typeProject',
    CAMPAIGN: 'typeCampaign',
  };
  return dict.news[keys[type]];
}

function toAnnouncementView(
  row: AnnouncementFull,
  locale: Locale,
  dict: Dictionary,
): AnnouncementView {
  const translation = pickTranslation(row.translations, locale);
  return {
    id: row.id,
    slug: row.slug,
    type: row.type,
    title: firstNonEmpty(translation?.title, row.title) ?? row.title,
    excerpt: firstNonEmpty(translation?.excerpt, row.excerpt),
    content: firstNonEmpty(translation?.content, row.content) ?? row.content,
    coverUrl: row.coverUrl,
    publishedAt: row.publishedAt,
    eventDate: row.eventDate,
    eventLocation: firstNonEmpty(translation?.eventLocation, row.eventLocation),
    isFeatured: row.isFeatured,
    campaignSlug: row.campaignSlug,
    relatedBook: row.relatedBook
      ? toBookView(
          {
            ...row.relatedBook,
            translations: [],
            formats: [],
            images: [],
            category: null,
            seriesLinks: [],
          },
          locale,
          dict,
          null,
        )
      : null,
  };
}

const announcementPublished = and(
  eq(announcements.status, 'PUBLISHED'),
  sql`(${announcements.publishedAt} is null or ${announcements.publishedAt} <= now())`,
);

export async function listAnnouncements(
  options: { locale: Locale; dict: Dictionary; type?: string; page?: number; pageSize?: number },
): Promise<{ items: AnnouncementView[]; total: number; page: number; totalPages: number }> {
  const conditions = [announcementPublished];
  if (options.type && options.type !== 'ALL') {
    conditions.push(eq(announcements.type, options.type as AnnouncementType));
  }

  const rows = await db.query.announcements.findMany({
    where: and(...conditions),
    with: { translations: true, relatedBook: true },
    orderBy: [desc(announcements.isFeatured), desc(announcements.publishedAt), desc(announcements.createdAt)],
    limit: 200,
  });

  const views = rows.map((row) =>
    toAnnouncementView(row as AnnouncementFull, options.locale, options.dict),
  );
  const pageSize = options.pageSize ?? 9;
  const total = views.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(options.page ?? 1, 1), totalPages);

  return {
    items: views.slice((page - 1) * pageSize, page * pageSize),
    total,
    page,
    totalPages,
  };
}

export async function getAnnouncementBySlug(
  slug: string,
  locale: Locale,
  dict: Dictionary,
): Promise<AnnouncementView | null> {
  const row = await db.query.announcements.findFirst({
    where: and(eq(announcements.slug, slug), announcementPublished),
    with: { translations: true, relatedBook: true },
  });
  return row ? toAnnouncementView(row as AnnouncementFull, locale, dict) : null;
}

export async function getAnnouncementByCampaign(
  campaignSlug: string,
  locale: Locale,
  dict: Dictionary,
): Promise<AnnouncementView | null> {
  const row = await db.query.announcements.findFirst({
    where: and(eq(announcements.campaignSlug, campaignSlug), announcementPublished),
    with: { translations: true, relatedBook: true },
  });
  return row ? toAnnouncementView(row as AnnouncementFull, locale, dict) : null;
}

export async function getLatestAnnouncements(
  locale: Locale,
  dict: Dictionary,
  limit = 3,
): Promise<AnnouncementView[]> {
  const rows = await db.query.announcements.findMany({
    where: announcementPublished,
    with: { translations: true, relatedBook: true },
    orderBy: [desc(announcements.isFeatured), desc(announcements.publishedAt), desc(announcements.createdAt)],
    limit,
  });
  return rows.map((row) => toAnnouncementView(row as AnnouncementFull, locale, dict));
}

export async function getAnnouncementSlugs(): Promise<{ slug: string; updatedAt: Date }[]> {
  return db
    .select({ slug: announcements.slug, updatedAt: announcements.updatedAt })
    .from(announcements)
    .where(announcementPublished);
}

/* -------------------------------------------------------------------------- */
/* Reviews                                                                     */
/* -------------------------------------------------------------------------- */

export type ReviewView = {
  id: string;
  bookId: string;
  bookTitle: string;
  bookSlug: string;
  customerName: string;
  rating: number;
  title: string | null;
  text: string;
  isFeatured: boolean;
  isVerifiedPurchase: boolean;
  createdAt: Date;
};

export async function getApprovedReviews(options: {
  bookId?: string;
  featuredOnly?: boolean;
  limit?: number;
}): Promise<ReviewView[]> {
  const conditions = [eq(reviews.status, 'APPROVED')];
  if (options.bookId) conditions.push(eq(reviews.bookId, options.bookId));
  if (options.featuredOnly) conditions.push(eq(reviews.isFeatured, true));

  const rows = await db
    .select({ review: reviews, bookTitle: books.title, bookSlug: books.slug })
    .from(reviews)
    .innerJoin(books, eq(books.id, reviews.bookId))
    .where(and(...conditions))
    .orderBy(desc(reviews.isFeatured), desc(reviews.createdAt))
    .limit(options.limit ?? 50);

  return rows.map((row) => ({
    id: row.review.id,
    bookId: row.review.bookId,
    bookTitle: row.bookTitle,
    bookSlug: row.bookSlug,
    customerName: row.review.customerName,
    rating: row.review.rating,
    title: row.review.title,
    text: row.review.text,
    isFeatured: row.review.isFeatured,
    isVerifiedPurchase: row.review.isVerifiedPurchase,
    createdAt: row.review.createdAt,
  }));
}

export async function refreshBookRating(bookId: string): Promise<void> {
  const [row] = await db
    .select({
      avg: sql<string>`coalesce(avg(${reviews.rating}), 0)`,
      count: sql<number>`count(*)::int`,
    })
    .from(reviews)
    .where(and(eq(reviews.bookId, bookId), eq(reviews.status, 'APPROVED')));

  await db
    .update(books)
    .set({
      ratingAvg: toNumber(row?.avg).toFixed(2),
      ratingCount: row?.count ?? 0,
    })
    .where(eq(books.id, bookId));
}

export type SubmitReviewResult =
  | { ok: true; verified: boolean; autoApproved: boolean }
  | { ok: false; error: 'BOOK_NOT_FOUND' | 'ORDER_NOT_MATCHED' | 'SERVER' };

/**
 * Stores a reader review. A review is only labelled "verified purchase" when
 * the submitted order number + phone match a real order that contains the book.
 */
export async function submitReview(input: ReviewInput): Promise<SubmitReviewResult> {
  const [book] = await db
    .select({ id: books.id })
    .from(books)
    .where(and(eq(books.id, input.bookId), publishedCondition))
    .limit(1);

  if (!book) return { ok: false, error: 'BOOK_NOT_FOUND' };

  let orderId: string | null = null;
  let customerId: string | null = null;
  let verified = false;

  if (input.orderNumber?.trim() && input.phone?.trim()) {
    const phone = normalizePhone(input.phone);
    const [order] = await db
      .select({ id: orders.id, customerId: orders.customerId, status: orders.status })
      .from(orders)
      .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
      .where(
        and(
          eq(orders.orderNumber, input.orderNumber.trim().toUpperCase()),
          eq(orders.customerPhone, phone),
          eq(orderItems.bookId, input.bookId),
          inArray(orders.status, ['PENDING', 'CONFIRMED', 'PREPARING', 'SHIPPED', 'DELIVERED']),
        ),
      )
      .limit(1);

    if (!order) return { ok: false, error: 'ORDER_NOT_MATCHED' };
    orderId = order.id;
    customerId = order.customerId;
    verified = true;
  }

  const general = await getGeneral();
  const autoApproved = !general.reviewsRequireApproval;

  await db.insert(reviews).values({
    bookId: input.bookId,
    orderId,
    customerId,
    customerName: input.customerName,
    rating: input.rating,
    title: input.title || null,
    text: input.text,
    status: autoApproved ? 'APPROVED' : 'PENDING',
    isVerifiedPurchase: verified,
    locale: input.locale,
  });

  if (autoApproved) await refreshBookRating(input.bookId);

  return { ok: true, verified, autoApproved };
}


/* -------------------------------------------------------------------------- */
/* Newsletter                                                                  */
/* -------------------------------------------------------------------------- */

export type NewsletterResult =
  | { ok: true; alreadySubscribed: boolean }
  | { ok: false; error: 'SERVER' };

/** Idempotent subscription: a known e-mail is re-confirmed instead of duplicated. */
export async function subscribeNewsletter(input: {
  email: string;
  name?: string;
  locale?: string;
  source?: string;
}): Promise<NewsletterResult> {
  const email = input.email.trim().toLowerCase();
  try {
    const [existing] = await db
      .select({ id: newsletterSubscribers.id, isActive: newsletterSubscribers.isActive })
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.email, email))
      .limit(1);

    if (existing) {
      if (!existing.isActive) {
        await db
          .update(newsletterSubscribers)
          .set({ isActive: true, consent: true, unsubscribedAt: null })
          .where(eq(newsletterSubscribers.id, existing.id));
      }
      return { ok: true, alreadySubscribed: true };
    }

    await db.insert(newsletterSubscribers).values({
      email,
      name: input.name?.trim() || null,
      locale: input.locale ?? 'ar',
      source: input.source || 'website',
      consent: true,
      isActive: true,
    });
    return { ok: true, alreadySubscribed: false };
  } catch (error) {
    logger.error('newsletter subscribe failed', error);
    return { ok: false, error: 'SERVER' };
  }
}

/* -------------------------------------------------------------------------- */
/* Contact messages                                                            */
/* -------------------------------------------------------------------------- */

export async function createContactMessage(input: {
  name: string;
  email?: string;
  phone?: string;
  subject?: string;
  message: string;
  locale?: string;
}): Promise<{ ok: boolean }> {
  try {
    await db.insert(contactMessages).values({
      name: input.name,
      email: input.email || null,
      phone: input.phone || null,
      subject: input.subject || null,
      message: input.message,
      locale: input.locale ?? 'ar',
    });
    return { ok: true };
  } catch (error) {
    logger.error('contact message could not be stored', error);
    return { ok: false };
  }
}
