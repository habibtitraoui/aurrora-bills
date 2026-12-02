import { and, count, desc, eq, ilike, inArray, notInArray, or, sql } from 'drizzle-orm';
import { customers, db, orders } from '@/db';
import { toNumber } from '@/lib/utils';

export type CustomerStats = {
  orderCount: number;
  totalSpent: number;
  lastOrderAt: Date | null;
};

export async function listCustomers(filters: { q?: string; page?: number; pageSize?: number }) {
  const conditions = [];
  if (filters.q?.trim()) {
    const pattern = `%${filters.q.trim().replace(/[%_\\]/g, '\\$&')}%`;
    conditions.push(
      or(
        ilike(customers.name, pattern),
        ilike(customers.phone, pattern),
        ilike(customers.email, pattern),
        ilike(customers.wilaya, pattern),
        ilike(customers.commune, pattern),
      ),
    );
  }
  const where = conditions.length ? and(...conditions) : undefined;
  const pageSize = Math.min(Math.max(filters.pageSize ?? 25, 1), 100);
  const [{ total }] = await db.select({ total: count() }).from(customers).where(where);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);

  const rows = await db
    .select()
    .from(customers)
    .where(where)
    .orderBy(desc(customers.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const stats = await getStatsForCustomers(rows.map((row) => row.id));

  return {
    items: rows.map((row) => ({ ...row, stats: stats.get(row.id) ?? emptyStats })),
    total,
    page,
    pageSize,
    totalPages,
  };
}

const emptyStats: CustomerStats = { orderCount: 0, totalSpent: 0, lastOrderAt: null };

async function getStatsForCustomers(ids: string[]): Promise<Map<string, CustomerStats>> {
  const map = new Map<string, CustomerStats>();
  if (ids.length === 0) return map;

  const rows = await db
    .select({
      customerId: orders.customerId,
      orderCount: sql<number>`count(*)::int`,
      totalSpent: sql<string>`coalesce(sum(${orders.total}), 0)`,
      lastOrderAt: sql<Date | null>`max(${orders.createdAt})`,
    })
    .from(orders)
    .where(and(inArray(orders.customerId, ids), notInArray(orders.status, ['CANCELLED', 'RETURNED'])))
    .groupBy(orders.customerId);

  for (const row of rows) {
    if (!row.customerId) continue;
    map.set(row.customerId, {
      orderCount: row.orderCount,
      totalSpent: toNumber(row.totalSpent),
      lastOrderAt: row.lastOrderAt ? new Date(row.lastOrderAt) : null,
    });
  }
  return map;
}

export async function getCustomerDetail(id: string) {
  const customer = await db.query.customers.findFirst({
    where: eq(customers.id, id),
    with: {
      orders: {
        orderBy: [desc(orders.createdAt)],
        with: { items: true },
      },
      addresses: true,
    },
  });
  if (!customer) return null;

  const stats = (await getStatsForCustomers([id])).get(id) ?? emptyStats;
  return { ...customer, stats };
}
