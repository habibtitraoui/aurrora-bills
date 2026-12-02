import { getOrderForGuest } from '@/lib/services/commerce';
import { getGeneral, getPayments, getSocial } from '@/lib/settings';
import { buildInvoicePdf, type InvoiceData } from '@/lib/pdf/invoice';
import { getWilayaLabel } from '@/lib/algeria';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Guest-accessible PDF invoice. Access requires the order's secret token
 * (`?t=…`), which is only ever shown to the customer who placed the order.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ number: string }> },
) {
  const { number } = await params;
  const token = new URL(request.url).searchParams.get('t');
  if (!token) return new Response('Not found', { status: 404 });

  const order = await getOrderForGuest(number, token);
  if (!order) return new Response('Not found', { status: 404 });

  const [general, payments, social] = await Promise.all([
    getGeneral(),
    getPayments('ar'),
    getSocial(),
  ]);

  const pdf = await buildInvoicePdf({
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      customerEmail: order.customerEmail,
      wilaya: getWilayaLabel(order.delivery?.wilaya ?? '', 'ar'),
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
    } satisfies InvoiceData);

  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="invoice-${order.orderNumber}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
