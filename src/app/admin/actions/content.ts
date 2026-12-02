'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdminPage } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { deleteSetting, localizedContent, setSetting, sharedSettings, type LocalizedKey, type SharedKey } from '@/lib/settings';
import { deleteAnnouncement, saveAnnouncement } from '@/lib/services/news-admin';
import { eq } from 'drizzle-orm';
import { contactMessages, db, type AnnouncementStatus, type AnnouncementType } from '@/db';
import type { ActionResult } from './orders';
import { locales, type Locale } from '@/i18n/config';

/* -------------------------------------------------------------------------- */
/* News / announcements                                                        */
/* -------------------------------------------------------------------------- */

const translationSchema = z.object({
  title: z.string().max(300).optional().default(''),
  excerpt: z.string().max(1200).optional().default(''),
  content: z.string().max(60000).optional().default(''),
  eventLocation: z.string().max(200).optional().default(''),
});

export async function saveAnnouncementAction(input: {
  id?: string;
  slug?: string;
  type: AnnouncementType;
  title: string;
  excerpt?: string;
  content: string;
  coverUrl?: string;
  status: AnnouncementStatus;
  publishedAt?: string | null;
  eventDate?: string | null;
  eventLocation?: string;
  isFeatured: boolean;
  campaignSlug?: string;
  relatedBookId?: string | null;
  translations: { fr: z.infer<typeof translationSchema>; en: z.infer<typeof translationSchema> };
}): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const admin = await requireAdminPage();
  const parsed = z
    .object({
      id: z.string().uuid().optional(),
      slug: z.string().max(120).optional(),
      type: z.enum(['RELEASE', 'EXHIBITION', 'SIGNING', 'NEWS', 'WRITING', 'PROJECT', 'CAMPAIGN']),
      title: z.string().trim().min(2).max(300),
      excerpt: z.string().max(1200).optional(),
      content: z.string().trim().min(2),
      coverUrl: z.string().max(600).optional(),
      status: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED']),
      publishedAt: z.string().optional().nullable(),
      eventDate: z.string().optional().nullable(),
      eventLocation: z.string().max(200).optional(),
      isFeatured: z.boolean(),
      campaignSlug: z.string().max(80).optional(),
      relatedBookId: z.string().uuid().nullable().optional(),
      translations: z.object({ fr: translationSchema, en: translationSchema }),
    })
    .safeParse(input);

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'تحقق من الحقول المطلوبة.' };
  }

  const result = await saveAnnouncement(parsed.data);
  if (!result.ok) {
    return {
      ok: false,
      message: result.error === 'DUPLICATE_SLUG' ? 'الرابط مستخدم مسبقًا، اختر رابطًا آخر.' : 'تعذّر الحفظ.',
    };
  }

  await logAudit({
    adminId: admin.id,
    action: parsed.data.id ? 'announcement.update' : 'announcement.create',
    entity: 'announcement',
    entityId: result.id,
    metadata: { title: parsed.data.title, status: parsed.data.status },
  });

  revalidatePath('/admin/news');
  revalidatePath(`/admin/news/${result.id}`);
  revalidatePath('/news');
  revalidatePath('/[locale]/news');
  return { ok: true, id: result.id };
}

export async function deleteAnnouncementAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const parsed = z.object({ id: z.string().uuid() }).safeParse({ id: formData.get('id') });
  if (!parsed.success) return { ok: false, message: 'بيانات غير صالحة.' };

  await deleteAnnouncement(parsed.data.id);
  await logAudit({ adminId: admin.id, action: 'announcement.delete', entity: 'announcement', entityId: parsed.data.id });
  revalidatePath('/admin/news');
  revalidatePath('/[locale]/news');
  return { ok: true, message: 'تم حذف الخبر.' };
}

/* -------------------------------------------------------------------------- */
/* Site content                                                                */
/* -------------------------------------------------------------------------- */

export async function saveContentAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const key = formData.get('key');
  const locale = formData.get('locale');
  const mode = formData.get('mode') ?? 'save';

  if (typeof key !== 'string' || !(key in localizedContent)) {
    return { ok: false, message: 'كتلة محتوى غير معروفة.' };
  }
  if (typeof locale !== 'string' || !locales.includes(locale as Locale)) {
    return { ok: false, message: 'لغة غير مدعومة.' };
  }

  const localizedKey = key as LocalizedKey;
  const typedLocale = locale as Locale;

  if (mode === 'reset') {
    const stored = await db.query.siteSettings.findFirst({
      where: (table, { eq: equals }) => equals(table.key, localizedKey),
    });
    const value = { ...(stored?.value ?? {}) } as Record<string, unknown>;
    delete value[typedLocale];
    if (Object.keys(value).length === 0) {
      await deleteSetting(localizedKey);
    } else {
      await setSetting(localizedKey, value, admin.id);
    }
    await logAudit({ adminId: admin.id, action: 'content.reset', entity: 'site_setting', entityId: localizedKey });
    revalidatePath('/admin/content');
    revalidatePath('/', 'layout');
    return { ok: true, message: 'تمت استعادة النص الافتراضي لهذه اللغة.' };
  }

  const payloadRaw = formData.get('payload');
  if (typeof payloadRaw !== 'string') return { ok: false, message: 'بيانات غير صالحة.' };

  let payload: unknown;
  try {
    payload = JSON.parse(payloadRaw);
  } catch {
    return { ok: false, message: 'بيانات غير صالحة.' };
  }

  const { schema } = localizedContent[localizedKey];
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: `تحقق من الحقل «${issue.path.join('.')}»: ${issue.message}` };
  }

  const stored = await db.query.siteSettings.findFirst({
    where: (table, { eq: equals }) => equals(table.key, localizedKey),
  });
  const value = { ...(stored?.value ?? {}), [typedLocale]: parsed.data };
  await setSetting(localizedKey, value, admin.id);

  await logAudit({
    adminId: admin.id,
    action: 'content.update',
    entity: 'site_setting',
    entityId: localizedKey,
    metadata: { locale: typedLocale },
  });

  revalidatePath('/admin/content');
  revalidatePath('/', 'layout');
  return { ok: true, message: 'تم تحديث المحتوى.' };
}

export async function saveSharedSettingsAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const key = formData.get('key');
  if (typeof key !== 'string' || !(key in sharedSettings)) {
    return { ok: false, message: 'إعدادات غير معروفة.' };
  }

  const sharedKey = key as SharedKey;
  const payloadRaw = formData.get('payload');
  if (typeof payloadRaw !== 'string') return { ok: false, message: 'بيانات غير صالحة.' };

  let payload: unknown;
  try {
    payload = JSON.parse(payloadRaw);
  } catch {
    return { ok: false, message: 'بيانات غير صالحة.' };
  }

  const { schema } = sharedSettings[sharedKey];
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? 'بيانات غير صالحة.' };
  }

  await setSetting(sharedKey, parsed.data as Record<string, unknown>, admin.id);
  await logAudit({ adminId: admin.id, action: 'settings.update', entity: 'site_setting', entityId: sharedKey });
  revalidatePath('/admin/settings');
  revalidatePath('/', 'layout');
  return { ok: true, message: 'تم حفظ الإعدادات.' };
}

/* -------------------------------------------------------------------------- */
/* Contact inbox                                                               */
/* -------------------------------------------------------------------------- */

export async function updateMessageStatusAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const parsed = z
    .object({ id: z.string().uuid(), status: z.enum(['NEW', 'READ', 'REPLIED']) })
    .safeParse({ id: formData.get('id'), status: formData.get('status') });
  if (!parsed.success) return { ok: false, message: 'بيانات غير صالحة.' };

  await db.update(contactMessages).set({ status: parsed.data.status }).where(eq(contactMessages.id, parsed.data.id));
  await logAudit({
    adminId: admin.id,
    action: 'message.status',
    entity: 'contact_message',
    entityId: parsed.data.id,
    metadata: { status: parsed.data.status },
  });
  revalidatePath('/admin/messages');
  return { ok: true, message: 'تم تحديث حالة الرسالة.' };
}

export async function deleteMessageAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdminPage();
  const parsed = z.object({ id: z.string().uuid() }).safeParse({ id: formData.get('id') });
  if (!parsed.success) return { ok: false, message: 'بيانات غير صالحة.' };

  await db.delete(contactMessages).where(eq(contactMessages.id, parsed.data.id));
  await logAudit({ adminId: admin.id, action: 'message.delete', entity: 'contact_message', entityId: parsed.data.id });
  revalidatePath('/admin/messages');
  return { ok: true, message: 'تم حذف الرسالة.' };
}
