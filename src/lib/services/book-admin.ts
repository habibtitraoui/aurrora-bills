import { and, asc, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import {
  bookFormats,
  bookImages,
  books,
  bookTranslations,
  categories,
  db,
  seriesBooks,
  type Book,
  type BookFormat,
  type BookImage,
  type BookTranslation,
  type FormatType,
  type PublicationStatus,
} from '@/db';
import { slugify } from '@/lib/utils';

export type AdminBookFilters = {
  q?: string;
  status?: string;
  categoryId?: string;
  page?: number;
  pageSize?: number;
};

export type AdminBookRow = Book & {
  formats: BookFormat[];
  categoryName: string | null;
  availableUnits: number;
};

export async function listBooksForAdmin(filters: AdminBookFilters) {
  const conditions = [];
  if (filters.q?.trim()) {
    const pattern = `%${filters.q.trim().replace(/[%_\\]/g, '\\$&')}%`;
    conditions.push(or(ilike(books.title, pattern), ilike(books.code, pattern), ilike(books.authorName, pattern)));
  }
  if (filters.status && filters.status !== 'ALL') {
    conditions.push(eq(books.publicationStatus, filters.status as PublicationStatus));
  }
  if (filters.categoryId) {
    conditions.push(eq(books.categoryId, filters.categoryId));
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const pageSize = Math.min(Math.max(filters.pageSize ?? 20, 1), 100);
  const [totals] = await db.select({ total: count() }).from(books).where(where);
  const total = Number(totals?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);

  const rows = await db.query.books.findMany({
    where,
    with: {
      formats: { orderBy: [asc(bookFormats.sortOrder)] },
      category: { columns: { name: true } },
    },
    orderBy: [desc(books.updatedAt)],
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });

  const items: AdminBookRow[] = rows.map((book) => ({
    ...book,
    categoryName: book.category?.name ?? null,
    availableUnits: book.formats
      .filter((format) => !format.isDigital)
      .reduce((sum, format) => sum + Math.max(0, (format.stock ?? 0) - format.reserved), 0),
  }));

  return { items, total, page, pageSize, totalPages };
}

export type AdminBookDetail = Book & {
  translations: BookTranslation[];
  formats: BookFormat[];
  images: BookImage[];
  seriesLinks: { seriesId: string; position: number; seriesName: string }[];
};

export async function getBookForAdmin(id: string): Promise<AdminBookDetail | null> {
  const book = await db.query.books.findFirst({
    where: eq(books.id, id),
    with: {
      translations: true,
      formats: { orderBy: [asc(bookFormats.sortOrder)] },
      images: { orderBy: [asc(bookImages.sortOrder)] },
    },
  });
  if (!book) return null;

  const links = await db.execute<{ series_id: string; position: number; name: string }>(sql`
    select sb.series_id, sb.position, s.name
    from series_books sb
    join book_series s on s.id = sb.series_id
    where sb.book_id = ${id}
    order by sb.position
  `);

  return {
    ...book,
    seriesLinks: links.rows.map((row) => ({
      seriesId: row.series_id,
      position: Number(row.position),
      seriesName: row.name,
    })),
  };
}

/** Suggests a unique slug (used by the admin form when the field is empty). */
export async function suggestBookSlug(source: string, excludeId?: string): Promise<string> {
  const base = slugify(source) || `book-${Date.now().toString(36)}`;
  let candidate = base;
  for (let attempt = 2; attempt < 50; attempt += 1) {
    const [row] = await db
      .select({ id: books.id })
      .from(books)
      .where(eq(books.slug, candidate))
      .limit(1);
    if (!row || row.id === excludeId) return candidate;
    candidate = `${base}-${attempt}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function getCategoryOptions() {
  return db.select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.sortOrder));
}

export async function getSeriesOptions() {
  const rows = await db.execute<{ id: string; name: string }>(sql`select id, name from book_series order by sort_order, name`);
  return rows.rows;
}

export async function isBookReferencedByOrders(bookId: string): Promise<boolean> {
  const result = await db.execute<{ total: number }>(sql`
    select count(*)::int as total from order_items where book_id = ${bookId}
  `);
  return Number(result.rows[0]?.total ?? 0) > 0;
}

export type BookFormInput = {
  id?: string;
  title: string;
  subtitle?: string | null;
  slug?: string | null;
  code?: string | null;
  authorName: string;
  categoryId?: string | null;
  coverUrl?: string | null;
  coverOverlay: boolean;
  shortDescription?: string | null;
  fullDescription?: string | null;
  themes: string[];
  sampleText?: string | null;
  publicationStatus: PublicationStatus;
  publicationDate?: string | null;
  isFeatured: boolean;
  isVerified: boolean;
  originalLanguage: string;
  genre?: string | null;
  isbn?: string | null;
  publisher?: string | null;
  pages?: number | null;
  edition?: string | null;
  seriesId?: string | null;
  seriesPosition?: number | null;
  translations: { locale: 'fr' | 'en'; title?: string | null; subtitle?: string | null; shortDescription?: string | null; fullDescription?: string | null }[];
  formats: {
    id?: string;
    type: FormatType;
    label?: string | null;
    sku?: string | null;
    price: number;
    compareAtPrice?: number | null;
    isDigital: boolean;
    isAvailable: boolean;
    stock?: number | null;
    digitalFileUrl?: string | null;
    sortOrder: number;
  }[];
  images: { url: string; alt?: string | null; kind?: 'COVER' | 'GALLERY' | 'PROMO' | 'SAMPLE'; sortOrder: number }[];
};

/** Creates or updates a book together with its formats, images, translations and series link. */
export async function saveBook(input: BookFormInput): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!input.title.trim()) return { ok: false, error: 'TITLE_REQUIRED' };
  if (input.formats.length === 0) return { ok: false, error: 'FORMAT_REQUIRED' };

  return db.transaction(async (tx) => {
    const slug = input.slug?.trim() || (await suggestBookSlug(input.title, input.id));

    const values = {
      title: input.title.trim(),
      subtitle: input.subtitle?.trim() || null,
      slug,
      code: input.code?.trim() || `AB-${Date.now().toString(36).toUpperCase()}`, 
      authorName: input.authorName.trim() || 'Aurora Bills',
      categoryId: input.categoryId || null,
      coverUrl: input.coverUrl || null,
      coverOverlay: input.coverOverlay,
      shortDescription: input.shortDescription?.trim() || null,
      fullDescription: input.fullDescription?.trim() || null,
      themes: input.themes,
      sampleText: input.sampleText?.trim() || null,
      publicationStatus: input.publicationStatus,
      publishedAt:
        input.publicationStatus === 'PUBLISHED' || input.publicationStatus === 'SCHEDULED'
          ? new Date()
          : null,
      publicationDate: input.publicationDate ? new Date(input.publicationDate) : null,
      isFeatured: input.isFeatured,
      isVerified: input.isVerified,
      originalLanguage: input.originalLanguage || 'ar',
      genre: input.genre?.trim() || null,
      isbn: input.isbn?.trim() || null,
      publisher: input.publisher?.trim() || null,
      pages: input.pages ?? null,
      edition: input.edition?.trim() || null,
    };

    let bookId = input.id;

    if (bookId) {
      await tx.update(books).set(values).where(eq(books.id, bookId));
    } else {
      const [created] = await tx.insert(books).values(values).returning({ id: books.id });
      bookId = created.id;
    }

    // Formats: upsert in place. A row without an id is matched against the
    // existing formats by SKU (or type when it has no SKU) so that a client that
    // omits ids cannot create duplicate rows for the same edition.
    const existing = await tx
      .select({ id: bookFormats.id, sku: bookFormats.sku, type: bookFormats.type })
      .from(bookFormats)
      .where(eq(bookFormats.bookId, bookId as string));
    const keptIds: string[] = [];
    for (const format of input.formats) {
      const match =
        !format.id &&
        existing.find((row) =>
          format.sku?.trim()
            ? row.sku !== null && row.sku.toLowerCase() === format.sku.trim().toLowerCase()
            : row.type === format.type,
        );
      if (match) format.id = match.id;
    }

    for (const format of input.formats) {
      const formatValues = {
        bookId: bookId as string,
        type: format.type,
        label: format.label?.trim() || null,
        sku: format.sku?.trim() || null,
        price: format.price.toFixed(2),
        compareAtPrice: format.compareAtPrice ? format.compareAtPrice.toFixed(2) : null,
        isDigital: format.isDigital,
        isAvailable: format.isAvailable,
        stock: format.isDigital ? null : (format.stock ?? 0),
        fileUrl: format.isDigital ? format.digitalFileUrl || null : null,
        sortOrder: format.sortOrder,
      };

      if (format.id) {
        await tx.update(bookFormats).set(formatValues).where(eq(bookFormats.id, format.id));
        keptIds.push(format.id);
      } else {
        const [created] = await tx.insert(bookFormats).values(formatValues).returning({ id: bookFormats.id });
        keptIds.push(created.id);
      }
    }

    for (const row of existing) {
      if (!keptIds.includes(row.id)) {
        const formatUsage = await tx.execute<{ total: number }>(sql`
          select count(*)::int as total from order_items where book_format_id = ${row.id}
        `);
        const inOrders = formatUsage.rows[0];
        if (Number(inOrders?.total ?? 0) === 0) {
          await tx.delete(bookFormats).where(eq(bookFormats.id, row.id));
        } else {
          await tx.update(bookFormats).set({ isAvailable: false }).where(eq(bookFormats.id, row.id));
        }
      }
    }

    // Images
    await tx.delete(bookImages).where(eq(bookImages.bookId, bookId as string));
    if (input.images.length > 0) {
      await tx.insert(bookImages).values(
        input.images.map((image, index) => ({
          bookId: bookId as string,
          url: image.url,
          alt: image.alt || input.title,
          kind: image.kind ?? 'GALLERY',
          sortOrder: image.sortOrder ?? index,
        })),
      );
    }

    // Translations
    for (const translation of input.translations) {
      await tx
        .delete(bookTranslations)
        .where(and(eq(bookTranslations.bookId, bookId as string), eq(bookTranslations.locale, translation.locale)));
      const hasContent = [translation.title, translation.subtitle, translation.shortDescription, translation.fullDescription].some(
        (value) => value && value.trim().length > 0,
      );
      if (hasContent) {
        await tx.insert(bookTranslations).values({
          bookId: bookId as string,
          locale: translation.locale,
          title: translation.title?.trim() || null,
          subtitle: translation.subtitle?.trim() || null,
          shortDescription: translation.shortDescription?.trim() || null,
          fullDescription: translation.fullDescription?.trim() || null,
        });
      }
    }

    // Series link
    await tx.delete(seriesBooks).where(eq(seriesBooks.bookId, bookId as string));
    if (input.seriesId && input.seriesPosition) {
      await tx.insert(seriesBooks).values({
        seriesId: input.seriesId,
        bookId: bookId as string,
        position: input.seriesPosition,
      });
    }

    return { ok: true as const, id: bookId as string };
  });
}

/** Archives instead of deleting when orders reference the book. */
export async function archiveBook(id: string): Promise<{ ok: boolean; error?: string }> {
  const referenced = await isBookReferencedByOrders(id);
  if (referenced) {
    await db.update(books).set({ publicationStatus: 'ARCHIVED' }).where(eq(books.id, id));
    return { ok: true };
  }
  await db.delete(books).where(eq(books.id, id));
  return { ok: true };
}
