'use server';

import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { requireAdminPage } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { categories, categoryTranslations, db } from '@/db';
import { adjustInventory } from '@/lib/services/inventory';
import { moderateReview } from '@/lib/services/reviews';
import { slugify } from '@/lib/utils';
import type { ActionResult } from './orders';

/* -------------------------------------------------------------------------- */
/* Inventory                                                                   */
/* -------------------------------------------------------------------------- */

export async function adjustStockAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const parsed = z
    .object({
      formatId: z.string().uuid(),
      type: z.enum(['RESTOCK', 'DAMAGE', 'RETURN', 'ADJUSTMENT']),
      quantity: z.coerce.number().int().min(0).max(100000),
      reason: z.string().trim().max(300).optional(),
    })
    .safeParse({
      formatId: formData.get('formatId'),
      type: formData.get('type'),
      quantity: formData.get('quantity'),
      reason: formData.get('reason') ?? undefined,
    });

  if (!parsed.success) return { ok: false, message: 'تحقق من الكمية ونوع الحركة.' };

  const result = await adjustInventory({ ...parsed.data, adminId: admin.id });
  if (!result.ok) return { ok: false, message: result.error };

  await logAudit({
    adminId: admin.id,
    action: 'inventory.adjust',
    entity: 'book_format',
    entityId: parsed.data.formatId,
    metadata: { ...parsed.data, stock: result.stock },
  });

  revalidatePath('/admin/inventory');
  revalidatePath('/admin');
  return { ok: true, message: `تم التحديث. المخزون الحالي: ${result.stock}` };
}

/* -------------------------------------------------------------------------- */
/* Categories                                                                  */
/* -------------------------------------------------------------------------- */

const categorySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, 'الاسم مطلوب').max(120),
  slug: z.string().trim().max(80).optional(),
  description: z.string().trim().max(600).optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  isActive: z.coerce.boolean().optional(),
  fr: z.string().trim().max(120).optional(),
  en: z.string().trim().max(120).optional(),
});

export async function saveCategoryAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const parsed = categorySchema.safeParse({
    id: (formData.get('id') as string) || undefined,
    name: formData.get('name'),
    slug: (formData.get('slug') as string) || undefined,
    description: (formData.get('description') as string) || undefined,
    sortOrder: formData.get('sortOrder') ?? undefined,
    isActive: formData.get('isActive') === 'on' || formData.get('isActive') === 'true',
    fr: (formData.get('fr') as string) || undefined,
    en: (formData.get('en') as string) || undefined,
  });

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'بيانات غير صالحة.' };
  }

  const data = parsed.data;
  const slug = data.slug?.trim() || slugify(data.name) || `category-${Date.now().toString(36)}`;

  try {
    let id = data.id;
    if (id) {
      await db
        .update(categories)
        .set({
          name: data.name,
          slug,
          description: data.description || null,
          sortOrder: data.sortOrder ?? 0,
          isActive: data.isActive ?? true,
        })
        .where(eq(categories.id, id));
    } else {
      const [created] = await db
        .insert(categories)
        .values({
          name: data.name,
          slug,
          description: data.description || null,
          sortOrder: data.sortOrder ?? 0,
          isActive: data.isActive ?? true,
        })
        .returning({ id: categories.id });
      id = created.id;
    }

    for (const [locale, name] of Object.entries({ fr: data.fr, en: data.en })) {
      await db
        .delete(categoryTranslations)
        .where(and(eq(categoryTranslations.categoryId, id), eq(categoryTranslations.locale, locale)));
      if (name) {
        await db.insert(categoryTranslations).values({ categoryId: id, locale, name });
      }
    }
  } catch {
    return { ok: false, message: 'قد يكون الرابط مستخدمًا مسبقًا. جرّب رابطًا آخر.' };
  }

  await logAudit({
    adminId: admin.id,
    action: data.id ? 'category.update' : 'category.create',
    entity: 'category',
    entityId: data.id ?? null,
    metadata: { name: data.name, slug },
  });

  revalidatePath('/admin/categories');
  revalidatePath('/books');
  return { ok: true, message: data.id ? 'تم تحديث التصنيف.' : 'تم إنشاء التصنيف.' };
}

export async function deleteCategoryAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const id = formData.get('id');
  if (typeof id !== 'string') return { ok: false, message: 'بيانات غير صالحة.' };

  const inUse = await db.execute<{ total: number }>(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (await import('drizzle-orm')).sql`select count(*)::int as total from books where category_id = ${id}`,
  );
  if (Number(inUse.rows[0]?.total ?? 0) > 0) {
    return { ok: false, message: 'لا يمكن حذف تصنيف يحتوي كتبًا. انقل الكتب أولاً.' };
  }

  await db.delete(categories).where(eq(categories.id, id));
  await logAudit({ adminId: admin.id, action: 'category.delete', entity: 'category', entityId: id });
  revalidatePath('/admin/categories');
  return { ok: true, message: 'تم حذف التصنيف.' };
}

/* -------------------------------------------------------------------------- */
/* Reviews                                                                     */
/* -------------------------------------------------------------------------- */

export async function moderateReviewAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const parsed = z
    .object({
      reviewId: z.string().uuid(),
      action: z.enum(['APPROVE', 'REJECT', 'HIDE', 'FEATURE', 'UNFEATURE']),
    })
    .safeParse({ reviewId: formData.get('reviewId'), action: formData.get('action') });

  if (!parsed.success) return { ok: false, message: 'بيانات غير صالحة.' };

  const result = await moderateReview(parsed.data);
  if (!result.ok) return { ok: false, message: 'التقييم غير موجود.' };

  await logAudit({
    adminId: admin.id,
    action: `review.${parsed.data.action.toLowerCase()}`,
    entity: 'review',
    entityId: parsed.data.reviewId,
  });

  revalidatePath('/admin/reviews');
  revalidatePath('/admin');
  revalidatePath('/reviews');
  return { ok: true, message: 'تم تحديث التقييم.' };
}
