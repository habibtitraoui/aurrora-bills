import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdmin } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { saveBook } from '@/lib/services/book-admin';
import type { PublicationStatus } from '@/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const formatTypes = z.enum(['PAPERBACK', 'HARDCOVER', 'DIGITAL_PDF', 'DIGITAL_EPUB', 'SPECIAL']);

const schema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(300),
  subtitle: z.string().max(300).optional().default(''),
  slug: z.string().max(120).optional().default(''),
  code: z.string().max(60).optional().default(''),
  authorName: z.string().max(200).optional().default('Aurora Bills'),
  categoryId: z.string().uuid().or(z.literal('')).optional().default(''),
  coverUrl: z.string().max(600).optional().default(''),
  coverOverlay: z.boolean().optional().default(true),
  shortDescription: z.string().max(2000).optional().default(''),
  fullDescription: z.string().max(60000).optional().default(''),
  themes: z.string().max(600).optional().default(''),
  sampleText: z.string().max(20000).optional().default(''),
  publicationStatus: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  publicationDate: z.string().optional().default(''),
  isFeatured: z.boolean().optional().default(false),
  isVerified: z.boolean().optional().default(false),
  originalLanguage: z.enum(['ar', 'fr', 'en']).default('ar'),
  genre: z.string().max(120).optional().default(''),
  isbn: z.string().max(40).optional().default(''),
  publisher: z.string().max(200).optional().default(''),
  pages: z.union([z.coerce.number().int().positive(), z.literal('')]).optional(),
  edition: z.string().max(120).optional().default(''),
  seriesId: z.string().uuid().or(z.literal('')).optional().default(''),
  seriesPosition: z.union([z.coerce.number().int().positive(), z.literal('')]).optional(),
  formats: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        key: z.string().optional(),
        type: formatTypes,
        label: z.string().max(120).optional().default(''),
        sku: z.string().max(60).optional().default(''),
        price: z.coerce.number().min(0).max(10_000_000),
        compareAtPrice: z.union([z.coerce.number().min(0), z.literal('')]).optional(),
        isDigital: z.boolean(),
        isAvailable: z.boolean(),
        stock: z.union([z.coerce.number().int().min(0), z.literal('')]).optional(),
        digitalFileUrl: z.string().max(600).optional().default(''),
        sortOrder: z.number().int().optional().default(0),
      }),
    )
    .min(1),
  images: z
    .array(z.object({ url: z.string().min(1).max(600), alt: z.string().max(300).optional(), cover: z.boolean().optional() }))
    .optional()
    .default([]),
  fr: z.object({ title: z.string().optional().default(''), subtitle: z.string().optional().default(''), shortDescription: z.string().optional().default(''), fullDescription: z.string().optional().default('') }),
  en: z.object({ title: z.string().optional().default(''), subtitle: z.string().optional().default(''), shortDescription: z.string().optional().default(''), fullDescription: z.string().optional().default('') }),
});

export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: 'UNAUTHORIZED' }, { status: 401 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'INVALID_JSON' }, { status: 400 });
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'INVALID_INPUT', issues: parsed.error.flatten().fieldErrors },
      { status: 422 },
    );
  }

  const data = parsed.data;
  const result = await saveBook({
    id: data.id,
    title: data.title,
    subtitle: data.subtitle,
    slug: data.slug,
    code: data.code,
    authorName: data.authorName,
    categoryId: data.categoryId || null,
    coverUrl: data.coverUrl || null,
    coverOverlay: data.coverOverlay,
    shortDescription: data.shortDescription,
    fullDescription: data.fullDescription,
    themes: data.themes
      .split(',')
      .map((theme) => theme.trim())
      .filter(Boolean),
    sampleText: data.sampleText,
    publicationStatus: data.publicationStatus as PublicationStatus,
    publicationDate: data.publicationDate || null,
    isFeatured: data.isFeatured,
    isVerified: data.isVerified,
    originalLanguage: data.originalLanguage,
    genre: data.genre,
    isbn: data.isbn,
    publisher: data.publisher,
    pages: typeof data.pages === 'number' ? data.pages : null,
    edition: data.edition,
    seriesId: data.seriesId || null,
    seriesPosition: typeof data.seriesPosition === 'number' ? data.seriesPosition : null,
    translations: [
      { locale: 'fr', ...data.fr },
      { locale: 'en', ...data.en },
    ],
    formats: data.formats.map((format, index) => ({
      id: format.id,
      type: format.type,
      label: format.label,
      sku: format.sku,
      price: format.price,
      compareAtPrice: typeof format.compareAtPrice === 'number' ? format.compareAtPrice : null,
      isDigital: format.isDigital,
      isAvailable: format.isAvailable,
      stock: typeof format.stock === 'number' ? format.stock : 0,
      digitalFileUrl: format.digitalFileUrl,
      sortOrder: format.sortOrder ?? index,
    })),
    images: data.images.map((image, index) => ({
      url: image.url,
      alt: image.alt ?? data.title,
      kind: image.cover ? 'COVER' : 'GALLERY',
      sortOrder: index,
    })),
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 422 });
  }

  await logAudit({
    adminId: admin.id,
    action: data.id ? 'book.update' : 'book.create',
    entity: 'book',
    entityId: result.id,
    metadata: { title: data.title, status: data.publicationStatus },
  });

  return NextResponse.json({ ok: true, id: result.id });
}
