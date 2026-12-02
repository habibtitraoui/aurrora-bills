/**
 * End-to-end check of the business layer against a seeded database.
 *
 *   npm run db:setup && npm run smoke
 *
 * Exercises catalog views, cart quoting, order creation, the status workflow,
 * inventory reservations, payments, reviews and analytics, then cleans up.
 */
import 'dotenv/config';
import { eq, sql } from 'drizzle-orm';
import {
  bookFormats,
  customers,
  db,
  deliveries,
  orderItems,
  orderStatusHistory,
  orders,
  payments,
  pool,
  reviews,
} from '../src/db';
import { getDictionary } from '../src/i18n';
import { getFeaturedBooks, getSeriesList, listBooks } from '../src/lib/services/catalog';
import { createOrder, getOrderForGuest, quoteCart } from '../src/lib/services/commerce';
import { changeOrderStatus, listOrders, recordPayment } from '../src/lib/services/orders';
import { getAnalytics, resolveDateRange } from '../src/lib/services/analytics';
import { adjustInventory, listInventory } from '../src/lib/services/inventory';
import { submitReview } from '../src/lib/services/content';
import { listCustomers } from '../src/lib/services/customers';

const assert = (condition: unknown, message: string) => {
  if (!condition) throw new Error(`ASSERT FAILED: ${message}`);
  console.log(`  ok — ${message}`);
};

async function main() {
  const dict = getDictionary('ar');

  console.log('catalog');
  const featured = await getFeaturedBooks('ar', dict);
  assert(featured.length === 1, 'one featured (demo) book');
  const demo = featured[0];
  assert(demo.price === 1200, 'demo price 1200');
  assert(demo.formats[0].availableQuantity === 10, 'demo stock 10');
  const list = await listBooks({ q: 'تجريبي' }, 'ar', dict);
  assert(list.total === 1, 'search finds the demo book');
  const seriesList = await getSeriesList('ar', dict);
  assert(seriesList.length === 1 && seriesList[0].bookCount === 0, 'series has no published books yet');

  console.log('quote');
  const formatId = demo.formats[0].id;
  const quote = await quoteCart({
    items: [{ formatId, quantity: 2 }],
    wilayaCode: '16',
    deliveryMethod: 'HOME',
    locale: 'ar',
  });
  assert(quote.subtotal === 2400, 'subtotal 2400');
  assert(quote.deliveryFee === 500, 'Algiers home fee 500');
  assert(quote.total === 2900, 'total 2900');
  const tooMany = await quoteCart({ items: [{ formatId, quantity: 11 }], locale: 'ar' });
  assert(tooMany.hasIssues, 'over-stock quantity is flagged');

  console.log('order');
  const created = await createOrder({
    fullName: 'عميل اختبار',
    phone: '0550123456',
    email: 'test@example.com',
    wilayaCode: '16',
    commune: 'الجزائر الوسطى',
    address: 'شارع الاستقلال رقم 10',
    instructions: '',
    deliveryMethod: 'HOME',
    paymentMethod: 'CASH_ON_DELIVERY',
    discountCode: '',
    items: [{ formatId, quantity: 2 }],
    locale: 'ar',
  });
  assert(created.ok, 'order created');
  if (!created.ok) return;
  console.log('  order number', created.orderNumber);

  let [format] = await db.select().from(bookFormats).where(eq(bookFormats.id, formatId));
  assert(format.reserved === 2 && format.stock === 10, 'stock reserved (10 on hand, 2 reserved)');

  const guest = await getOrderForGuest(created.orderNumber, created.accessToken);
  assert(!!guest && guest.items.length === 1, 'guest can read the order with the token');
  assert(guest!.items[0].titleSnapshot === demo.title, 'title snapshot stored');
  const wrongToken = await getOrderForGuest(created.orderNumber, 'nope');
  assert(!wrongToken, 'wrong token is rejected');

  const cancelled = await createOrder({
    fullName: 'عميل اختبار',
    phone: '0550123456',
    email: '',
    wilayaCode: '31',
    commune: 'وهران',
    address: 'حي الصديقية',
    instructions: '',
    deliveryMethod: 'DESK',
    paymentMethod: 'CASH_ON_DELIVERY',
    discountCode: '',
    items: [{ formatId, quantity: 3 }],
    locale: 'ar',
  });
  assert(cancelled.ok, 'second order created');
  if (!cancelled.ok) return;

  const orderRows = await listOrders({ q: created.orderNumber });
  const orderId = orderRows.items[0].id;
  const secondId = (await listOrders({ q: cancelled.orderNumber })).items[0].id;

  assert((await changeOrderStatus({ orderId: secondId, status: 'CANCELLED' })).ok, 'cancel second order');
  [format] = await db.select().from(bookFormats).where(eq(bookFormats.id, formatId));
  assert(format.reserved === 2, 'cancelled order released its reservation');

  assert((await changeOrderStatus({ orderId, status: 'CONFIRMED' })).ok, 'confirm');
  assert((await changeOrderStatus({ orderId, status: 'PREPARING' })).ok, 'prepare');
  const bad = await changeOrderStatus({ orderId, status: 'DELIVERED' });
  assert(!bad.ok, 'cannot skip SHIPPED');
  assert((await changeOrderStatus({ orderId, status: 'SHIPPED' })).ok, 'ship');
  [format] = await db.select().from(bookFormats).where(eq(bookFormats.id, formatId));
  assert(format.stock === 8 && format.reserved === 0, 'shipping deducted stock (8 on hand)');
  assert((await changeOrderStatus({ orderId, status: 'DELIVERED' })).ok, 'deliver');
  assert((await recordPayment({ orderId, amount: 2900, method: 'CASH_ON_DELIVERY' })).ok, 'payment recorded');
  const paid = (await listOrders({ q: created.orderNumber })).items[0];
  assert(paid.paymentStatus === 'PAID', 'payment status is PAID');

  console.log('price change does not affect history');
  await db.update(bookFormats).set({ price: '1500.00' }).where(eq(bookFormats.id, formatId));
  const after = await getOrderForGuest(created.orderNumber, created.accessToken);
  assert(Number(after!.items[0].unitPrice) === 1200, 'order item keeps the old unit price');
  assert(Number(after!.items[0].lineTotal) === 2400, 'order item keeps the old line total');
  await db.update(bookFormats).set({ price: '1200.00' }).where(eq(bookFormats.id, formatId));

  console.log('inventory');
  const adjust = await adjustInventory({ formatId, type: 'RESTOCK', quantity: 5, reason: 'test' });
  assert(adjust.ok && adjust.stock === 13, 'restock +5');
  const inventory = await listInventory({ filter: 'all' });
  assert(inventory.total === 5, 'five formats in inventory');

  console.log('reviews');
  const review = await submitReview({
    bookId: demo.id,
    customerName: 'قارئ',
    rating: 5,
    title: '',
    text: 'كتاب تجريبي جميل جداً ومفيد للاختبار.',
    orderNumber: created.orderNumber,
    phone: '0550123456',
    locale: 'ar',
  });
  assert(review.ok && review.verified, 'verified-purchase review');
  const unmatched = await submitReview({
    bookId: demo.id,
    customerName: 'قارئ',
    rating: 4,
    title: '',
    text: 'محاولة برقم طلب خاطئ.',
    orderNumber: 'AB-00000000-9999',
    phone: '0550123456',
    locale: 'ar',
  });
  assert(!unmatched.ok, 'wrong order number is rejected');

  console.log('analytics');
  const analytics = await getAnalytics(resolveDateRange('last30'));
  console.log('  kpis', JSON.stringify(analytics.kpis));
  assert(analytics.kpis.totalOrders === 2, 'two orders in range');
  assert(analytics.kpis.deliveredOrders === 1 && analytics.kpis.cancelledOrders === 1, 'status split');
  assert(analytics.kpis.revenue === 2900, 'revenue only from delivered order');
  assert(analytics.kpis.collected === 2900, 'collected payment');
  assert(analytics.bestSellers[0].units === 2, 'best seller units (cancelled excluded)');
  assert(analytics.ordersByWilaya.length === 1, 'orders by wilaya excludes cancelled');

  const customers = await listCustomers({});
  assert(customers.total === 1 && customers.items[0].stats.orderCount === 1, 'one customer with one active order');

  console.log('cleanup');
  // Raw statements: avoids ordering surprises with FK constraints.
  for (const table of [
    'reviews',
    'payments',
    'deliveries',
    'order_status_history',
    'order_items',
    'orders',
    'customer_addresses',
    'customers',
  ]) {
    await db.execute(sql.raw(`delete from ${table}`));
  }
  await db.execute(sql`delete from inventory_movements where reason = 'test' or reason like 'مخزون%'`);
  await db.update(bookFormats).set({ stock: 10, reserved: 0 }).where(eq(bookFormats.id, formatId));
  console.log('all good');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
