import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

/* -------------------------------------------------------------------------- */
/* Enums                                                                       */
/* -------------------------------------------------------------------------- */

export const adminRoleEnum = pgEnum('admin_role', ['OWNER', 'MANAGER', 'EDITOR']);

export const publicationStatusEnum = pgEnum('publication_status', [
  'DRAFT',
  'SCHEDULED',
  'PUBLISHED',
  'ARCHIVED',
]);

export const seriesStatusEnum = pgEnum('series_status', [
  'ONGOING',
  'COMPLETED',
  'PLANNED',
  'HIATUS',
]);

export const formatTypeEnum = pgEnum('format_type', [
  'PAPERBACK',
  'HARDCOVER',
  'DIGITAL_PDF',
  'DIGITAL_EPUB',
  'SPECIAL',
]);

export const bookImageKindEnum = pgEnum('book_image_kind', [
  'COVER',
  'GALLERY',
  'PROMO',
  'SAMPLE',
]);

export const orderStatusEnum = pgEnum('order_status', [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
]);

export const paymentStatusEnum = pgEnum('payment_status', [
  'PENDING',
  'AWAITING_TRANSFER',
  'PARTIALLY_PAID',
  'PAID',
  'FAILED',
  'REFUNDED',
]);

export const paymentMethodEnum = pgEnum('payment_method', [
  'CASH_ON_DELIVERY',
  'BANK_TRANSFER',
  'POSTAL_TRANSFER',
]);

export const deliveryStatusEnum = pgEnum('delivery_status', [
  'PENDING',
  'READY',
  'SHIPPED',
  'DELIVERED',
  'RETURNED',
]);

export const inventoryMovementTypeEnum = pgEnum('inventory_movement_type', [
  'INITIAL',
  'RESTOCK',
  'RESERVE',
  'RELEASE',
  'DEDUCT',
  'DAMAGE',
  'RETURN',
  'ADJUSTMENT',
]);

export const reviewStatusEnum = pgEnum('review_status', [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'HIDDEN',
]);

export const announcementStatusEnum = pgEnum('announcement_status', [
  'DRAFT',
  'SCHEDULED',
  'PUBLISHED',
]);

export const announcementTypeEnum = pgEnum('announcement_type', [
  'RELEASE',
  'EXHIBITION',
  'SIGNING',
  'NEWS',
  'WRITING',
  'PROJECT',
  'CAMPAIGN',
]);

export const discountTypeEnum = pgEnum('discount_type', ['PERCENTAGE', 'FIXED']);

export const messageStatusEnum = pgEnum('message_status', ['NEW', 'READ', 'REPLIED']);

/* -------------------------------------------------------------------------- */
/* Administrators & sessions                                                   */
/* -------------------------------------------------------------------------- */

export const adminUsers = pgTable('admin_users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: adminRoleEnum('role').notNull().default('OWNER'),
  isActive: boolean('is_active').notNull().default(true),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const adminSessions = pgTable(
  'admin_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    adminUserId: uuid('admin_user_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('admin_sessions_user_idx').on(t.adminUserId)],
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    adminUserId: uuid('admin_user_id').references(() => adminUsers.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    entity: text('entity').notNull(),
    entityId: text('entity_id'),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('audit_logs_created_idx').on(t.createdAt),
    index('audit_logs_entity_idx').on(t.entity, t.entityId),
  ],
);

/* -------------------------------------------------------------------------- */
/* Catalog: categories, series, books                                          */
/* -------------------------------------------------------------------------- */

export const categories = pgTable('categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const categoryTranslations = pgTable(
  'category_translations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
    locale: text('locale').notNull(),
    name: text('name').notNull(),
    description: text('description'),
  },
  (t) => [uniqueIndex('category_translations_unique_idx').on(t.categoryId, t.locale)],
);

export const series = pgTable('book_series', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  coverUrl: text('cover_url'),
  status: seriesStatusEnum('status').notNull().default('ONGOING'),
  publicationInfo: text('publication_info'),
  isFeatured: boolean('is_featured').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const seriesTranslations = pgTable(
  'series_translations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    seriesId: uuid('series_id')
      .notNull()
      .references(() => series.id, { onDelete: 'cascade' }),
    locale: text('locale').notNull(),
    name: text('name'),
    description: text('description'),
    publicationInfo: text('publication_info'),
  },
  (t) => [uniqueIndex('series_translations_unique_idx').on(t.seriesId, t.locale)],
);

export const books = pgTable(
  'books',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    /** Public, human-readable book ID (e.g. AB-BK-0001). */
    code: text('code').notNull().unique(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    subtitle: text('subtitle'),
    authorName: text('author_name').notNull(),
    originalLanguage: text('original_language').notNull().default('ar'),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    shortDescription: text('short_description'),
    fullDescription: text('full_description'),
    publicationDate: timestamp('publication_date', { withTimezone: true }),
    isbn: text('isbn'),
    publisher: text('publisher'),
    pages: integer('pages'),
    genre: text('genre'),
    edition: text('edition'),
    themes: text('themes')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    publicationStatus: publicationStatusEnum('publication_status').notNull().default('DRAFT'),
    isFeatured: boolean('is_featured').notNull().default(false),
    /** True once the owner has verified publication details, description and availability. */
    isVerified: boolean('is_verified').notNull().default(false),
    coverUrl: text('cover_url'),
    /** When true the UI renders the title over the cover artwork (placeholder covers). */
    coverOverlay: boolean('cover_overlay').notNull().default(false),
    sampleUrl: text('sample_url'),
    sampleText: text('sample_text'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    ratingAvg: numeric('rating_avg', { precision: 3, scale: 2 }).notNull().default('0'),
    ratingCount: integer('rating_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index('books_status_published_idx').on(t.publicationStatus, t.publishedAt),
    index('books_category_idx').on(t.categoryId),
    index('books_featured_idx').on(t.isFeatured),
  ],
);

export const bookTranslations = pgTable(
  'book_translations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookId: uuid('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'cascade' }),
    locale: text('locale').notNull(),
    title: text('title'),
    subtitle: text('subtitle'),
    shortDescription: text('short_description'),
    fullDescription: text('full_description'),
    sampleText: text('sample_text'),
  },
  (t) => [uniqueIndex('book_translations_unique_idx').on(t.bookId, t.locale)],
);

export const bookImages = pgTable(
  'book_images',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookId: uuid('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    alt: text('alt'),
    kind: bookImageKindEnum('kind').notNull().default('GALLERY'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('book_images_book_idx').on(t.bookId, t.sortOrder)],
);

export const bookFormats = pgTable(
  'book_formats',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookId: uuid('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'cascade' }),
    type: formatTypeEnum('type').notNull(),
    label: text('label'),
    sku: text('sku'),
    price: numeric('price', { precision: 12, scale: 2 }).notNull().default('0'),
    compareAtPrice: numeric('compare_at_price', { precision: 12, scale: 2 }),
    /** Physical units on hand. NULL for digital formats (unlimited). */
    stock: integer('stock'),
    /** Units reserved by open orders. */
    reserved: integer('reserved').notNull().default(0),
    isDigital: boolean('is_digital').notNull().default(false),
    isAvailable: boolean('is_available').notNull().default(true),
    /** Private download path for digital editions (never exposed publicly). */
    fileUrl: text('file_url'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('book_formats_book_idx').on(t.bookId, t.sortOrder)],
);

export const seriesBooks = pgTable(
  'series_books',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    seriesId: uuid('series_id')
      .notNull()
      .references(() => series.id, { onDelete: 'cascade' }),
    bookId: uuid('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'cascade' }),
    /** Reading order (1-based, configurable). */
    position: integer('position').notNull().default(1),
    note: text('note'),
  },
  (t) => [
    uniqueIndex('series_books_unique_idx').on(t.seriesId, t.bookId),
    index('series_books_order_idx').on(t.seriesId, t.position),
  ],
);

/* -------------------------------------------------------------------------- */
/* Customers, orders, payments, delivery                                       */
/* -------------------------------------------------------------------------- */

export const customers = pgTable(
  'customers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    phone: text('phone').notNull().unique(),
    email: text('email'),
    wilaya: text('wilaya'),
    commune: text('commune'),
    address: text('address'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('customers_name_idx').on(t.name)],
);

export const customerAddresses = pgTable(
  'customer_addresses',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    customerId: uuid('customer_id')
      .notNull()
      .references(() => customers.id, { onDelete: 'cascade' }),
    label: text('label'),
    wilaya: text('wilaya').notNull(),
    commune: text('commune').notNull(),
    address: text('address').notNull(),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('customer_addresses_customer_idx').on(t.customerId)],
);

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderNumber: text('order_number').notNull().unique(),
    /** Random token that lets a guest view the order / invoice. */
    accessToken: text('access_token').notNull(),
    customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'set null' }),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    customerEmail: text('customer_email'),
    wilaya: text('wilaya').notNull(),
    commune: text('commune').notNull(),
    address: text('address').notNull(),
    instructions: text('instructions'),
    currency: text('currency').notNull().default('DZD'),
    subtotal: numeric('subtotal', { precision: 12, scale: 2 }).notNull(),
    discountTotal: numeric('discount_total', { precision: 12, scale: 2 }).notNull().default('0'),
    discountCode: text('discount_code'),
    deliveryFee: numeric('delivery_fee', { precision: 12, scale: 2 }).notNull().default('0'),
    total: numeric('total', { precision: 12, scale: 2 }).notNull(),
    paymentMethod: paymentMethodEnum('payment_method').notNull(),
    paymentStatus: paymentStatusEnum('payment_status').notNull().default('PENDING'),
    status: orderStatusEnum('status').notNull().default('PENDING'),
    deliveryMethod: text('delivery_method'),
    deliveryProvider: text('delivery_provider'),
    estimatedDelivery: text('estimated_delivery'),
    trackingNumber: text('tracking_number'),
    notes: text('notes'),
    locale: text('locale').notNull().default('ar'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    shippedAt: timestamp('shipped_at', { withTimezone: true }),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  },
  (t) => [
    index('orders_status_created_idx').on(t.status, t.createdAt),
    index('orders_created_idx').on(t.createdAt),
    index('orders_customer_idx').on(t.customerId),
  ],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    bookId: uuid('book_id').references(() => books.id, { onDelete: 'set null' }),
    bookFormatId: uuid('book_format_id').references(() => bookFormats.id, {
      onDelete: 'set null',
    }),
    /** Immutable snapshots: later catalog edits never alter past orders. */
    titleSnapshot: text('title_snapshot').notNull(),
    formatSnapshot: text('format_snapshot').notNull(),
    skuSnapshot: text('sku_snapshot'),
    coverSnapshot: text('cover_snapshot'),
    unitPrice: numeric('unit_price', { precision: 12, scale: 2 }).notNull(),
    quantity: integer('quantity').notNull(),
    /** Share of the order discount allocated to this line. */
    discount: numeric('discount', { precision: 12, scale: 2 }).notNull().default('0'),
    /** Net line total (unit price × quantity − allocated discount). */
    lineTotal: numeric('line_total', { precision: 12, scale: 2 }).notNull(),
    isDigital: boolean('is_digital').notNull().default(false),
  },
  (t) => [
    index('order_items_order_idx').on(t.orderId),
    // Analytics groups revenue per book and per format; deleting a book/format
    // otherwise triggers a sequential scan per row on the FK check.
    index('order_items_book_idx').on(t.bookId),
    index('order_items_format_idx').on(t.bookFormatId),
  ],
);

export const orderStatusHistory = pgTable(
  'order_status_history',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    fromStatus: orderStatusEnum('from_status'),
    toStatus: orderStatusEnum('to_status').notNull(),
    note: text('note'),
    changedById: uuid('changed_by_id').references(() => adminUsers.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('order_status_history_order_idx').on(t.orderId, t.createdAt)],
);

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'restrict' }),
    method: paymentMethodEnum('method').notNull(),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    status: paymentStatusEnum('status').notNull().default('PENDING'),
    reference: text('reference'),
    notes: text('notes'),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('payments_order_idx').on(t.orderId)],
);

export const deliveries = pgTable('deliveries', {
  id: uuid('id').defaultRandom().primaryKey(),
  orderId: uuid('order_id')
    .notNull()
    .unique()
    .references(() => orders.id, { onDelete: 'cascade' }),
  provider: text('provider'),
  method: text('method'),
  wilaya: text('wilaya').notNull(),
  commune: text('commune').notNull(),
  address: text('address').notNull(),
  fee: numeric('fee', { precision: 12, scale: 2 }).notNull().default('0'),
  status: deliveryStatusEnum('status').notNull().default('PENDING'),
  trackingNumber: text('tracking_number'),
  estimatedDelivery: text('estimated_delivery'),
  deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const deliveryZones = pgTable('delivery_zones', {
  id: uuid('id').defaultRandom().primaryKey(),
  /** Official wilaya number ("01" … "58"). */
  code: text('code').notNull().unique(),
  nameAr: text('name_ar').notNull(),
  nameFr: text('name_fr').notNull(),
  nameEn: text('name_en').notNull(),
  homeFee: numeric('home_fee', { precision: 12, scale: 2 }).notNull().default('0'),
  deskFee: numeric('desk_fee', { precision: 12, scale: 2 }).notNull().default('0'),
  estimatedDays: text('estimated_days'),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const deliveryProviders = pgTable('delivery_providers', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  supportsHome: boolean('supports_home').notNull().default(true),
  supportsDesk: boolean('supports_desk').notNull().default(true),
  contact: text('contact'),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/* -------------------------------------------------------------------------- */
/* Inventory                                                                   */
/* -------------------------------------------------------------------------- */

export const inventoryMovements = pgTable(
  'inventory_movements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookFormatId: uuid('book_format_id')
      .notNull()
      .references(() => bookFormats.id, { onDelete: 'cascade' }),
    orderId: uuid('order_id').references(() => orders.id, { onDelete: 'set null' }),
    /**
     * Signed change of on-hand stock (RESTOCK/DEDUCT/DAMAGE/RETURN/INITIAL/ADJUSTMENT).
     * For RESERVE and RELEASE it is the number of units reserved or released.
     */
    quantity: integer('quantity').notNull(),
    type: inventoryMovementTypeEnum('type').notNull(),
    reason: text('reason'),
    createdById: uuid('created_by_id').references(() => adminUsers.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('inventory_movements_format_idx').on(t.bookFormatId, t.createdAt),
    index('inventory_movements_order_idx').on(t.orderId),
  ],
);

/* -------------------------------------------------------------------------- */
/* Community & content                                                         */
/* -------------------------------------------------------------------------- */

export const reviews = pgTable(
  'reviews',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    bookId: uuid('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'cascade' }),
    orderId: uuid('order_id').references(() => orders.id, { onDelete: 'set null' }),
    customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'set null' }),
    customerName: text('customer_name').notNull(),
    rating: integer('rating').notNull(),
    title: text('title'),
    text: text('text').notNull(),
    status: reviewStatusEnum('status').notNull().default('PENDING'),
    isFeatured: boolean('is_featured').notNull().default(false),
    /** Only true when the system matched the review to a real order containing the book. */
    isVerifiedPurchase: boolean('is_verified_purchase').notNull().default(false),
    locale: text('locale').notNull().default('ar'),
    moderatedAt: timestamp('moderated_at', { withTimezone: true }),
    moderatedById: uuid('moderated_by_id').references(() => adminUsers.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index('reviews_book_status_idx').on(t.bookId, t.status),
    index('reviews_status_created_idx').on(t.status, t.createdAt),
    index('reviews_order_idx').on(t.orderId),
    index('reviews_customer_idx').on(t.customerId),
    index('reviews_moderator_idx').on(t.moderatedById),
  ],
);

export const announcements = pgTable(
  'announcements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull().unique(),
    type: announcementTypeEnum('type').notNull().default('NEWS'),
    title: text('title').notNull(),
    excerpt: text('excerpt'),
    content: text('content').notNull(),
    coverUrl: text('cover_url'),
    status: announcementStatusEnum('status').notNull().default('DRAFT'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    eventDate: timestamp('event_date', { withTimezone: true }),
    eventLocation: text('event_location'),
    isFeatured: boolean('is_featured').notNull().default(false),
    /** Optional Instagram campaign slug → /[locale]/campaign/[slug]. */
    campaignSlug: text('campaign_slug').unique(),
    relatedBookId: uuid('related_book_id').references(() => books.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('announcements_status_published_idx').on(t.status, t.publishedAt)],
);

export const announcementTranslations = pgTable(
  'announcement_translations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    announcementId: uuid('announcement_id')
      .notNull()
      .references(() => announcements.id, { onDelete: 'cascade' }),
    locale: text('locale').notNull(),
    title: text('title'),
    excerpt: text('excerpt'),
    content: text('content'),
    eventLocation: text('event_location'),
  },
  (t) => [uniqueIndex('announcement_translations_unique_idx').on(t.announcementId, t.locale)],
);

export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name'),
  locale: text('locale').notNull().default('ar'),
  consent: boolean('consent').notNull().default(true),
  isActive: boolean('is_active').notNull().default(true),
  source: text('source'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  unsubscribedAt: timestamp('unsubscribed_at', { withTimezone: true }),
});

export const siteSettings = pgTable('site_settings', {
  key: text('key').primaryKey(),
  value: jsonb('value').$type<Record<string, unknown>>().notNull(),
  updatedById: uuid('updated_by_id').references(() => adminUsers.id, { onDelete: 'set null' }),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const discounts = pgTable('discounts', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').notNull().unique(),
  description: text('description'),
  type: discountTypeEnum('type').notNull().default('PERCENTAGE'),
  value: numeric('value', { precision: 12, scale: 2 }).notNull(),
  minOrder: numeric('min_order', { precision: 12, scale: 2 }),
  maxUses: integer('max_uses'),
  usedCount: integer('used_count').notNull().default(0),
  startsAt: timestamp('starts_at', { withTimezone: true }),
  endsAt: timestamp('ends_at', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const contactMessages = pgTable(
  'contact_messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    email: text('email'),
    phone: text('phone'),
    subject: text('subject'),
    message: text('message').notNull(),
    locale: text('locale').notNull().default('ar'),
    status: messageStatusEnum('status').notNull().default('NEW'),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('contact_messages_status_idx').on(t.status, t.createdAt)],
);

/* -------------------------------------------------------------------------- */
/* Relations                                                                   */
/* -------------------------------------------------------------------------- */

export const adminUsersRelations = relations(adminUsers, ({ many }) => ({
  sessions: many(adminSessions),
  auditLogs: many(auditLogs),
}));

export const adminSessionsRelations = relations(adminSessions, ({ one }) => ({
  adminUser: one(adminUsers, {
    fields: [adminSessions.adminUserId],
    references: [adminUsers.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  adminUser: one(adminUsers, { fields: [auditLogs.adminUserId], references: [adminUsers.id] }),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  books: many(books),
  translations: many(categoryTranslations),
}));

export const categoryTranslationsRelations = relations(categoryTranslations, ({ one }) => ({
  category: one(categories, {
    fields: [categoryTranslations.categoryId],
    references: [categories.id],
  }),
}));

export const seriesRelations = relations(series, ({ many }) => ({
  books: many(seriesBooks),
  translations: many(seriesTranslations),
}));

export const seriesTranslationsRelations = relations(seriesTranslations, ({ one }) => ({
  series: one(series, { fields: [seriesTranslations.seriesId], references: [series.id] }),
}));

export const booksRelations = relations(books, ({ one, many }) => ({
  category: one(categories, { fields: [books.categoryId], references: [categories.id] }),
  translations: many(bookTranslations),
  images: many(bookImages),
  formats: many(bookFormats),
  seriesLinks: many(seriesBooks),
  reviews: many(reviews),
  orderItems: many(orderItems),
}));

export const bookTranslationsRelations = relations(bookTranslations, ({ one }) => ({
  book: one(books, { fields: [bookTranslations.bookId], references: [books.id] }),
}));

export const bookImagesRelations = relations(bookImages, ({ one }) => ({
  book: one(books, { fields: [bookImages.bookId], references: [books.id] }),
}));

export const bookFormatsRelations = relations(bookFormats, ({ one, many }) => ({
  book: one(books, { fields: [bookFormats.bookId], references: [books.id] }),
  movements: many(inventoryMovements),
  orderItems: many(orderItems),
}));

export const seriesBooksRelations = relations(seriesBooks, ({ one }) => ({
  series: one(series, { fields: [seriesBooks.seriesId], references: [series.id] }),
  book: one(books, { fields: [seriesBooks.bookId], references: [books.id] }),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  orders: many(orders),
  addresses: many(customerAddresses),
  reviews: many(reviews),
}));

export const customerAddressesRelations = relations(customerAddresses, ({ one }) => ({
  customer: one(customers, {
    fields: [customerAddresses.customerId],
    references: [customers.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
  items: many(orderItems),
  payments: many(payments),
  delivery: one(deliveries, { fields: [orders.id], references: [deliveries.orderId] }),
  statusHistory: many(orderStatusHistory),
  movements: many(inventoryMovements),
  reviews: many(reviews),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  book: one(books, { fields: [orderItems.bookId], references: [books.id] }),
  format: one(bookFormats, {
    fields: [orderItems.bookFormatId],
    references: [bookFormats.id],
  }),
}));

export const orderStatusHistoryRelations = relations(orderStatusHistory, ({ one }) => ({
  order: one(orders, { fields: [orderStatusHistory.orderId], references: [orders.id] }),
  changedBy: one(adminUsers, {
    fields: [orderStatusHistory.changedById],
    references: [adminUsers.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
}));

export const deliveriesRelations = relations(deliveries, ({ one }) => ({
  order: one(orders, { fields: [deliveries.orderId], references: [orders.id] }),
}));

export const inventoryMovementsRelations = relations(inventoryMovements, ({ one }) => ({
  format: one(bookFormats, {
    fields: [inventoryMovements.bookFormatId],
    references: [bookFormats.id],
  }),
  order: one(orders, { fields: [inventoryMovements.orderId], references: [orders.id] }),
  createdBy: one(adminUsers, {
    fields: [inventoryMovements.createdById],
    references: [adminUsers.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  book: one(books, { fields: [reviews.bookId], references: [books.id] }),
  order: one(orders, { fields: [reviews.orderId], references: [orders.id] }),
  customer: one(customers, { fields: [reviews.customerId], references: [customers.id] }),
}));

export const announcementsRelations = relations(announcements, ({ one, many }) => ({
  translations: many(announcementTranslations),
  relatedBook: one(books, {
    fields: [announcements.relatedBookId],
    references: [books.id],
  }),
}));

export const announcementTranslationsRelations = relations(announcementTranslations, ({ one }) => ({
  announcement: one(announcements, {
    fields: [announcementTranslations.announcementId],
    references: [announcements.id],
  }),
}));

export const discountsRelations = relations(discounts, () => ({}));

/* -------------------------------------------------------------------------- */
/* Inferred types                                                              */
/* -------------------------------------------------------------------------- */

export type AdminUser = typeof adminUsers.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type CategoryTranslation = typeof categoryTranslations.$inferSelect;
export type Series = typeof series.$inferSelect;
export type SeriesTranslation = typeof seriesTranslations.$inferSelect;
export type Book = typeof books.$inferSelect;
export type BookTranslation = typeof bookTranslations.$inferSelect;
export type BookImage = typeof bookImages.$inferSelect;
export type BookFormat = typeof bookFormats.$inferSelect;
export type SeriesBook = typeof seriesBooks.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type Delivery = typeof deliveries.$inferSelect;
export type DeliveryZone = typeof deliveryZones.$inferSelect;
export type InventoryMovement = typeof inventoryMovements.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Announcement = typeof announcements.$inferSelect;
export type AnnouncementTranslation = typeof announcementTranslations.$inferSelect;
export type DeliveryProvider = typeof deliveryProviders.$inferSelect;
export type CustomerAddress = typeof customerAddresses.$inferSelect;
export type OrderStatusHistory = typeof orderStatusHistory.$inferSelect;
export type SiteSetting = typeof siteSettings.$inferSelect;
export type NewsletterSubscriber = typeof newsletterSubscribers.$inferSelect;
export type Discount = typeof discounts.$inferSelect;
export type ContactMessage = typeof contactMessages.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;

export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];
export type PaymentStatus = (typeof paymentStatusEnum.enumValues)[number];
export type PaymentMethod = (typeof paymentMethodEnum.enumValues)[number];
export type PublicationStatus = (typeof publicationStatusEnum.enumValues)[number];
export type FormatType = (typeof formatTypeEnum.enumValues)[number];
export type SeriesStatus = (typeof seriesStatusEnum.enumValues)[number];
export type ReviewStatus = (typeof reviewStatusEnum.enumValues)[number];
export type AnnouncementType = (typeof announcementTypeEnum.enumValues)[number];
export type AnnouncementStatus = (typeof announcementStatusEnum.enumValues)[number];
export type InventoryMovementType = (typeof inventoryMovementTypeEnum.enumValues)[number];
export type DeliveryStatus = (typeof deliveryStatusEnum.enumValues)[number];
export type BookImageKind = (typeof bookImageKindEnum.enumValues)[number];
export type MessageStatus = (typeof messageStatusEnum.enumValues)[number];
export type DiscountType = (typeof discountTypeEnum.enumValues)[number];
export type AdminRole = (typeof adminRoleEnum.enumValues)[number];
