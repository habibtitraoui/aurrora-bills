import { and, asc, count, desc, eq, gte, ilike, inArray, lte, or, sql } from 'drizzle-orm';
import {
  bookFormats,
  db,
  deliveries,
  inventoryMovements,
  orderItems,
  orders,
  orderStatusHistory,
  payments,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
} from '@/db';
import { toNumber } from '@/lib/utils';

/** Controlled order workflow: which statuses may follow the current one. */
export const ORDER_STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED', 'RETURNED'],
  DELIVERED: ['RETURNED'],
  CANCELLED: [],
  RETURNED: [],
};

export const ORDER_STATUSES: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
];

export type OrderFilters = {
  q?: string;
  status?: string;
  paymentStatus?: string;
  from?: Date | null;
  to?: Date | null;
  page?: number;
  pageSize?: number;
};

export async function listOrders(filters: OrderFilters) {
  const conditions = [];

  if (filters.q?.trim()) {
    const pattern = `%${filters.q.trim().replace(/[%_\\]/g, '\\$&')}%`;
    conditions.push(
      or(
        ilike(orders.orderNumber, pattern),
        ilike(orders.customerName, pattern),
        ilike(orders.customerPhone, pattern),
        ilike(orders.customerEmail, pattern),
      ),
    );
  }
  if (filters.status && filters.status !== 'ALL') {
    conditions.push(eq(orders.status, filters.status as OrderStatus));
  }
  if (filters.paymentStatus && filters.paymentStatus !== 'ALL') {
    conditions.push(eq(orders.paymentStatus, filters.paymentStatus as PaymentStatus));
  }
  if (filters.from) conditions.push(gte(orders.createdAt, filters.from));
  if (filters.to) conditions.push(lte(orders.createdAt, filters.to));

  const where = conditions.length ? and(...conditions) : undefined;
  const pageSize = Math.min(Math.max(filters.pageSize ?? 20, 1), 100);
  const [{ total }] = await db.select({ total: count() }).from(orders).where(where);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);

  const items = await db.query.orders.findMany({
    where,
    with: { items: true },
    orderBy: [desc(orders.createdAt)],
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });

  return { items, total, page, pageSize, totalPages };
}

export async function getOrderById(id: string) {
  return db.query.orders.findFirst({
    where: eq(orders.id, id),
    with: {
      items: true,
      delivery: true,
      customer: true,
      payments: { orderBy: [desc(payments.createdAt)] },
      statusHistory: { orderBy: [asc(orderStatusHistory.createdAt)] },
    },
  });
}

export type ServiceResult = { ok: true } | { ok: false; error: string };

/**
 * Moves an order to the next status and applies the matching stock movement:
 *  - SHIPPED   → stock is deducted and the reservation released
 *  - CANCELLED → the reservation is released
 *  - RETURNED  → stock is added back
 */
export async function changeOrderStatus(input: {
  orderId: string;
  status: OrderStatus;
  note?: string | null;
  adminId?: string | null;
}): Promise<ServiceResult> {
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, input.orderId)).limit(1);
    if (!order) return { ok: false, error: 'الطلب غير موجود.' };
    if (order.status === input.status) return { ok: true };

    if (!ORDER_STATUS_FLOW[order.status].includes(input.status)) {
      return { ok: false, error: 'لا يمكن الانتقال من الحالة الحالية إلى الحالة المطلوبة.' };
    }

    const items = await tx
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, input.orderId));
    const physical = items.filter((item) => !item.isDigital && item.bookFormatId);
    const now = new Date();

    for (const item of physical) {
      const formatId = item.bookFormatId as string;

      if (input.status === 'SHIPPED') {
        await tx.execute(sql`
          update book_formats
             set stock = stock - ${item.quantity},
                 reserved = greatest(0, reserved - ${item.quantity}),
                 updated_at = now()
           where id = ${formatId}
        `);
        await tx.insert(inventoryMovements).values({
          bookFormatId: formatId,
          orderId: order.id,
          quantity: -item.quantity,
          type: 'DEDUCT',
          reason: `شحن الطلب ${order.orderNumber}`,
          createdById: input.adminId ?? null,
        });
      } else if (input.status === 'CANCELLED') {
        await tx.execute(sql`
          update book_formats
             set reserved = greatest(0, reserved - ${item.quantity}), updated_at = now()
           where id = ${formatId}
        `);
        await tx.insert(inventoryMovements).values({
          bookFormatId: formatId,
          orderId: order.id,
          quantity: item.quantity,
          type: 'RELEASE',
          reason: `إلغاء الطلب ${order.orderNumber}`,
          createdById: input.adminId ?? null,
        });
      } else if (input.status === 'RETURNED') {
        await tx.execute(sql`
          update book_formats
             set stock = stock + ${item.quantity}, updated_at = now()
           where id = ${formatId}
        `);
        await tx.insert(inventoryMovements).values({
          bookFormatId: formatId,
          orderId: order.id,
          quantity: item.quantity,
          type: 'RETURN',
          reason: `مرتجع من الطلب ${order.orderNumber}`,
          createdById: input.adminId ?? null,
        });
      }
    }

    const timestamps: Partial<typeof orders.$inferInsert> = {};
    if (input.status === 'CONFIRMED') timestamps.confirmedAt = now;
    if (input.status === 'SHIPPED') timestamps.shippedAt = now;
    if (input.status === 'DELIVERED') timestamps.deliveredAt = now;
    if (input.status === 'CANCELLED') timestamps.cancelledAt = now;

    await tx
      .update(orders)
      .set({ status: input.status, ...timestamps })
      .where(eq(orders.id, order.id));

    await tx.insert(orderStatusHistory).values({
      orderId: order.id,
      fromStatus: order.status,
      toStatus: input.status,
      note: input.note || null,
      changedById: input.adminId ?? null,
    });

    if (input.status === 'SHIPPED') {
      await tx
        .update(deliveries)
        .set({ status: 'SHIPPED' })
        .where(eq(deliveries.orderId, order.id));
    } else if (input.status === 'DELIVERED') {
      await tx
        .update(deliveries)
        .set({ status: 'DELIVERED', deliveredAt: now })
        .where(eq(deliveries.orderId, order.id));
    } else if (input.status === 'RETURNED') {
      await tx
        .update(deliveries)
        .set({ status: 'RETURNED' })
        .where(eq(deliveries.orderId, order.id));
    }

    return { ok: true };
  });
}

/** Records a collected payment and recomputes the order's payment status. */
export async function recordPayment(input: {
  orderId: string;
  amount: number;
  method: PaymentMethod;
  reference?: string | null;
  notes?: string | null;
}): Promise<ServiceResult & { paymentStatus?: PaymentStatus }> {
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, input.orderId)).limit(1);
    if (!order) return { ok: false, error: 'الطلب غير موجود.' };
    if (order.status === 'CANCELLED') {
      return { ok: false, error: 'لا يمكن تسجيل دفعة لطلب ملغي.' };
    }
    if (input.amount <= 0) return { ok: false, error: 'المبلغ يجب أن يكون أكبر من صفر.' };

    await tx.insert(payments).values({
      orderId: order.id,
      method: input.method,
      amount: input.amount.toFixed(2),
      status: 'PAID',
      reference: input.reference || null,
      notes: input.notes || null,
      paidAt: new Date(),
    });

    const [sum] = await tx
      .select({ paid: sql<string>`coalesce(sum(${payments.amount}), 0)` })
      .from(payments)
      .where(and(eq(payments.orderId, order.id), eq(payments.status, 'PAID')));

    const paid = toNumber(sum?.paid);
    const total = toNumber(order.total);
    const paymentStatus: PaymentStatus = paid >= total - 0.005 ? 'PAID' : 'PARTIALLY_PAID';

    await tx.update(orders).set({ paymentStatus }).where(eq(orders.id, order.id));
    return { ok: true, paymentStatus };
  });
}

export async function setPaymentStatus(input: {
  orderId: string;
  status: PaymentStatus;
}): Promise<ServiceResult> {
  const [order] = await db.select().from(orders).where(eq(orders.id, input.orderId)).limit(1);
  if (!order) return { ok: false, error: 'الطلب غير موجود.' };

  await db.update(orders).set({ paymentStatus: input.status }).where(eq(orders.id, order.id));

  // Keep the open payment record in sync so reports stay consistent.
  await db
    .update(payments)
    .set({
      status: input.status,
      paidAt: input.status === 'PAID' ? new Date() : null,
    })
    .where(and(eq(payments.orderId, order.id), sql`${payments.status} <> 'PAID'`));

  return { ok: true };
}

export async function updateDelivery(input: {
  orderId: string;
  provider?: string | null;
  method?: string | null;
  trackingNumber?: string | null;
  estimatedDelivery?: string | null;
  status?: 'PENDING' | 'READY' | 'SHIPPED' | 'DELIVERED' | 'RETURNED';
}): Promise<ServiceResult> {
  const [order] = await db.select().from(orders).where(eq(orders.id, input.orderId)).limit(1);
  if (!order) return { ok: false, error: 'الطلب غير موجود.' };

  await db
    .update(deliveries)
    .set({
      provider: input.provider ?? null,
      method: input.method ?? order.deliveryMethod,
      trackingNumber: input.trackingNumber ?? null,
      estimatedDelivery: input.estimatedDelivery ?? null,
      status: input.status ?? 'PENDING',
      deliveredAt: input.status === 'DELIVERED' ? new Date() : null,
    })
    .where(eq(deliveries.orderId, order.id));

  await db
    .update(orders)
    .set({
      deliveryProvider: input.provider ?? null,
      trackingNumber: input.trackingNumber ?? null,
      estimatedDelivery: input.estimatedDelivery ?? null,
    })
    .where(eq(orders.id, order.id));

  return { ok: true };
}

export async function updateOrderNotes(orderId: string, notes: string): Promise<ServiceResult> {
  await db.update(orders).set({ notes: notes || null }).where(eq(orders.id, orderId));
  return { ok: true };
}

export async function getPendingOrdersCount(): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(orders)
    .where(inArray(orders.status, ['PENDING', 'CONFIRMED', 'PREPARING']));
  return Number(row?.total ?? 0);
}
