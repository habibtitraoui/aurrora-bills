import { getAdmin } from '@/lib/auth';
import { getOrderById } from '@/lib/services/orders';
import { getGeneral, getPayments, getSocial } from '@/lib/settings';
import { buildInvoicePdf, type InvoiceData } from '@/lib/pdf/invoice';
import { getWilayaLabel } from '@/lib/algeria';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Admin copy of the invoice: any order, protected by the admin session. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdmin();
  if (!admin) return new Response('Unauthorized', { status: 401 });

  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) return new Response('Not found', { status: 404 });

  const [general, payments, social] = await Promise.all([
    getGeneral(),
    getPayments('ar'),
    getSocial(),
  ]);

  const data: InvoiceData = {
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    wilaya: getWilayaLabel(order.wilaya, 'ar'),
    commune: order.delivery?.commune ?? '',
    address: order.delivery?.address ?? '',
    instructions: order.notes,
    items: order.items.map((item) => ({
      title: item.titleSnapshot,
      format: item.formatSnapshot,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      lineTotal: Number(item.lineTotal),
    })),
    subtotal: Number(order.subtotal),
    discount: Number(order.discountTotal),
    deliveryFee: Number(order.deliveryFee),
    total: Number(order.total),
    currencySymbol: general.currency.symbolAr,
    siteName: general.siteName,
    instagram: social.instagram,
    paymentInstructions:
      order.paymentMethod === 'BANK_TRANSFER'
        ? payments.bankTransfer.instructions
        : order.paymentMethod === 'POSTAL_TRANSFER'
          ? payments.postalTransfer.instructions
          : '',
    amountPaid: order.payments
      .filter((payment) => payment.status === 'PAID')
      .reduce((sum, payment) => sum + Number(payment.amount), 0),
  };

  const pdf = await buildInvoicePdf(data);

  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="invoice-${order.orderNumber}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
