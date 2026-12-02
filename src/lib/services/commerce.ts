import { and, eq, ilike, inArray, sql } from 'drizzle-orm';
import {
  bookFormats,
  books,
  bookTranslations,
  customerAddresses,
  customers,
  db,
  deliveries,
  discounts,
  deliveryZones,
  inventoryMovements,
  orderItems,
  orders,
  orderStatusHistory,
  payments,
  type Book,
  type DbTransaction,
  type Discount,
  type FormatType,
} from '@/db';
import { getDictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { notifyNewOrder } from '@/lib/email';
import { env } from '@/lib/env';
import type { CurrencyConfig } from '@/lib/format';
import { firstNonEmpty, pickTranslation } from '@/lib/localize';
import { logger } from '@/lib/logger';
import { getContent, getGeneral } from '@/lib/settings';
import { generateToken } from '@/lib/crypto';
import { normalizePhone, toNumber } from '@/lib/utils';
import type { CheckoutInput, QuoteInput } from '@/lib/validations/public';

type Executor = typeof db | DbTransaction;

export type DeliveryMethod = 'HOME' | 'DESK';
export type QuoteLineIssue = 'unavailable' | 'insufficient_stock' | null;

export type QuoteLine = {
  formatId: string;
  bookId: string;
  slug: string;
  title: string;
  authorName: string;
  formatType: FormatType | null;
  formatLabel: string;
  sku: string | null;
  coverUrl: string | null;
  coverOverlay: boolean;
  unitPrice: number;
  compareAtPrice: number | null;
  quantity: number;
  lineTotal: number;
  isDigital: boolean;
  isAvailable: boolean;
  availableQuantity: number | null;
  issue: QuoteLineIssue;
};

export type CartQuote = {
  lines: QuoteLine[];
  subtotal: number;
  discount: number;
  discountCode: string | null;
  discountId: string | null;
  discountError: 'INVALID' | null;
  deliveryFee: number | null;
  deliveryAvailable: boolean;
  estimatedDelivery: string | null;
  total: number;
  currency: CurrencyConfig;
  hasIssues: boolean;
  hasPhysicalItems: boolean;
};

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

function isPublishedBook(book: Pick<Book, 'publicationStatus' | 'publishedAt'>): boolean {
  if (book.publicationStatus === 'PUBLISHED') return true;
  return (
    book.publicationStatus === 'SCHEDULED' &&
    !!book.publishedAt &&
    book.publishedAt.getTime() <= Date.now()
  );
}

function mergeItems(items: { formatId: string; quantity: number }[]) {
  const map = new Map<string, number>();
  for (const item of items) {
    map.set(item.formatId, Math.min(50, (map.get(item.formatId) ?? 0) + item.quantity));
  }
  return [...map.entries()].map(([formatId, quantity]) => ({ formatId, quantity }));
}

/* -------------------------------------------------------------------------- */
/* Discounts & delivery                                                        */
/* -------------------------------------------------------------------------- */

export async function validateDiscount(
  code: string,
  subtotal: number,
  executor: Executor = db,
): Promise<{ ok: true; discount: Discount; amount: number } | { ok: false }> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return { ok: false };

  const [discount] = await executor
    .select()
    .from(discounts)
    .where(eq(discounts.code, normalized))
    .limit(1);

  if (!discount || !discount.isActive) return { ok: false };

  const now = new Date();
  if (discount.startsAt && discount.startsAt.getTime() > now.getTime()) return { ok: false };
  if (discount.endsAt && discount.endsAt.getTime() < now.getTime()) return { ok: false };
  if (discount.maxUses !== null && discount.usedCount >= discount.maxUses) return { ok: false };

  const minOrder = discount.minOrder ? toNumber(discount.minOrder) : 0;
  if (subtotal < minOrder) return { ok: false };

  const value = toNumber(discount.value);
  const amount =
    discount.type === 'PERCENTAGE'
      ? Math.min(subtotal, round2((subtotal * value) / 100))
      : Math.min(subtotal, value);

  return { ok: true, discount, amount };
}

export async function getDeliveryQuote(
  wilayaCode: string,
  method: DeliveryMethod,
  subtotal: number,
  executor: Executor = db,
): Promise<{ available: boolean; fee: number | null; estimatedDelivery: string | null }> {
  const [zone] = await executor
    .select()
    .from(deliveryZones)
    .where(eq(deliveryZones.code, wilayaCode))
    .limit(1);

  if (!zone || !zone.isActive) {
    return { available: false, fee: null, estimatedDelivery: null };
  }

  let fee = toNumber(method === 'DESK' ? zone.deskFee : zone.homeFee);
  const general = await getGeneral();
  if (general.freeDeliveryThreshold > 0 && subtotal >= general.freeDeliveryThreshold) {
    fee = 0;
  }

  return { available: true, fee, estimatedDelivery: zone.estimatedDays };
}

/* -------------------------------------------------------------------------- */
/* Cart quote (server-side pricing)                                            */
/* -------------------------------------------------------------------------- */

export async function quoteCart(input: QuoteInput, executor: Executor = db): Promise<CartQuote> {
  const dict = getDictionary(input.locale);
  const general = await getGeneral();
  const items = mergeItems(input.items);
  const formatIds = items.map((item) => item.formatId);

  const rows = formatIds.length
    ? await executor
        .select({ format: bookFormats, book: books })
        .from(bookFormats)
        .innerJoin(books, eq(books.id, bookFormats.bookId))
        .where(inArray(bookFormats.id, formatIds))
    : [];

  const bookIds = [...new Set(rows.map((row) => row.book.id))];
  const translationRows = bookIds.length
    ? await executor.select().from(bookTranslations).where(inArray(bookTranslations.bookId, bookIds))
    : [];

  const lines: QuoteLine[] = items.map((item) => {
    const row = rows.find((candidate) => candidate.format.id === item.formatId);

    if (!row) {
      return {
        formatId: item.formatId,
        bookId: '',
        slug: '',
        title: dict.cart.unavailableItem,
        authorName: '',
        formatType: null,
        formatLabel: '',
        sku: null,
        coverUrl: null,
        coverOverlay: false,
        unitPrice: 0,
        compareAtPrice: null,
        quantity: item.quantity,
        lineTotal: 0,
        isDigital: false,
        isAvailable: false,
        availableQuantity: 0,
        issue: 'unavailable',
      };
    }

    const { format, book } = row;
    const translation = pickTranslation(
      translationRows.filter((candidate) => candidate.bookId === book.id),
      input.locale,
    );
    const availableQuantity =
      format.isDigital || format.stock === null
        ? null
        : Math.max(0, format.stock - format.reserved);

    let issue: QuoteLineIssue = null;
    if (!isPublishedBook(book) || !format.isAvailable) issue = 'unavailable';
    else if (availableQuantity !== null && item.quantity > availableQuantity) {
      issue = 'insufficient_stock';
    }

    const unitPrice = toNumber(format.price);

    return {
      formatId: format.id,
      bookId: book.id,
      slug: book.slug,
      title: firstNonEmpty(book.title, translation?.title) ?? book.title,
      authorName: book.authorName,
      formatType: format.type,
      formatLabel: format.label?.trim() || dict.formats[format.type],
      sku: format.sku,
      coverUrl: book.coverUrl,
      coverOverlay: book.coverOverlay,
      unitPrice,
      compareAtPrice: format.compareAtPrice ? toNumber(format.compareAtPrice) : null,
      quantity: item.quantity,
      lineTotal: round2(unitPrice * item.quantity),
      isDigital: format.isDigital,
      isAvailable: format.isAvailable,
      availableQuantity,
      issue,
    };
  });

  const validLines = lines.filter((line) => line.issue === null);
  const subtotal = round2(validLines.reduce((sum, line) => sum + line.lineTotal, 0));
  const hasPhysicalItems = validLines.some((line) => !line.isDigital);

  let discount = 0;
  let discountCode: string | null = null;
  let discountId: string | null = null;
  let discountError: CartQuote['discountError'] = null;

  if (input.discountCode?.trim() && subtotal > 0) {
    const result = await validateDiscount(input.discountCode, subtotal, executor);
    if (result.ok) {
      discount = result.amount;
      discountCode = result.discount.code;
      discountId = result.discount.id;
    } else {
      discountError = 'INVALID';
    }
  }

  let deliveryFee: number | null = null;
  let deliveryAvailable = true;
  let estimatedDelivery: string | null = null;

  if (input.wilayaCode) {
    if (!hasPhysicalItems) {
      deliveryFee = 0;
    } else {
      const delivery = await getDeliveryQuote(
        input.wilayaCode,
        input.deliveryMethod ?? 'HOME',
        subtotal,
        executor,
      );
      deliveryAvailable = delivery.available;
      deliveryFee = delivery.fee;
      estimatedDelivery = delivery.estimatedDelivery;
    }
  }

  const total = round2(Math.max(0, subtotal - discount) + (deliveryFee ?? 0));

  return {
    lines,
    subtotal,
    discount,
    discountCode,
    discountId,
    discountError,
    deliveryFee,
    deliveryAvailable,
    estimatedDelivery,
    total,
    currency: general.currency,
    hasIssues: lines.some((line) => line.issue !== null),
    hasPhysicalItems,
  };
}

/* -------------------------------------------------------------------------- */
/* Order creation                                                              */
/* -------------------------------------------------------------------------- */

export type CreateOrderResult =
  | { ok: true; orderNumber: string; accessToken: string }
  | { ok: false; error: 'STOCK' | 'DELIVERY' | 'PAYMENT' | 'SERVER' };

class OrderCreationError extends Error {
  constructor(public code: 'STOCK' | 'DELIVERY' | 'PAYMENT' | 'SERVER') {
    super(code);
  }
}

function orderDatePart(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Algiers',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(date)
    .replace(/-/g, '');
}

async function nextOrderNumber(executor: Executor): Promise<string> {
  const prefix = `AB-${orderDatePart(new Date())}-`;
  const [row] = await executor
    .select({ count: sql<number>`count(*)::int` })
    .from(orders)
    .where(ilike(orders.orderNumber, `${prefix}%`));
  return `${prefix}${String((row?.count ?? 0) + 1).padStart(4, '0')}`;
}

/** Splits the order discount across lines so that line totals sum to the net amount. */
function allocateDiscount(lines: QuoteLine[], discount: number): number[] {
  if (discount <= 0 || lines.length === 0) return lines.map(() => 0);
  const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  if (subtotal <= 0) return lines.map(() => 0);

  const shares = lines.map((line) => round2((discount * line.lineTotal) / subtotal));
  const allocated = shares.reduce((sum, value) => sum + value, 0);
  const lastIndex = shares.length - 1;
  shares[lastIndex] = round2(shares[lastIndex] + (discount - allocated));
  return shares;
}

export async function createOrder(input: CheckoutInput): Promise<CreateOrderResult> {
  const paymentSettings = await getContent('payments', input.locale);
  const enabled: Record<CheckoutInput['paymentMethod'], boolean> = {
    CASH_ON_DELIVERY: paymentSettings.cod.enabled,
    BANK_TRANSFER: paymentSettings.bankTransfer.enabled,
    POSTAL_TRANSFER: paymentSettings.postalTransfer.enabled,
  };
  if (!enabled[input.paymentMethod]) return { ok: false, error: 'PAYMENT' };

  const general = await getGeneral();
  const phone = normalizePhone(input.phone);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const created = await db.transaction(async (tx) => {
        const quote = await quoteCart(
          {
            items: input.items,
            discountCode: input.discountCode,
            wilayaCode: input.wilayaCode,
            deliveryMethod: input.deliveryMethod,
            locale: input.locale,
          },
          tx,
        );

        if (quote.hasIssues || quote.lines.length === 0) throw new OrderCreationError('STOCK');
        if (!quote.deliveryAvailable) throw new OrderCreationError('DELIVERY');

        const orderNumber = await nextOrderNumber(tx);
        const accessToken = generateToken(24);

        // Customer directory: one record per phone number.
        const [existingCustomer] = await tx
          .select()
          .from(customers)
          .where(eq(customers.phone, phone))
          .limit(1);

        let customerId: string;
        if (existingCustomer) {
          customerId = existingCustomer.id;
          await tx
            .update(customers)
            .set({
              name: input.fullName,
              email: input.email || existingCustomer.email,
              wilaya: input.wilayaCode,
              commune: input.commune,
              address: input.address,
            })
            .where(eq(customers.id, customerId));
        } else {
          const [customer] = await tx
            .insert(customers)
            .values({
              name: input.fullName,
              phone,
              email: input.email || null,
              wilaya: input.wilayaCode,
              commune: input.commune,
              address: input.address,
            })
            .returning({ id: customers.id });
          customerId = customer.id;
        }

        const [knownAddress] = await tx
          .select({ id: customerAddresses.id })
          .from(customerAddresses)
          .where(
            and(
              eq(customerAddresses.customerId, customerId),
              eq(customerAddresses.wilaya, input.wilayaCode),
              eq(customerAddresses.commune, input.commune),
              eq(customerAddresses.address, input.address),
            ),
          )
          .limit(1);

        if (!knownAddress) {
          const [{ count }] = await tx
            .select({ count: sql<number>`count(*)::int` })
            .from(customerAddresses)
            .where(eq(customerAddresses.customerId, customerId));
          await tx.insert(customerAddresses).values({
            customerId,
            wilaya: input.wilayaCode,
            commune: input.commune,
            address: input.address,
            isDefault: count === 0,
          });
        }

        const paymentStatus =
          input.paymentMethod === 'CASH_ON_DELIVERY' ? 'PENDING' : 'AWAITING_TRANSFER';

        const [order] = await tx
          .insert(orders)
          .values({
            orderNumber,
            accessToken,
            customerId,
            customerName: input.fullName,
            customerPhone: phone,
            customerEmail: input.email || null,
            wilaya: input.wilayaCode,
            commune: input.commune,
            address: input.address,
            instructions: input.instructions || null,
            currency: general.currency.code,
            subtotal: quote.subtotal.toFixed(2),
            discountTotal: quote.discount.toFixed(2),
            discountCode: quote.discountCode,
            deliveryFee: (quote.deliveryFee ?? 0).toFixed(2),
            total: quote.total.toFixed(2),
            paymentMethod: input.paymentMethod,
            paymentStatus,
            status: 'PENDING',
            deliveryMethod: input.deliveryMethod,
            estimatedDelivery: quote.estimatedDelivery,
            locale: input.locale,
          })
          .returning({ id: orders.id });

        // Reserve physical stock atomically: the UPDATE only succeeds when
        // enough unreserved units remain, so concurrent orders cannot oversell.
        for (const line of quote.lines) {
          if (line.isDigital) continue;
          const result = await tx.execute(sql`
            update book_formats
               set reserved = reserved + ${line.quantity}, updated_at = now()
             where id = ${line.formatId}
               and is_available = true
               and (stock - reserved) >= ${line.quantity}
            returning id
          `);
          if (result.rowCount !== 1) throw new OrderCreationError('STOCK');

          await tx.insert(inventoryMovements).values({
            bookFormatId: line.formatId,
            orderId: order.id,
            quantity: line.quantity,
            type: 'RESERVE',
            reason: `حجز لطلب ${orderNumber}`,
          });
        }

        const shares = allocateDiscount(quote.lines, quote.discount);
        await tx.insert(orderItems).values(
          quote.lines.map((line, index) => ({
            orderId: order.id,
            bookId: line.bookId,
            bookFormatId: line.formatId,
            titleSnapshot: line.title,
            formatSnapshot: line.formatLabel,
            skuSnapshot: line.sku,
            coverSnapshot: line.coverUrl,
            unitPrice: line.unitPrice.toFixed(2),
            quantity: line.quantity,
            discount: shares[index].toFixed(2),
            lineTotal: round2(line.lineTotal - shares[index]).toFixed(2),
            isDigital: line.isDigital,
          })),
        );

        await tx.insert(deliveries).values({
          orderId: order.id,
          method: input.deliveryMethod,
          wilaya: input.wilayaCode,
          commune: input.commune,
          address: input.address,
          fee: (quote.deliveryFee ?? 0).toFixed(2),
          status: 'PENDING',
          estimatedDelivery: quote.estimatedDelivery,
        });

        await tx.insert(payments).values({
          orderId: order.id,
          method: input.paymentMethod,
          amount: quote.total.toFixed(2),
          status: paymentStatus,
        });

        await tx.insert(orderStatusHistory).values({
          orderId: order.id,
          toStatus: 'PENDING',
          note: 'تم إنشاء الطلب',
        });

        if (quote.discountId) {
          await tx
            .update(discounts)
            .set({ usedCount: sql`${discounts.usedCount} + 1` })
            .where(eq(discounts.id, quote.discountId));
        }

        return { id: order.id, orderNumber, accessToken, quote };
      });

      // Notifications must never block or fail the order.
      try {
        const notificationEmail =
          general.orderNotificationEmail || env.smtp.notificationEmail;
        await notifyNewOrder(
          {
            orderNumber: created.orderNumber,
            customerName: input.fullName,
            customerEmail: input.email || null,
            customerPhone: phone,
            wilaya: input.wilayaCode,
            commune: input.commune,
            address: input.address,
            total: `${created.quote.total} ${input.locale === 'ar' ? general.currency.symbolAr : general.currency.symbolLatin}`,
            items: created.quote.lines.map((line) => ({
              title: line.title,
              format: line.formatLabel,
              quantity: line.quantity,
              lineTotal: String(line.lineTotal),
            })),
            orderUrl: `${env.siteUrl}/admin/orders/${created.id}`,
          },
          notificationEmail,
        );
      } catch (error) {
        logger.error('order notification failed', error, { orderNumber: created.orderNumber });
      }

      return {
        ok: true,
        orderNumber: created.orderNumber,
        accessToken: created.accessToken,
      };
    } catch (error) {
      if (error instanceof OrderCreationError) {
        return { ok: false, error: error.code };
      }
      // Unique order-number collision under concurrency: retry.
      const isUniqueViolation =
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === '23505';
      if (isUniqueViolation && attempt < 2) continue;

      logger.error('order creation failed', error, { attempt });
      return { ok: false, error: 'SERVER' };
    }
  }

  return { ok: false, error: 'SERVER' };
}

/* -------------------------------------------------------------------------- */
/* Guest order lookup                                                          */
/* -------------------------------------------------------------------------- */

export type GuestOrder = NonNullable<Awaited<ReturnType<typeof getOrderForGuest>>>;

export async function getOrderForGuest(orderNumber: string, token: string) {
  if (!orderNumber || !token) return null;
  return db.query.orders.findFirst({
    where: and(eq(orders.orderNumber, orderNumber), eq(orders.accessToken, token)),
    with: {
      items: true,
      delivery: true,
      payments: true,
      statusHistory: { orderBy: (history, { asc }) => [asc(history.createdAt)] },
    },
  });
}

export async function getDeliveryZones(executor: Executor = db) {
  return executor.select().from(deliveryZones).orderBy(deliveryZones.code);
}

export function getLocaleFromInput(locale: string): Locale {
  return locale === 'fr' || locale === 'en' ? locale : 'ar';
}
