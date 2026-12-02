import { and, asc, count, desc, eq, ilike, or } from 'drizzle-orm';
import {
  bookFormats,
  books,
  db,
  inventoryMovements,
  orders,
  type InventoryMovementType,
} from '@/db';
import { getGeneral } from '@/lib/settings';
import type { ServiceResult } from './orders';

export type StockAdjustmentType = 'RESTOCK' | 'DAMAGE' | 'RETURN' | 'ADJUSTMENT';

export type InventoryRow = {
  formatId: string;
  bookId: string;
  bookTitle: string;
  bookCode: string;
  bookSlug: string;
  formatType: string;
  formatLabel: string | null;
  sku: string | null;
  isDigital: boolean;
  isAvailable: boolean;
  stock: number | null;
  reserved: number;
  available: number | null;
  price: string;
  status: 'digital' | 'ok' | 'low' | 'out';
};

export type InventoryFilters = {
  q?: string;
  filter?: 'all' | 'low' | 'out' | 'digital';
  page?: number;
  pageSize?: number;
};

export async function listInventory(filters: InventoryFilters = {}) {
  const general = await getGeneral();
  const threshold = general.lowStockThreshold;

  const conditions = [];
  if (filters.q?.trim()) {
    const pattern = `%${filters.q.trim().replace(/[%_\\]/g, '\\$&')}%`;
    conditions.push(
      or(
        ilike(books.title, pattern),
        ilike(books.code, pattern),
        ilike(bookFormats.sku, pattern),
      ),
    );
  }

  const rows = await db
    .select({ format: bookFormats, book: books })
    .from(bookFormats)
    .innerJoin(books, eq(books.id, bookFormats.bookId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(books.title), asc(bookFormats.sortOrder));

  const mapped: InventoryRow[] = rows.map(({ format, book }) => {
    const available =
      format.isDigital || format.stock === null ? null : Math.max(0, format.stock - format.reserved);
    let status: InventoryRow['status'] = 'ok';
    if (format.isDigital) status = 'digital';
    else if ((available ?? 0) <= 0) status = 'out';
    else if ((available ?? 0) <= threshold) status = 'low';

    return {
      formatId: format.id,
      bookId: book.id,
      bookTitle: book.title,
      bookCode: book.code,
      bookSlug: book.slug,
      formatType: format.type,
      formatLabel: format.label,
      sku: format.sku,
      isDigital: format.isDigital,
      isAvailable: format.isAvailable,
      stock: format.stock,
      reserved: format.reserved,
      available,
      price: format.price,
      status,
    };
  });

  const filtered =
    !filters.filter || filters.filter === 'all'
      ? mapped
      : mapped.filter((row) => row.status === filters.filter);

  const pageSize = Math.min(Math.max(filters.pageSize ?? 25, 1), 100);
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);

  return {
    items: filtered.slice((page - 1) * pageSize, page * pageSize),
    total,
    page,
    pageSize,
    totalPages,
    counts: {
      all: mapped.length,
      low: mapped.filter((row) => row.status === 'low').length,
      out: mapped.filter((row) => row.status === 'out').length,
      digital: mapped.filter((row) => row.status === 'digital').length,
    },
    threshold,
  };
}

/**
 * Manual stock movement. RESTOCK/RETURN add units, DAMAGE removes units and
 * ADJUSTMENT sets the on-hand quantity to an exact value.
 */
export async function adjustInventory(input: {
  formatId: string;
  type: StockAdjustmentType;
  quantity: number;
  reason?: string | null;
  adminId?: string | null;
}): Promise<ServiceResult & { stock?: number }> {
  return db.transaction(async (tx) => {
    const [format] = await tx
      .select()
      .from(bookFormats)
      .where(eq(bookFormats.id, input.formatId))
      .limit(1);

    if (!format) return { ok: false, error: 'الصيغة غير موجودة.' };
    if (format.isDigital || format.stock === null) {
      return { ok: false, error: 'النسخ الرقمية لا تُدار بالمخزون.' };
    }
    if (!Number.isInteger(input.quantity) || input.quantity < 0) {
      return { ok: false, error: 'الكمية يجب أن تكون عدداً صحيحاً موجباً.' };
    }

    let delta: number;
    if (input.type === 'ADJUSTMENT') {
      if (input.quantity < format.reserved) {
        return { ok: false, error: 'لا يمكن أن يكون المخزون أقل من الكمية المحجوزة للطلبات.' };
      }
      delta = input.quantity - format.stock;
    } else if (input.type === 'RESTOCK' || input.type === 'RETURN') {
      delta = input.quantity;
    } else {
      if (input.quantity > format.stock) {
        return { ok: false, error: 'الكمية التالفة أكبر من المخزون المتوفر.' };
      }
      delta = -input.quantity;
    }

    const newStock = format.stock + delta;
    await tx
      .update(bookFormats)
      .set({ stock: newStock })
      .where(eq(bookFormats.id, format.id));

    await tx.insert(inventoryMovements).values({
      bookFormatId: format.id,
      quantity: delta,
      type: input.type as InventoryMovementType,
      reason: input.reason || null,
      createdById: input.adminId ?? null,
    });

    return { ok: true, stock: newStock };
  });
}

export async function listMovements(filters: {
  formatId?: string;
  type?: string;
  page?: number;
  pageSize?: number;
}) {
  const conditions = [];
  if (filters.formatId) conditions.push(eq(inventoryMovements.bookFormatId, filters.formatId));
  if (filters.type && filters.type !== 'ALL') {
    conditions.push(eq(inventoryMovements.type, filters.type as InventoryMovementType));
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const pageSize = Math.min(Math.max(filters.pageSize ?? 25, 1), 100);
  const [{ total }] = await db
    .select({ total: count() })
    .from(inventoryMovements)
    .where(where);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);

  const items = await db
    .select({
      movement: inventoryMovements,
      format: bookFormats,
      book: books,
      orderNumber: orders.orderNumber,
    })
    .from(inventoryMovements)
    .innerJoin(bookFormats, eq(bookFormats.id, inventoryMovements.bookFormatId))
    .innerJoin(books, eq(books.id, bookFormats.bookId))
    .leftJoin(orders, eq(orders.id, inventoryMovements.orderId))
    .where(where)
    .orderBy(desc(inventoryMovements.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return { items, total, page, pageSize, totalPages };
}
