import { and, asc, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import {
  bookTranslations,
  books,
  series,
  db,
  seriesBooks,
  seriesTranslations,
  type Series,
  type SeriesStatus,
} from '@/db';

export type AdminSeriesRow = Series & { bookCount: number };

export async function listSeriesForAdmin(q?: string) {
  const rows = await db
    .select({
      series: series,
      bookCount: count(seriesBooks.bookId),
    })
    .from(series)
    .leftJoin(seriesBooks, eq(seriesBooks.seriesId, series.id))
    .where(q?.trim() ? ilike(series.name, `%${q.trim()}%`) : undefined)
    .groupBy(series.id)
    .orderBy(asc(series.sortOrder), asc(series.name));

  return rows.map((row) => ({ ...row.series, bookCount: Number(row.bookCount) }));
}

export async function getSeriesForAdmin(id: string) {
  const row = await db.query.series.findFirst({
    where: eq(series.id, id),
    with: {
      translations: true,
      books: {
        orderBy: [asc(seriesBooks.position)],
        with: {
          book: {
            with: { translations: true, formats: true },
          },
        },
      },
    },
  });
  return row ?? null;
}

export async function getSeriesBooksOptions(excludeSeriesId?: string) {
  const rows = await db
    .select({
      id: books.id,
      title: books.title,
      slug: books.slug,
      status: books.publicationStatus,
    })
    .from(books)
    .orderBy(desc(books.updatedAt));

  if (!excludeSeriesId) return rows;

  const linked = await db
    .select({ bookId: seriesBooks.bookId })
    .from(seriesBooks)
    .where(eq(seriesBooks.seriesId, excludeSeriesId));
  const linkedIds = new Set(linked.map((row) => row.bookId));
  return rows.map((row) => ({ ...row, inSeries: linkedIds.has(row.id) }));
}

export type SeriesInput = {
  id?: string;
  name: string;
  slug?: string;
  description?: string | null;
  coverUrl?: string | null;
  status: SeriesStatus;
  publicationInfo?: string | null;
  isFeatured: boolean;
  sortOrder: number;
  bookIds: string[];
  fr?: { name?: string; description?: string; publicationInfo?: string };
  en?: { name?: string; description?: string; publicationInfo?: string };
};

export async function saveSeries(input: SeriesInput): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!input.name.trim()) return { ok: false, error: 'NAME_REQUIRED' };

  return db.transaction(async (tx) => {
    const slug =
      input.slug?.trim() ||
      input.name
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80) ||
      `series-${Date.now().toString(36)}`;

    const values = {
      name: input.name.trim(),
      slug,
      description: input.description?.trim() || null,
      coverUrl: input.coverUrl || null,
      status: input.status,
      publicationInfo: input.publicationInfo?.trim() || null,
      isFeatured: input.isFeatured,
      sortOrder: input.sortOrder,
    };

    let seriesId = input.id;
    if (seriesId) {
      await tx.update(series).set(values).where(eq(series.id, seriesId));
    } else {
      const [created] = await tx.insert(series).values(values).returning({ id: series.id });
      seriesId = created.id;
    }

    for (const [locale, translation] of Object.entries({ fr: input.fr, en: input.en })) {
      if (!translation) continue;
      await tx
        .delete(seriesTranslations)
        .where(and(eq(seriesTranslations.seriesId, seriesId as string), eq(seriesTranslations.locale, locale)));
      if (translation.name?.trim() || translation.description?.trim()) {
        await tx.insert(seriesTranslations).values({
          seriesId: seriesId as string,
          locale,
          name: translation.name?.trim() || input.name.trim(),
          description: translation.description?.trim() || null,
          publicationInfo: translation.publicationInfo?.trim() || null,
        });
      }
    }

    await tx.delete(seriesBooks).where(eq(seriesBooks.seriesId, seriesId as string));
    if (input.bookIds.length > 0) {
      await tx.insert(seriesBooks).values(
        input.bookIds.map((bookId, index) => ({
          seriesId: seriesId as string,
          bookId,
          position: index + 1,
        })),
      );
    }

    return { ok: true as const, id: seriesId as string };
  });
}

/** Reorders the books of a series (used by the arrow buttons in the editor). */
export async function reorderSeriesBook(input: {
  seriesId: string;
  bookId: string;
  direction: 'up' | 'down';
}): Promise<{ ok: boolean }> {
  const rows = await db
    .select({ id: seriesBooks.id, bookId: seriesBooks.bookId, position: seriesBooks.position })
    .from(seriesBooks)
    .where(eq(seriesBooks.seriesId, input.seriesId))
    .orderBy(asc(seriesBooks.position));

  const index = rows.findIndex((row) => row.bookId === input.bookId);
  const swapWith = input.direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= rows.length) return { ok: true };

  await db.transaction(async (tx) => {
    await tx.update(seriesBooks).set({ position: rows[swapWith].position }).where(eq(seriesBooks.id, rows[index].id));
    await tx.update(seriesBooks).set({ position: rows[index].position }).where(eq(seriesBooks.id, rows[swapWith].id));
  });
  return { ok: true };
}

export async function deleteSeries(id: string): Promise<{ ok: boolean; error?: string }> {
  const result = await db.execute<{ total: number }>(sql`
    select count(*)::int as total from series_books where series_id = ${id}
  `);
  if (Number(result.rows[0]?.total ?? 0) > 0) {
    return { ok: false, error: 'SERIES_NOT_EMPTY' };
  }
  await db.delete(series).where(eq(series.id, id));
  return { ok: true };
}

/** Books available to add to the series (published first, then drafts). */
export async function searchBooksForSeries(q: string, limit = 12) {
  const pattern = `%${q.replace(/[%_\\]/g, '\\$&')}%`;
  return db
    .select({ id: books.id, title: books.title, slug: books.slug, status: books.publicationStatus })
    .from(books)
    .where(
      or(
        ilike(books.title, pattern),
        sql`exists (select 1 from ${bookTranslations} bt where bt.book_id = ${books.id} and bt.title ilike ${pattern})`,
      ),
    )
    .orderBy(desc(books.updatedAt))
    .limit(limit);
}

/** Public series card data for the admin list (cover, counts, status). */
export async function getSeriesAdminSummary(id: string) {
  const row = await db.query.series.findFirst({
    where: eq(series.id, id),
    with: { translations: true, books: { with: { book: true } } },
  });
  if (!row) return null;
  return {
    ...row,
    bookCount: row.books.length,
    publishedCount: row.books.filter((link) => link.book.publicationStatus === 'PUBLISHED').length,
  };
}
