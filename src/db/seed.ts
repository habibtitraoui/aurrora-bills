import 'dotenv/config';
import { count, eq } from 'drizzle-orm';
import { hashPassword } from '../lib/password';
import { wilayas } from '../lib/algeria';
import {
  adminUsers,
  announcements,
  announcementTranslations,
  bookFormats,
  books,
  categories,
  categoryTranslations,
  db,
  deliveryZones,
  inventoryMovements,
  pool,
  series,
  seriesBooks,
} from './index';

/**
 * Idempotent seed. It creates the initial administrator, the catalog skeleton
 * (categories, the Bloodfire series and its titles as UNVERIFIED DRAFTS), a
 * clearly labelled demo book, provisional delivery zones and sample posts.
 *
 * Nothing here publishes unverified details about the author's real books.
 */

const log = (message: string) => console.log(`[seed] ${message}`);

/* -------------------------------------------------------------------------- */
/* Administrator                                                               */
/* -------------------------------------------------------------------------- */

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@aurorabills.dz').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'AuroraBills!2026';
  const name = process.env.ADMIN_NAME || 'Aurora Bills';

  const [existing] = await db.select().from(adminUsers).where(eq(adminUsers.email, email)).limit(1);
  if (existing) {
    log(`administrator ${email} already exists (password unchanged)`);
    return;
  }

  await db.insert(adminUsers).values({
    email,
    name,
    passwordHash: hashPassword(password),
    role: 'OWNER',
  });
  log(`created administrator ${email}`);
  if (!process.env.ADMIN_PASSWORD) {
    log('using the default development password — change it before deploying');
  }
}

/* -------------------------------------------------------------------------- */
/* Categories                                                                  */
/* -------------------------------------------------------------------------- */

const CATEGORIES: { slug: string; ar: string; fr: string; en: string }[] = [
  { slug: 'fantasy', ar: 'فانتازيا', fr: 'Fantasy', en: 'Fantasy' },
  { slug: 'dark-fantasy', ar: 'فانتازيا مظلمة', fr: 'Fantasy sombre', en: 'Dark Fantasy' },
  { slug: 'romance', ar: 'رومانسي', fr: 'Romance', en: 'Romance' },
  { slug: 'thriller', ar: 'إثارة وتشويق', fr: 'Thriller', en: 'Thriller' },
  { slug: 'mystery', ar: 'غموض', fr: 'Mystère', en: 'Mystery' },
  { slug: 'fiction', ar: 'رواية', fr: 'Fiction', en: 'Fiction' },
  { slug: 'literary-series', ar: 'سلاسل أدبية', fr: 'Séries littéraires', en: 'Literary Series' },
  { slug: 'other', ar: 'أخرى', fr: 'Autre', en: 'Other' },
];

async function seedCategories() {
  for (const [index, category] of CATEGORIES.entries()) {
    const [existing] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, category.slug))
      .limit(1);

    if (existing) continue;

    const [created] = await db
      .insert(categories)
      .values({ slug: category.slug, name: category.ar, sortOrder: index + 1 })
      .returning({ id: categories.id });

    await db.insert(categoryTranslations).values([
      { categoryId: created.id, locale: 'fr', name: category.fr },
      { categoryId: created.id, locale: 'en', name: category.en },
    ]);
  }
  log(`categories ready (${CATEGORIES.length})`);
}

/* -------------------------------------------------------------------------- */
/* Books                                                                       */
/* -------------------------------------------------------------------------- */

type BookSeed = {
  code: string;
  slug: string;
  title: string;
  coverUrl: string;
  seriesSlug?: string;
  position?: number;
  published: boolean;
  featured?: boolean;
  shortDescription?: string;
  fullDescription?: string;
  categorySlug?: string;
  price?: string;
  stock?: number;
};

const BOOKS: BookSeed[] = [
  {
    code: 'AB-BK-0001',
    slug: 'tiryak-al-intiqam',
    title: 'ترياق الانتقام',
    coverUrl: '/images/cover-tiryak.jpg',
    seriesSlug: 'bloodfire',
    position: 1,
    published: false,
  },
  {
    code: 'AB-BK-0002',
    slug: 'laanat-yanfumit',
    title: 'لعنة يانفوميت',
    coverUrl: '/images/cover-yanfumit.jpg',
    seriesSlug: 'bloodfire',
    position: 2,
    published: false,
  },
  {
    code: 'AB-BK-0003',
    slug: 'fitnat-al-zamharir',
    title: 'فتنة الزمهرير',
    coverUrl: '/images/cover-zamharir.jpg',
    seriesSlug: 'bloodfire',
    position: 3,
    published: false,
  },
  {
    code: 'AB-BK-0004',
    slug: 'california-street-6114',
    title: 'California Street 6114',
    coverUrl: '/images/cover-california.jpg',
    published: false,
  },
  {
    code: 'AB-DEMO-001',
    slug: 'demo-book',
    title: 'كتاب تجريبي — للعرض فقط',
    coverUrl: '/images/cover-demo.jpg',
    published: true,
    featured: true,
    categorySlug: 'other',
    price: '1200.00',
    stock: 10,
    shortDescription:
      'عنصر تجريبي لاختبار السلة وإتمام الطلب. احذفه من لوحة التحكم قبل الإطلاق.',
    fullDescription:
      'هذا كتاب تجريبي أُنشئ تلقائياً ليتيح تجربة المتجر: إضافته إلى السلة، حساب رسوم التوصيل، وإتمام طلب تجريبي.\n\n- لا يمثّل عملاً حقيقياً للكاتبة.\n- يمكن حذفه في أي وقت من **لوحة التحكم ← الكتب**.',
  },
];

async function seedBooks() {
  // The Bloodfire series.
  const [existingSeries] = await db
    .select()
    .from(series)
    .where(eq(series.slug, 'bloodfire'))
    .limit(1);

  let seriesId = existingSeries?.id;
  if (!seriesId) {
    const [created] = await db
      .insert(series)
      .values({
        slug: 'bloodfire',
        name: 'سلسلة النيران الدموية',
        description:
          'سلسلة فانتازيا مظلمة تمتد عبر ثلاثة كتب. تفاصيل النشر والوصف الكامل قيد التحديث من الكاتبة.',
        coverUrl: '/images/series-bloodfire.jpg',
        status: 'ONGOING',
        isFeatured: true,
        sortOrder: 1,
      })
      .returning({ id: series.id });
    seriesId = created.id;
    log('created series "سلسلة النيران الدموية"');
  }

  const categoryIds = new Map(
    (await db.select({ id: categories.id, slug: categories.slug }).from(categories)).map((row) => [
      row.slug,
      row.id,
    ]),
  );

  for (const seed of BOOKS) {
    const [existing] = await db
      .select({ id: books.id })
      .from(books)
      .where(eq(books.slug, seed.slug))
      .limit(1);

    if (existing) continue;

    const [book] = await db
      .insert(books)
      .values({
        code: seed.code,
        slug: seed.slug,
        title: seed.title,
        authorName: 'Aurora Bills',
        originalLanguage: 'ar',
        categoryId: seed.categorySlug ? (categoryIds.get(seed.categorySlug) ?? null) : null,
        shortDescription: seed.shortDescription ?? null,
        fullDescription: seed.fullDescription ?? null,
        publicationStatus: seed.published ? 'PUBLISHED' : 'DRAFT',
        publishedAt: seed.published ? new Date() : null,
        isFeatured: seed.featured ?? false,
        // Real titles stay unverified until the owner confirms the details.
        isVerified: false,
        coverUrl: seed.coverUrl,
        coverOverlay: true,
      })
      .returning({ id: books.id });

    const [format] = await db
      .insert(bookFormats)
      .values({
        bookId: book.id,
        type: 'PAPERBACK',
        sku: `${seed.code}-PB`,
        price: seed.price ?? '0.00',
        stock: seed.stock ?? 0,
        isAvailable: seed.published,
        sortOrder: 1,
      })
      .returning({ id: bookFormats.id });

    if (seed.stock) {
      await db.insert(inventoryMovements).values({
        bookFormatId: format.id,
        quantity: seed.stock,
        type: 'INITIAL',
        reason: 'مخزون أولي (بيانات تجريبية)',
      });
    }

    if (seed.seriesSlug && seriesId && seed.position) {
      await db.insert(seriesBooks).values({
        seriesId,
        bookId: book.id,
        position: seed.position,
      });
    }

    log(`created book "${seed.title}" (${seed.published ? 'published' : 'draft, unverified'})`);
  }
}

/* -------------------------------------------------------------------------- */
/* Delivery zones                                                              */
/* -------------------------------------------------------------------------- */

const FAR_SOUTH = new Set(['01', '11', '33', '37', '50', '53', '54', '56']);
const INTERIOR = new Set([
  '03', '05', '07', '08', '12', '14', '17', '19', '20', '22', '28', '29', '32', '34', '38', '40', '41', '45', '47', '51', '52', '55', '57', '58',
]);

function zoneFees(code: string): { home: string; desk: string; days: string } {
  if (code === '16') return { home: '500.00', desk: '300.00', days: '1-2' };
  if (FAR_SOUTH.has(code)) return { home: '1500.00', desk: '900.00', days: '5-7' };
  if (INTERIOR.has(code)) return { home: '900.00', desk: '500.00', days: '3-4' };
  return { home: '700.00', desk: '400.00', days: '2-3' };
}

async function seedDeliveryZones() {
  const [{ total }] = await db.select({ total: count() }).from(deliveryZones);
  if (total > 0) {
    log(`delivery zones already configured (${total})`);
    return;
  }

  await db.insert(deliveryZones).values(
    wilayas.map((wilaya, index) => {
      const fees = zoneFees(wilaya.code);
      return {
        code: wilaya.code,
        nameAr: wilaya.ar,
        nameFr: wilaya.fr,
        nameEn: wilaya.en,
        homeFee: fees.home,
        deskFee: fees.desk,
        estimatedDays: fees.days,
        isActive: true,
        sortOrder: index + 1,
      };
    }),
  );
  log('created 58 delivery zones with PROVISIONAL fees — review them in Settings');
}

/* -------------------------------------------------------------------------- */
/* Sample announcements                                                        */
/* -------------------------------------------------------------------------- */

async function seedAnnouncements() {
  const [{ total }] = await db.select({ total: count() }).from(announcements);
  if (total > 0) {
    log(`announcements already present (${total})`);
    return;
  }

  const [welcome] = await db
    .insert(announcements)
    .values({
      slug: 'welcome-to-aurora-bills',
      type: 'NEWS',
      status: 'PUBLISHED',
      publishedAt: new Date(),
      isFeatured: true,
      title: 'مرحبًا بكم في الموقع الرسمي لـ Aurora Bills',
      excerpt: 'مساحة جديدة تجمع سيرة الكاتبة وأعمالها ومتجر كتبها.',
      content:
        'أهلاً بكم في الموقع الرسمي للكاتبة **Aurora Bills**.\n\nيجمع هذا الموقع بين مساحة أدبية للتعرّف على الكاتبة وأعمالها، ومتجر يتيح للقرّاء اقتناء الكتب وطلبها مباشرة.\n\n- تصفّحوا الكتب والسلاسل الأدبية.\n- اقرؤوا آخر الأخبار والفعاليات.\n- شاركونا آراءكم في الكتب التي قرأتموها.',
      coverUrl: '/images/news-welcome.jpg',
    })
    .returning({ id: announcements.id });

  await db.insert(announcementTranslations).values([
    {
      announcementId: welcome.id,
      locale: 'fr',
      title: 'Bienvenue sur le site officiel d’Aurora Bills',
      excerpt: 'Un nouvel espace qui réunit la biographie de l’autrice, ses œuvres et sa librairie.',
      content:
        'Bienvenue sur le site officiel de l’autrice **Aurora Bills**.\n\nCe site réunit un espace littéraire pour découvrir l’autrice et ses œuvres, ainsi qu’une librairie permettant de commander ses livres directement.',
    },
    {
      announcementId: welcome.id,
      locale: 'en',
      title: 'Welcome to the official Aurora Bills website',
      excerpt: 'A new space bringing together the author’s biography, works and bookstore.',
      content:
        'Welcome to the official website of **Aurora Bills**.\n\nThis site brings together a literary space where you can discover the author and her works, and a bookstore where you can order her books directly.',
    },
  ]);

  await db.insert(announcements).values([
    {
      slug: 'sample-book-fair',
      type: 'EXHIBITION',
      status: 'DRAFT',
      title: 'نموذج إعلان — معرض كتاب',
      excerpt: 'نموذج جاهز للتعديل: أضف التاريخ والمكان ثم انشره.',
      content:
        'هذا نموذج إعلان عن فعالية. عدّل العنوان والتاريخ والمكان والمحتوى من لوحة التحكم، ثم غيّر الحالة إلى **منشور**.',
      coverUrl: '/images/news-event.jpg',
    },
    {
      slug: 'sample-writing-update',
      type: 'WRITING',
      status: 'DRAFT',
      title: 'نموذج — تحديثات الكتابة',
      excerpt: 'نموذج منشور لمشاركة أخبار الكتابة والمشاريع القادمة.',
      content:
        'هذا نموذج منشور لتحديثات الكتابة. استبدله بخبر حقيقي من لوحة التحكم.',
      coverUrl: '/images/author-artwork.jpg',
    },
  ]);

  log('created 1 published welcome post and 2 sample drafts');
}

/* -------------------------------------------------------------------------- */

async function main() {
  await seedAdmin();
  await seedCategories();
  await seedBooks();
  await seedDeliveryZones();
  await seedAnnouncements();
  log('done');
}

main()
  .catch((error) => {
    console.error('[seed] failed', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });

