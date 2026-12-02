'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdminPage } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { deleteSeries, reorderSeriesBook, saveSeries, type SeriesInput } from '@/lib/services/series-admin';
import type { SeriesStatus } from '@/db';
import type { ActionResult } from './orders';

export async function saveSeriesAction(input: {
  id?: string;
  name: string;
  slug?: string;
  description?: string;
  coverUrl?: string;
  status: SeriesStatus;
  publicationInfo?: string;
  isFeatured: boolean;
  sortOrder: number;
  bookIds: string[];
  fr?: { name?: string; description?: string; publicationInfo?: string };
  en?: { name?: string; description?: string; publicationInfo?: string };
}): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const admin = await requireAdminPage();
  const result = await saveSeries(input as SeriesInput);
  if (!result.ok) {
    return { ok: false, message: result.error === 'NAME_REQUIRED' ? 'اسم السلسلة مطلوب.' : 'تعذّر الحفظ.' };
  }

  await logAudit({
    adminId: admin.id,
    action: input.id ? 'series.update' : 'series.create',
    entity: 'series',
    entityId: result.id,
    metadata: { name: input.name },
  });

  revalidatePath('/admin/series');
  revalidatePath(`/admin/series/${result.id}`);
  revalidatePath('/series');
  return { ok: true, id: result.id };
}

export async function reorderSeriesBookAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const parsed = z
    .object({
      seriesId: z.string().uuid(),
      bookId: z.string().uuid(),
      direction: z.enum(['up', 'down']),
    })
    .safeParse({
      seriesId: formData.get('seriesId'),
      bookId: formData.get('bookId'),
      direction: formData.get('direction'),
    });

  if (!parsed.success) return { ok: false, message: 'بيانات غير صالحة.' };

  await reorderSeriesBook(parsed.data);
  await logAudit({
    adminId: admin.id,
    action: 'series.reorder',
    entity: 'series',
    entityId: parsed.data.seriesId,
    metadata: parsed.data,
  });
  revalidatePath(`/admin/series/${parsed.data.seriesId}`);
  revalidatePath(`/series`);
  return { ok: true, message: 'تم تحديث الترتيب.' };
}

export async function deleteSeriesAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const parsed = z.object({ id: z.string().uuid() }).safeParse({ id: formData.get('id') });
  if (!parsed.success) return { ok: false, message: 'بيانات غير صالحة.' };

  const result = await deleteSeries(parsed.data.id);
  if (!result.ok) return { ok: false, message: 'لا يمكن حذف سلسلة تحتوي كتبًا.' };

  await logAudit({ adminId: admin.id, action: 'series.delete', entity: 'series', entityId: parsed.data.id });
  revalidatePath('/admin/series');
  return { ok: true, message: 'تم حذف السلسلة.' };
}
