import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { announcements, db, type AnnouncementStatus, type AnnouncementType } from '@/db';

export type AdminAnnouncementRow = {
  id: string;
  slug: string;
  type: AnnouncementType;
  title: string;
  status: AnnouncementStatus;
  publishedAt: Date | null;
  eventDate: Date | null;
  isFeatured: boolean;
  coverUrl: string | null;
  updatedAt: Date;
};

export async function listAnnouncementsForAdmin(filters: {
  status?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}) {
  const conditions = [];
  if (filters.status && filters.status !== 'ALL') {
    conditions.push(eq(announcements.status, filters.status as AnnouncementStatus));
  }
  if (filters.q?.trim()) {
    const pattern = `%${filters.q.trim().replace(/[%_\\]/g, '\\$&')}%`;
    conditions.push(or(ilike(announcements.title, pattern), ilike(announcements.slug, pattern)));
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const pageSize = Math.min(Math.max(filters.pageSize ?? 20, 1), 100);
  const [totals] = await db.select({ total: count() }).from(announcements).where(where);
  const total = Number(totals?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);

  const items = await db
    .select({
      id: announcements.id,
      slug: announcements.slug,
      type: announcements.type,
      title: announcements.title,
      status: announcements.status,
      publishedAt: announcements.publishedAt,
      eventDate: announcements.eventDate,
      isFeatured: announcements.isFeatured,
      coverUrl: announcements.coverUrl,
      updatedAt: announcements.updatedAt,
    })
    .from(announcements)
    .where(where)
    .orderBy(desc(announcements.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return { items, total, page, pageSize, totalPages };
}

export async function getAnnouncementForAdmin(id: string) {
  const row = await db.query.announcements.findFirst({
    where: eq(announcements.id, id),
    with: { translations: true },
  });
  return row ?? null;
}

export async function getAnnouncementStatusCounts() {
  const rows = await db
    .select({ status: announcements.status, total: count() })
    .from(announcements)
    .groupBy(announcements.status);
  return rows.reduce<Record<string, number>>((map, row) => {
    map[row.status] = Number(row.total);
    return map;
  }, {});
}

export type AnnouncementInput = {
  id?: string;
  slug?: string;
  type: AnnouncementType;
  title: string;
  excerpt?: string;
  content: string;
  coverUrl?: string;
  status: AnnouncementStatus;
  publishedAt?: string | null;
  eventDate?: string | null;
  eventLocation?: string;
  isFeatured: boolean;
  campaignSlug?: string;
  relatedBookId?: string | null;
  translations: Record<
    'fr' | 'en',
    { title?: string; excerpt?: string; content?: string; eventLocation?: string }
  >;
};

export async function saveAnnouncement(
  input: AnnouncementInput,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!input.title.trim()) return { ok: false, error: 'TITLE_REQUIRED' };
  if (!input.content.trim()) return { ok: false, error: 'CONTENT_REQUIRED' };

  const slug =
    input.slug?.trim() ||
    input.title
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 90) ||
    `news-${Date.now().toString(36)}`;

  try {
    return await db.transaction(async (tx) => {
      const publishedAt = input.publishedAt ? new Date(input.publishedAt) : input.status === 'PUBLISHED' ? new Date() : null;
      const values = {
        slug,
        type: input.type,
        title: input.title.trim(),
        excerpt: input.excerpt?.trim() || null,
        content: input.content,
        coverUrl: input.coverUrl || null,
        status: input.status,
        publishedAt,
        eventDate: input.eventDate ? new Date(input.eventDate) : null,
        eventLocation: input.eventLocation?.trim() || null,
        isFeatured: input.isFeatured,
        campaignSlug: input.campaignSlug?.trim() || null,
        relatedBookId: input.relatedBookId || null,
      };

      let id = input.id;
      if (id) {
        await tx.update(announcements).set(values).where(eq(announcements.id, id));
      } else {
        const [created] = await tx.insert(announcements).values(values).returning({ id: announcements.id });
        id = created.id;
      }

      for (const [locale, translation] of Object.entries(input.translations)) {
        await tx.execute(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (await import('drizzle-orm')).sql`delete from announcement_translations where announcement_id = ${id} and locale = ${locale}`,
        );
        if (translation.title?.trim() || translation.content?.trim()) {
          await tx.execute(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (await import('drizzle-orm')).sql`
              insert into announcement_translations (announcement_id, locale, title, excerpt, content, event_location)
              values (${id}, ${locale}, ${translation.title?.trim() || null}, ${translation.excerpt?.trim() || null},
                      ${translation.content || null}, ${translation.eventLocation?.trim() || null})
            `,
          );
        }
      }

      return { ok: true as const, id: id as string };
    });
  } catch {
    return { ok: false, error: 'DUPLICATE_SLUG' };
  }
}

export async function deleteAnnouncement(id: string): Promise<{ ok: boolean }> {
  await db.delete(announcements).where(eq(announcements.id, id));
  return { ok: true };
}
