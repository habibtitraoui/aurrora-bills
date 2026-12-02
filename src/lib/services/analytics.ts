import { desc, eq, sql } from 'drizzle-orm';
import { bookFormats, books, db, orders } from '@/db';
import { appTimeZone } from '@/lib/env';
import { getWilayaName } from '@/lib/algeria';
import { getGeneral } from '@/lib/settings';
import { toNumber } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* Date ranges (Africa/Algiers calendar)                                       */
/* -------------------------------------------------------------------------- */

export type DatePreset =
  | 'today'
  | 'yesterday'
  | 'last7'
  | 'last30'
  | 'this_month'
  | 'last_month'
  | 'this_year'
  | 'custom'
  | 'all';

export const DATE_PRESETS: DatePreset[] = [
  'today',
  'yesterday',
  'last7',
  'last30',
  'this_month',
  'last_month',
  'this_year',
  'custom',
  'all',
];

export type DateRange = { preset: DatePreset; from: Date | null; to: Date | null };

const DAY_MS = 24 * 60 * 60 * 1000;

function zonedParts(date: Date) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: appTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

/** Offset of the application time zone at `date`, in milliseconds. */
function zoneOffset(date: Date): number {
  const p = zonedParts(date);
  const localAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return localAsUtc - date.getTime();
}

function startOfDay(date: Date): Date {
  const p = zonedParts(date);
  return new Date(Date.UTC(p.year, p.month - 1, p.day) - zoneOffset(date));
}

function startOfMonth(date: Date): Date {
  const p = zonedParts(date);
  return new Date(Date.UTC(p.year, p.month - 1, 1) - zoneOffset(date));
}

function startOfYear(date: Date): Date {
  const p = zonedParts(date);
  return new Date(Date.UTC(p.year, 0, 1) - zoneOffset(date));
}

function parseDate(value: string | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function resolveDateRange(
  preset: string | undefined,
  fromStr?: string,
  toStr?: string,
): DateRange {
  const now = new Date();
  const today = startOfDay(now);
  const normalized = (DATE_PRESETS.includes(preset as DatePreset) ? preset : 'last30') as DatePreset;

  switch (normalized) {
    case 'today':
      return { preset: normalized, from: today, to: null };
    case 'yesterday':
      return { preset: normalized, from: new Date(today.getTime() - DAY_MS), to: new Date(today.getTime() - 1) };
    case 'last7':
      return { preset: normalized, from: new Date(today.getTime() - 6 * DAY_MS), to: null };
    case 'last30':
      return { preset: normalized, from: new Date(today.getTime() - 29 * DAY_MS), to: null };
    case 'this_month':
      return { preset: normalized, from: startOfMonth(now), to: null };
    case 'last_month': {
      const thisMonth = startOfMonth(now);
      const previousMonth = startOfMonth(new Date(thisMonth.getTime() - 2 * DAY_MS));
      return { preset: normalized, from: previousMonth, to: new Date(thisMonth.getTime() - 1) };
    }
    case 'this_year':
      return { preset: normalized, from: startOfYear(now), to: null };
    case 'custom': {
      const from = parseDate(fromStr);
      const to = parseDate(toStr);
      return {
        preset: normalized,
        from: from ? startOfDay(from) : null,
        to: to ? new Date(startOfDay(to).getTime() + DAY_MS - 1) : null,
      };
    }
    case 'all':
    default:
      return { preset: 'all', from: null, to: null };
  }
}

/* -------------------------------------------------------------------------- */
/* Analytics                                                                   */
/* -------------------------------------------------------------------------- */

export type Analytics = Awaited<ReturnType<typeof getAnalytics>>;

export async function getAnalytics(range: DateRange) {
  const from = range.from;
  const to = range.to;
  const rangeSql = sql`${from ? sql`and o.created_at >= ${from}` : sql``}${to ? sql`and o.created_at <= ${to}` : sql``}`;
  const paymentRangeSql = sql`${from ? sql`and p.paid_at >= ${from}` : sql``}${to ? sql`and p.paid_at <= ${to}` : sql``}`;
  const general = await getGeneral();
  const threshold = general.lowStockThreshold;

  const [
    kpiRows,
    unitsRows,
    collectedRows,
    outstandingRows,
    dailyRows,
    bestSellerRows,
    seriesRows,
    formatRows,
    wilayaRows,
    inventoryRows,
    bookCountRows,
    customerCountRows,
    recentOrders,
  ] = await Promise.all([
    db.execute(sql`
      select
        count(*)::int as total_orders,
        count(*) filter (where o.status = 'PENDING')::int as pending_orders,
        count(*) filter (where o.status = 'CONFIRMED')::int as confirmed_orders,
        count(*) filter (where o.status = 'PREPARING')::int as preparing_orders,
        count(*) filter (where o.status = 'SHIPPED')::int as shipped_orders,
        count(*) filter (where o.status = 'DELIVERED')::int as delivered_orders,
        count(*) filter (where o.status = 'CANCELLED')::int as cancelled_orders,
        count(*) filter (where o.status = 'RETURNED')::int as returned_orders,
        coalesce(sum(o.total) filter (where o.status = 'DELIVERED'), 0)::float8 as revenue,
        coalesce(sum(o.total) filter (where o.status in ('PENDING','CONFIRMED','PREPARING','SHIPPED')), 0)::float8 as pending_revenue,
        coalesce(sum(o.total) filter (where o.status in ('CANCELLED','RETURNED')), 0)::float8 as cancelled_value
      from orders o
      where true ${rangeSql}
    `),
    db.execute(sql`
      select coalesce(sum(oi.quantity), 0)::int as units
      from order_items oi
      join orders o on o.id = oi.order_id
      where o.status = 'DELIVERED' ${rangeSql}
    `),
    db.execute(sql`
      select coalesce(sum(p.amount), 0)::float8 as collected
      from payments p
      where p.status = 'PAID' ${paymentRangeSql}
    `),
    db.execute(sql`
      select
        coalesce(sum(o.total), 0)::float8
        - coalesce((
            select sum(p.amount)
            from payments p
            join orders o2 on o2.id = p.order_id
            where p.status = 'PAID'
              and o2.status in ('PENDING','CONFIRMED','PREPARING','SHIPPED')
              ${sql`${from ? sql`and o2.created_at >= ${from}` : sql``}${to ? sql`and o2.created_at <= ${to}` : sql``}`}
          ), 0)::float8 as outstanding
      from orders o
      where o.status in ('PENDING','CONFIRMED','PREPARING','SHIPPED') ${rangeSql}
    `),
    db.execute(sql`
      select
        to_char(o.created_at at time zone 'Africa/Algiers', 'YYYY-MM-DD') as day,
        count(*)::int as orders,
        coalesce(sum(o.total) filter (where o.status = 'DELIVERED'), 0)::float8 as revenue
      from orders o
      where true ${rangeSql}
      group by 1
      order by 1
    `),
    db.execute(sql`
      select
        oi.title_snapshot as title,
        sum(oi.quantity)::int as units,
        sum(oi.line_total)::float8 as revenue
      from order_items oi
      join orders o on o.id = oi.order_id
      where o.status not in ('CANCELLED','RETURNED') ${rangeSql}
      group by 1
      order by units desc, revenue desc
      limit 10
    `),
    db.execute(sql`
      select
        coalesce(s.name, 'بدون سلسلة') as name,
        sum(oi.quantity)::int as units,
        sum(oi.line_total)::float8 as revenue
      from order_items oi
      join orders o on o.id = oi.order_id
      left join books b on b.id = oi.book_id
      left join series_books sb on sb.book_id = b.id
      left join book_series s on s.id = sb.series_id
      where o.status not in ('CANCELLED','RETURNED') ${rangeSql}
      group by 1
      order by revenue desc
    `),
    db.execute(sql`
      select
        oi.format_snapshot as name,
        sum(oi.quantity)::int as units,
        sum(oi.line_total)::float8 as revenue
      from order_items oi
      join orders o on o.id = oi.order_id
      where o.status not in ('CANCELLED','RETURNED') ${rangeSql}
      group by 1
      order by revenue desc
    `),
    db.execute(sql`
      select
        o.wilaya as wilaya,
        count(*)::int as orders,
        coalesce(sum(o.total), 0)::float8 as revenue
      from orders o
      where o.status not in ('CANCELLED','RETURNED') ${rangeSql}
      group by 1
      order by orders desc
      limit 12
    `),
    db.execute(sql`
      select
        coalesce(sum(stock - reserved) filter (where not is_digital), 0)::int as available_stock,
        count(*) filter (where not is_digital and (stock - reserved) > 0 and (stock - reserved) <= ${threshold})::int as low_stock,
        count(*) filter (where not is_digital and (stock - reserved) <= 0)::int as out_of_stock,
        count(*) filter (where not is_digital)::int as physical_formats
      from book_formats
    `),
    db.execute(sql`
      select
        count(*)::int as total,
        count(*) filter (where publication_status = 'PUBLISHED')::int as published
      from books
    `),
    db.execute(sql`select count(*)::int as total from customers`),
    db.query.orders.findMany({
      orderBy: [desc(orders.createdAt)],
      with: { items: true },
      limit: 6,
    }),
  ]);

  const kpi = (kpiRows.rows[0] ?? {}) as Record<string, number>;
  const inventory = (inventoryRows.rows[0] ?? {}) as Record<string, number>;
  const bookCounts = (bookCountRows.rows[0] ?? {}) as Record<string, number>;
  const customerCount = (customerCountRows.rows[0] ?? {}) as Record<string, number>;

  const daily = (dailyRows.rows as { day: string; orders: number; revenue: number }[]).map((row) => ({
    day: row.day,
    orders: Number(row.orders),
    revenue: Number(row.revenue),
  }));

  return {
    range,
    kpis: {
      totalOrders: Number(kpi.total_orders ?? 0),
      pendingOrders: Number(kpi.pending_orders ?? 0),
      confirmedOrders: Number(kpi.confirmed_orders ?? 0),
      preparingOrders: Number(kpi.preparing_orders ?? 0),
      shippedOrders: Number(kpi.shipped_orders ?? 0),
      deliveredOrders: Number(kpi.delivered_orders ?? 0),
      cancelledOrders: Number(kpi.cancelled_orders ?? 0),
      returnedOrders: Number(kpi.returned_orders ?? 0),
      revenue: Number(kpi.revenue ?? 0),
      pendingRevenue: Number(kpi.pending_revenue ?? 0),
      cancelledValue: Number(kpi.cancelled_value ?? 0),
      unitsSold: Number((unitsRows.rows[0] as { units?: number })?.units ?? 0),
      collected: Number((collectedRows.rows[0] as { collected?: number })?.collected ?? 0),
      outstanding: Math.max(0, Number((outstandingRows.rows[0] as { outstanding?: number })?.outstanding ?? 0)),
      booksCount: Number(bookCounts.total ?? 0),
      publishedBooksCount: Number(bookCounts.published ?? 0),
      availableStock: Number(inventory.available_stock ?? 0),
      lowStockCount: Number(inventory.low_stock ?? 0),
      outOfStockCount: Number(inventory.out_of_stock ?? 0),
      physicalFormats: Number(inventory.physical_formats ?? 0),
      customersCount: Number(customerCount.total ?? 0),
    },
    daily: fillDailySeries(daily, range),
    bestSellers: (bestSellerRows.rows as { title: string; units: number; revenue: number }[]).map((row) => ({
      title: row.title,
      units: Number(row.units),
      revenue: Number(row.revenue),
    })),
    salesBySeries: (seriesRows.rows as { name: string; units: number; revenue: number }[]).map((row) => ({
      name: row.name,
      units: Number(row.units),
      revenue: Number(row.revenue),
    })),
    salesByFormat: (formatRows.rows as { name: string; units: number; revenue: number }[]).map((row) => ({
      name: row.name,
      units: Number(row.units),
      revenue: Number(row.revenue),
    })),
    ordersByWilaya: (wilayaRows.rows as { wilaya: string; orders: number; revenue: number }[]).map((row) => ({
      code: row.wilaya,
      name: getWilayaName(row.wilaya, 'ar'),
      orders: Number(row.orders),
      revenue: Number(row.revenue),
    })),
    recentOrders,
    lowStockThreshold: threshold,
  };
}

/** Adds zero-valued days so charts show a continuous timeline. */
function fillDailySeries(
  rows: { day: string; orders: number; revenue: number }[],
  range: DateRange,
): { day: string; orders: number; revenue: number }[] {
  if (rows.length === 0) return [];
  const first = range.from ?? new Date(`${rows[0].day}T00:00:00Z`);
  const lastDay = rows[rows.length - 1].day;
  const last = range.to ?? new Date(`${lastDay}T00:00:00Z`);
  const spanDays = Math.round((last.getTime() - first.getTime()) / DAY_MS);
  if (spanDays < 0 || spanDays > 366) return rows;

  const byDay = new Map(rows.map((row) => [row.day, row]));
  const result: { day: string; orders: number; revenue: number }[] = [];
  const cursor = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), first.getUTCDate()),
  );
  const end = new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), last.getUTCDate()));

  while (cursor.getTime() <= end.getTime()) {
    const key = cursor.toISOString().slice(0, 10);
    result.push(byDay.get(key) ?? { day: key, orders: 0, revenue: 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return result;
}

/** Low-stock formats for the dashboard widget. */
export async function getLowStockFormats(limit = 6) {
  const general = await getGeneral();
  const rows = await db
    .select({ format: bookFormats, book: books })
    .from(bookFormats)
    .innerJoin(books, eq(books.id, bookFormats.bookId))
    .where(sql`not ${bookFormats.isDigital} and (${bookFormats.stock} - ${bookFormats.reserved}) <= ${general.lowStockThreshold}`)
    .orderBy(sql`${bookFormats.stock} - ${bookFormats.reserved}`)
    .limit(limit);

  return rows.map(({ format, book }) => ({
    formatId: format.id,
    bookId: book.id,
    bookTitle: book.title,
    formatLabel: format.label ?? format.type,
    stock: format.stock ?? 0,
    reserved: format.reserved,
    available: Math.max(0, (format.stock ?? 0) - format.reserved),
  }));
}

