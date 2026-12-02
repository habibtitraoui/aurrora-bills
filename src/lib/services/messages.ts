import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { contactMessages, db, type MessageStatus } from '@/db';

export async function listMessages(filters: { status?: string; q?: string; page?: number; pageSize?: number }) {
  const conditions = [];
  if (filters.status && filters.status !== 'ALL') {
    conditions.push(eq(contactMessages.status, filters.status as MessageStatus));
  }
  if (filters.q?.trim()) {
    const pattern = `%${filters.q.trim().replace(/[%_\\]/g, '\\$&')}%`;
    conditions.push(
      or(
        ilike(contactMessages.name, pattern),
        ilike(contactMessages.email, pattern),
        ilike(contactMessages.phone, pattern),
        ilike(contactMessages.subject, pattern),
        ilike(contactMessages.message, pattern),
      ),
    );
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const pageSize = Math.min(Math.max(filters.pageSize ?? 20, 1), 100);
  const [totals] = await db.select({ total: count() }).from(contactMessages).where(where);
  const total = Number(totals?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);

  const items = await db
    .select()
    .from(contactMessages)
    .where(where)
    .orderBy(desc(contactMessages.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const statusRows = await db
    .select({ status: contactMessages.status, total: count() })
    .from(contactMessages)
    .groupBy(contactMessages.status);
  const counts = statusRows.reduce<Record<string, number>>((map, row) => {
    map[row.status] = Number(row.total);
    return map;
  }, {});

  return { items, total, page, pageSize, totalPages, counts };
}

export async function getNewMessagesCount(): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(contactMessages)
    .where(eq(contactMessages.status, 'NEW'));
  return Number(row?.total ?? 0);
}

export async function getMessage(id: string) {
  const [row] = await db.select().from(contactMessages).where(eq(contactMessages.id, id)).limit(1);
  return row ?? null;
}
