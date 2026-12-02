import { and, asc, desc, eq, exists, ilike, lte, or, sql } from 'drizzle-orm';
import {
  bookFormats,
  bookImages,
  books,
  bookTranslations,
  categories,
  categoryTranslations,
  db,
  series,
  seriesBooks,
  seriesTranslations,
  type Book,
  type BookFormat,
  type BookImage,
  type BookTranslation,
  type Category,
  type CategoryTranslation,
  type FormatType,
  type Series,
  type SeriesBook,
  type SeriesStatus,
  type SeriesTranslation,
} from '@/db';
import type { Dictionary } from '@/i18n/dictionaries/ar';
import type { Locale } from '@/i18n/config';
import { firstNonEmpty, pickTranslation } from '@/lib/localize';
import { toNumber } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* Types                                                                       */
/* -------------------------------------------------------------------------- */

export type BookFull = Book & {
  translations: BookTranslation[];
  formats: BookFormat[];
  images: BookImage[];
  category: (Category & { translations: CategoryTranslation[] }) | null;
  seriesLinks: (SeriesBook & { series: Series & { translations: SeriesTranslation[] } })[];
};

export type FormatView = {
  id: string;
  type: FormatType;
  label: string;
  sku: string | null;
  price: number;
  compareAtPrice: number | null;
  isDigital: boolean;
  isAvailable: boolean;
  stock: number | null;
  reserved: number;
  /** Units that can still be ordered; null for digital formats. */
  availableQuantity: number | null;
  sortOrder: number;
};

export type SeriesRef = { id: string; slug: string; name: string; position: number };

export type BookView = {
  id: string;
  code: string;
  slug: string;
  title: string;
  subtitle: string | null;
  authorName: string;
  shortDescription: string | null;
  fullDescription: string | null;
  sampleText: string | null;
  sampleUrl: string | null;
  coverUrl: string | null;
  coverOverlay: boolean;
  originalLanguage: string;
  genre: string | null;
  publicationDate: Date | null;
  isbn: string | null;
  publisher: string | null;
  pages: number | null;
  edition: string | null;
  themes: string[];
  publicationStatus: Book['publicationStatus'];
  isFeatured: boolean;
  isVerified: boolean;
  publishedAt: Date | null;
  createdAt: Date;
  ratingAvg: number;
  ratingCount: number;
  category: { id: string; slug: string; name: string } | null;
  series: SeriesRef | null;
  formats: FormatView[];
  images: BookImage[];
  /** Lowest price among purchasable formats; null when nothing can be bought. */
  price: number | null;
  isAvailable: boolean;
};

export type SeriesView = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  coverUrl: string | null;
  status: SeriesStatus;
  publicationInfo: string | null;
  isFeatured: boolean;
  books: { position: number; book: BookView }[];
  bookCount: number;
};

export type CategoryView = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  bookCount: number;
};

/* -------------------------------------------------------------------------- */
/* Query fragments                                                             */
/* -------------------------------------------------------------------------- */

/** Literal `true` for Drizzle `with` clauses (keeps the literal type). */
const yes = true as const;

export const BOOK_WITH = {
  translations: yes,
  formats: { orderBy: [asc(bookFormats.sortOrder), asc(bookFormats.createdAt)] },
  images: { orderBy: [asc(bookImages.sortOrder), asc(bookImages.createdAt)] },
  category: { with: { translations: yes } },
  seriesLinks: {
    orderBy: [asc(seriesBooks.position)],
    with: { series: { with: { translations: yes } } },
  },
};

/** PUBLISHED, or SCHEDULED with a publication date that has passed. */
export const publishedCondition = or(
  eq(books.publicationStatus, 'PUBLISHED'),
  and(eq(books.publicationStatus, 'SCHEDULED'), lte(books.publishedAt, new Date())),
);

const seriesWithBooks = {
  translations: yes,
  books: {
    orderBy: [asc(seriesBooks.position)],
    with: {
      book: {
        with: {
          translations: yes,
          formats: { orderBy: [asc(bookFormats.sortOrder), asc(bookFormats.createdAt)] },
          images: { orderBy: [asc(bookImages.sortOrder), asc(bookImages.createdAt)] },
          category: { with: { translations: yes } },
        },
      },
    },
  },
};

/* -------------------------------------------------------------------------- */
/* View builders                                                               */
/* -------------------------------------------------------------------------- */

export function toFormatView(format: BookFormat, dict: Dictionary): FormatView {
  const stock = format.stock;
  return {
    id: format.id,
    type: format.type,
    label: format.label?.trim() || dict.formats[format.type],
    sku: format.sku,
    price: toNumber(format.price),
    compareAtPrice: format.compareAtPrice ? toNumber(format.compareAtPrice) : null,
    isDigital: format.isDigital,
    isAvailable: format.isAvailable,
    stock,
    reserved: format.reserved,
    availableQuantity: format.isDigital || stock === null ? null : Math.max(0, stock - format.reserved),
    sortOrder: format.sortOrder,
  };
}

export function canPurchase(format: FormatView): boolean {
  if (!format.isAvailable) return false;
  if (format.isDigital) return true;
  return (format.availableQuantity ?? 0) > 0;
}

export function toBookView(
  book: BookFull,
  locale: Locale,
  dict: Dictionary,
  seriesOverride?: SeriesRef | null,
): BookView {
  const translation = pickTranslation(book.translations, locale);
  const categoryTranslation = pickTranslation(book.category?.translations, locale);
  const formats = book.formats.map((format) => toFormatView(format, dict));
  const purchasable = formats.filter(canPurchase);
  const seriesLink = book.seriesLinks[0];
  const seriesTranslation = seriesLink
    ? pickTranslation(seriesLink.series.translations, locale)
    : undefined;

  const seriesRef: SeriesRef | null =
    seriesOverride !== undefined
      ? seriesOverride
      : seriesLink
        ? {
            id: seriesLink.series.id,
            slug: seriesLink.series.slug,
            name: firstNonEmpty(seriesTranslation?.name, seriesLink.series.name) ?? seriesLink.series.name,
            position: seriesLink.position,
          }
        : null;

  return {
    id: book.id,
    code: book.code,
    slug: book.slug,
    // The official title is never replaced by a translation.
    title: firstNonEmpty(book.title, translation?.title) ?? book.title,
    subtitle: firstNonEmpty(translation?.subtitle, book.subtitle),
    authorName: book.authorName,
    shortDescription: firstNonEmpty(translation?.shortDescription, book.shortDescription),
    fullDescription: firstNonEmpty(translation?.fullDescription, book.fullDescription),
    sampleText: firstNonEmpty(translation?.sampleText, book.sampleText),
    sampleUrl: book.sampleUrl,
    coverUrl: book.coverUrl,
    coverOverlay: book.coverOverlay,
    originalLanguage: book.originalLanguage,
    genre: book.genre,
    publicationDate: book.publicationDate,
    isbn: book.isbn,
    publisher: book.publisher,
    pages: book.pages,
    edition: book.edition,
    themes: book.themes ?? [],
    publicationStatus: book.publicationStatus,
    isFeatured: book.isFeatured,
    isVerified: book.isVerified,
    publishedAt: book.publishedAt,
    createdAt: book.createdAt,
    ratingAvg: toNumber(book.ratingAvg),
    ratingCount: book.ratingCount,
    category: book.category
      ? {
          id: book.category.id,
          slug: book.category.slug,
          name: firstNonEmpty(categoryTranslation?.name, book.category.name) ?? book.category.name,
        }
      : null,
    series: seriesRef,
    formats,
    images: book.images,
    price: purchasable.length ? Math.min(...purchasable.map((f) => f.price)) : null,
    isAvailable: purchasable.length > 0,
  };
}

type SeriesFull = Series & {
  translations: SeriesTranslation[];
  books: (SeriesBook & {
    book: Omit<BookFull, 'seriesLinks'>;
  })[];
};

function toSeriesView(row: SeriesFull, locale: Locale, dict: Dictionary): SeriesView {
  const translation = pickTranslation(row.translations, locale);
  const name = firstNonEmpty(translation?.name, row.name) ?? row.name;

  const booksInOrder = row.books
    .filter((link) => isPublished(link.book))
    .map((link) => ({
      position: link.position,
      book: toBookView(
        { ...link.book, seriesLinks: [] },
        locale,
        dict,
        { id: row.id, slug: row.slug, name, position: link.position },
      ),
    }));

  return {
    id: row.id,
    slug: row.slug,
    name,
    description: firstNonEmpty(translation?.description, row.description),
    coverUrl: row.coverUrl,
    status: row.status,
    publicationInfo: firstNonEmpty(translation?.publicationInfo, row.publicationInfo),
    isFeatured: row.isFeatured,
    books: booksInOrder,
    bookCount: booksInOrder.length,
  };
}

function isPublished(book: Pick<Book, 'publicationStatus' | 'publishedAt'>): boolean {
  if (book.publicationStatus === 'PUBLISHED') return true;
  return (
    book.publicationStatus === 'SCHEDULED' &&
    !!book.publishedAt &&
    book.publishedAt.getTime() <= Date.now()
  );
}

/* -------------------------------------------------------------------------- */
/* Books                                                                       */
/* -------------------------------------------------------------------------- */

export type BookListFilters = {
  q?: string;
  category?: string;
  series?: string;
  language?: string;
  format?: string;
  available?: boolean;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'title';
  page?: number;
  pageSize?: number;
};

export async function listBooks(
  filters: BookListFilters,
  locale: Locale,
  dict: Dictionary,
): Promise<{ items: BookView[]; total: number; page: number; pageSize: number; totalPages: number }> {
  const conditions = [publishedCondition];

  if (filters.q?.trim()) {
    const pattern = `%${filters.q.trim().replace(/[%_\\]/g, '\\$&')}%`;
    conditions.push(
      or(
        ilike(books.title, pattern),
        ilike(books.subtitle, pattern),
        ilike(books.authorName, pattern),
        exists(
          db
            .select({ one: sql`1` })
            .from(bookTranslations)
            .where(
              and(
                eq(bookTranslations.bookId, books.id),
                or(ilike(bookTranslations.title, pattern), ilike(bookTranslations.subtitle, pattern)),
              ),
            ),
        ),
      ),
    );
  }

  if (filters.category) {
    conditions.push(
      exists(
        db
          .select({ one: sql`1` })
          .from(categories)
          .where(and(eq(categories.id, books.categoryId), eq(categories.slug, filters.category))),
      ),
    );
  }

  if (filters.series) {
    conditions.push(
      exists(
        db
          .select({ one: sql`1` })
          .from(seriesBooks)
          .innerJoin(series, eq(series.id, seriesBooks.seriesId))
          .where(and(eq(seriesBooks.bookId, books.id), eq(series.slug, filters.series))),
      ),
    );
  }

  if (filters.language) {
    conditions.push(eq(books.originalLanguage, filters.language));
  }

  if (filters.format) {
    conditions.push(
      exists(
        db
          .select({ one: sql`1` })
          .from(bookFormats)
          .where(
            and(
              eq(bookFormats.bookId, books.id),
              eq(bookFormats.type, filters.format as FormatType),
              eq(bookFormats.isAvailable, true),
            ),
          ),
      ),
    );
  }

  if (filters.available) {
    conditions.push(
      exists(
        db
          .select({ one: sql`1` })
          .from(bookFormats)
          .where(
            and(
              eq(bookFormats.bookId, books.id),
              eq(bookFormats.isAvailable, true),
              or(eq(bookFormats.isDigital, true), sql`${bookFormats.stock} - ${bookFormats.reserved} > 0`),
            ),
          ),
      ),
    );
  }

  const rows = await db.query.books.findMany({
    where: and(...conditions),
    with: BOOK_WITH,
    limit: 500,
  });

  const views = rows.map((book) => toBookView(book as BookFull, locale, dict));

  const sort = filters.sort ?? 'newest';
  views.sort((a, b) => {
    if (sort === 'price_asc') return (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER);
    if (sort === 'price_desc') return (b.price ?? -1) - (a.price ?? -1);
    if (sort === 'title') return a.title.localeCompare(b.title, locale);
    const dateA = (a.publicationDate ?? a.publishedAt ?? a.createdAt).getTime();
    const dateB = (b.publicationDate ?? b.publishedAt ?? b.createdAt).getTime();
    return dateB - dateA;
  });

  const pageSize = Math.min(Math.max(filters.pageSize ?? 12, 1), 48);
  const total = views.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);
  const items = views.slice((page - 1) * pageSize, page * pageSize);

  return { items, total, page, pageSize, totalPages };
}

export async function getBookBySlug(
  slug: string,
  locale: Locale,
  dict: Dictionary,
): Promise<BookView | null> {
  const book = await db.query.books.findFirst({
    where: and(eq(books.slug, slug), publishedCondition),
    with: BOOK_WITH,
  });
  return book ? toBookView(book as BookFull, locale, dict) : null;
}

export async function getFeaturedBooks(
  locale: Locale,
  dict: Dictionary,
  limit = 4,
): Promise<BookView[]> {
  const featured = await db.query.books.findMany({
    where: and(publishedCondition, eq(books.isFeatured, true)),
    with: BOOK_WITH,
    orderBy: [desc(books.publishedAt), desc(books.createdAt)],
    limit,
  });

  if (featured.length >= limit) {
    return featured.map((book) => toBookView(book as BookFull, locale, dict));
  }

  const fallback = await db.query.books.findMany({
    where: publishedCondition,
    with: BOOK_WITH,
    orderBy: [desc(books.publishedAt), desc(books.createdAt)],
    limit: limit + featured.length,
  });

  const seen = new Set(featured.map((book) => book.id));
  const combined = [...featured];
  for (const book of fallback) {
    if (combined.length >= limit) break;
    if (!seen.has(book.id)) combined.push(book);
  }
  return combined.map((book) => toBookView(book as BookFull, locale, dict));
}

export async function getNewReleases(
  locale: Locale,
  dict: Dictionary,
  limit = 8,
): Promise<BookView[]> {
  const rows = await db.query.books.findMany({
    where: publishedCondition,
    with: BOOK_WITH,
    orderBy: [desc(books.publicationDate), desc(books.publishedAt), desc(books.createdAt)],
    limit,
  });
  return rows.map((book) => toBookView(book as BookFull, locale, dict));
}

/** Other books from the same series, then the same category, then anything else. */
export async function getRelatedBooks(
  book: BookView,
  locale: Locale,
  dict: Dictionary,
  limit = 4,
): Promise<{ book: BookView; reason: 'series' | 'category' | 'author' }[]> {
  const rows = await db.query.books.findMany({
    where: publishedCondition,
    with: BOOK_WITH,
    limit: 200,
  });
  const others = rows
    .filter((row) => row.id !== book.id)
    .map((row) => toBookView(row as BookFull, locale, dict));

  const result: { book: BookView; reason: 'series' | 'category' | 'author' }[] = [];
  const push = (candidate: BookView, reason: 'series' | 'category' | 'author') => {
    if (result.length >= limit) return;
    if (result.some((entry) => entry.book.id === candidate.id)) return;
    result.push({ book: candidate, reason });
  };

  if (book.series) {
    others
      .filter((other) => other.series?.id === book.series?.id)
      .sort((a, b) => (a.series?.position ?? 0) - (b.series?.position ?? 0))
      .forEach((other) => push(other, 'series'));
  }
  if (book.category) {
    others
      .filter((other) => other.category?.id === book.category?.id)
      .forEach((other) => push(other, 'category'));
  }
  others.forEach((other) => push(other, 'author'));

  return result;
}

export async function getPublishedBookSlugs(): Promise<{ slug: string; updatedAt: Date }[]> {
  return db
    .select({ slug: books.slug, updatedAt: books.updatedAt })
    .from(books)
    .where(publishedCondition);
}

/** Distinct original languages present in the published catalog. */
export async function getCatalogLanguages(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ language: books.originalLanguage })
    .from(books)
    .where(publishedCondition);
  return rows.map((row) => row.language);
}

/* -------------------------------------------------------------------------- */
/* Series                                                                      */
/* -------------------------------------------------------------------------- */

export async function getSeriesList(locale: Locale, dict: Dictionary): Promise<SeriesView[]> {
  const rows = await db.query.series.findMany({
    with: seriesWithBooks,
    orderBy: [asc(series.sortOrder), asc(series.name)],
  });
  return rows.map((row) => toSeriesView(row as unknown as SeriesFull, locale, dict));
}

export async function getSeriesBySlug(
  slug: string,
  locale: Locale,
  dict: Dictionary,
): Promise<SeriesView | null> {
  const row = await db.query.series.findFirst({
    where: eq(series.slug, slug),
    with: seriesWithBooks,
  });
  return row ? toSeriesView(row as unknown as SeriesFull, locale, dict) : null;
}

export async function getFeaturedSeries(
  locale: Locale,
  dict: Dictionary,
  limit = 2,
): Promise<SeriesView[]> {
  const all = await getSeriesList(locale, dict);
  const featured = all.filter((item) => item.isFeatured);
  const rest = all.filter((item) => !item.isFeatured);
  return [...featured, ...rest].slice(0, limit);
}

export async function getSeriesSlugs(): Promise<{ slug: string; updatedAt: Date }[]> {
  return db.select({ slug: series.slug, updatedAt: series.updatedAt }).from(series);
}

/* -------------------------------------------------------------------------- */
/* Categories                                                                  */
/* -------------------------------------------------------------------------- */

export async function getCategories(locale: Locale, onlyActive = true): Promise<CategoryView[]> {
  const rows = await db.query.categories.findMany({
    where: onlyActive ? eq(categories.isActive, true) : undefined,
    with: { translations: yes },
    orderBy: [asc(categories.sortOrder), asc(categories.name)],
  });

  const counts = await db
    .select({ categoryId: books.categoryId, count: sql<number>`count(*)::int` })
    .from(books)
    .where(publishedCondition)
    .groupBy(books.categoryId);

  const countMap = new Map(counts.map((row) => [row.categoryId, row.count]));

  return rows.map((row) => {
    const translation = pickTranslation(row.translations, locale);
    return {
      id: row.id,
      slug: row.slug,
      name: firstNonEmpty(translation?.name, row.name) ?? row.name,
      description: firstNonEmpty(translation?.description, row.description),
      bookCount: countMap.get(row.id) ?? 0,
    };
  });
}
