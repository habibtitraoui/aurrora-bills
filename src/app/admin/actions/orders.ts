'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdminPage } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import {
  changeOrderStatus,
  recordPayment,
  setPaymentStatus,
  updateDelivery,
  updateOrderNotes,
} from '@/lib/services/orders';
import type { OrderStatus, PaymentMethod, PaymentStatus } from '@/db';

const statusSchema = z.enum([
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
]);

export type ActionResult = { ok: boolean; message: string };

function fail(message: string): ActionResult {
  return { ok: false, message };
}

function done(message: string): ActionResult {
  return { ok: true, message };
}

export async function changeStatusAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const parsed = z
    .object({
      orderId: z.string().uuid(),
      status: statusSchema,
      note: z.string().trim().max(500).optional(),
    })
    .safeParse({
      orderId: formData.get('orderId'),
      status: formData.get('status'),
      note: formData.get('note') ?? undefined,
    });

  if (!parsed.success) return fail('بيانات غير صالحة.');

  const result = await changeOrderStatus({
    orderId: parsed.data.orderId,
    status: parsed.data.status as OrderStatus,
    note: parsed.data.note || null,
    adminId: admin.id,
  });

  if (!result.ok) return fail(result.error);

  await logAudit({
    adminId: admin.id,
    action: 'order.status',
    entity: 'order',
    entityId: parsed.data.orderId,
    metadata: { status: parsed.data.status },
  });

  revalidatePath('/admin/orders');
  revalidatePath(`/admin/orders/${parsed.data.orderId}`);
  revalidatePath('/admin');
  return done('تم تغيير حالة الطلب.');
}

export async function recordPaymentAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const parsed = z
    .object({
      orderId: z.string().uuid(),
      amount: z.coerce.number().positive(),
      method: z.enum(['CASH_ON_DELIVERY', 'BANK_TRANSFER', 'POSTAL_TRANSFER']),
      reference: z.string().trim().max(120).optional(),
      notes: z.string().trim().max(500).optional(),
    })
    .safeParse({
      orderId: formData.get('orderId'),
      amount: formData.get('amount'),
      method: formData.get('method'),
      reference: formData.get('reference') ?? undefined,
      notes: formData.get('notes') ?? undefined,
    });

  if (!parsed.success) return fail('تحقق من مبلغ الدفعة وطريقة الدفع.');

  const result = await recordPayment({
    orderId: parsed.data.orderId,
    amount: parsed.data.amount,
    method: parsed.data.method as PaymentMethod,
    reference: parsed.data.reference || null,
    notes: parsed.data.notes || null,
  });

  if (!result.ok) return fail(result.error);

  await logAudit({
    adminId: admin.id,
    action: 'order.payment',
    entity: 'order',
    entityId: parsed.data.orderId,
    metadata: { amount: parsed.data.amount, method: parsed.data.method },
  });

  revalidatePath(`/admin/orders/${parsed.data.orderId}`);
  revalidatePath('/admin/orders');
  return done('تم تسجيل الدفعة.');
}

export async function setPaymentStatusAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const parsed = z
    .object({
      orderId: z.string().uuid(),
      status: z.enum(['PENDING', 'AWAITING_TRANSFER', 'PARTIALLY_PAID', 'PAID', 'FAILED', 'REFUNDED']),
    })
    .safeParse({ orderId: formData.get('orderId'), status: formData.get('status') });

  if (!parsed.success) return fail('بيانات غير صالحة.');

  const result = await setPaymentStatus({
    orderId: parsed.data.orderId,
    status: parsed.data.status as PaymentStatus,
  });
  if (!result.ok) return fail(result.error);

  await logAudit({
    adminId: admin.id,
    action: 'order.paymentStatus',
    entity: 'order',
    entityId: parsed.data.orderId,
    metadata: { status: parsed.data.status },
  });

  revalidatePath(`/admin/orders/${parsed.data.orderId}`);
  return done('تم تحديث حالة الدفع.');
}

export async function updateDeliveryAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const parsed = z
    .object({
      orderId: z.string().uuid(),
      provider: z.string().trim().max(120).optional(),
      trackingNumber: z.string().trim().max(120).optional(),
      estimatedDelivery: z.string().trim().max(120).optional(),
      status: z.enum(['PENDING', 'READY', 'SHIPPED', 'DELIVERED', 'RETURNED']).optional(),
    })
    .safeParse({
      orderId: formData.get('orderId'),
      provider: formData.get('provider') ?? undefined,
      trackingNumber: formData.get('trackingNumber') ?? undefined,
      estimatedDelivery: formData.get('estimatedDelivery') ?? undefined,
      status: formData.get('status') ?? undefined,
    });

  if (!parsed.success) return fail('بيانات غير صالحة.');

  const result = await updateDelivery({
    orderId: parsed.data.orderId,
    provider: parsed.data.provider || null,
    trackingNumber: parsed.data.trackingNumber || null,
    estimatedDelivery: parsed.data.estimatedDelivery || null,
    status: parsed.data.status,
  });
  if (!result.ok) return fail(result.error);

  await logAudit({
    adminId: admin.id,
    action: 'order.delivery',
    entity: 'order',
    entityId: parsed.data.orderId,
  });

  revalidatePath(`/admin/orders/${parsed.data.orderId}`);
  return done('تم تحديث بيانات التوصيل.');
}

export async function saveNotesAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const parsed = z
    .object({ orderId: z.string().uuid(), notes: z.string().max(2000) })
    .safeParse({ orderId: formData.get('orderId'), notes: formData.get('notes') ?? '' });

  if (!parsed.success) return fail('بيانات غير صالحة.');

  await updateOrderNotes(parsed.data.orderId, parsed.data.notes);
  await logAudit({
    adminId: admin.id,
    action: 'order.notes',
    entity: 'order',
    entityId: parsed.data.orderId,
  });
  revalidatePath(`/admin/orders/${parsed.data.orderId}`);
  return done('تم حفظ الملاحظات.');
}
