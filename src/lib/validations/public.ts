import { z } from 'zod';
import type { Dictionary } from '@/i18n/dictionaries/ar';

export type ValidationMessages = Dictionary['validation'];

const defaultMessages: ValidationMessages = {
  required: 'هذا الحقل مطلوب.',
  email: 'أدخل بريداً إلكترونياً صحيحاً.',
  phone: 'أدخل رقم هاتف صحيحاً.',
  minLength: 'يجب ألا يقل عن {count} أحرف.',
  maxLength: 'يجب ألا يزيد عن {count} حرفاً.',
  min: 'القيمة الدنيا هي {count}.',
  max: 'القيمة القصوى هي {count}.',
  consent: 'يجب الموافقة للمتابعة.',
  rating: 'اختر تقييماً من نجمة إلى خمس نجوم.',
  book: 'اختر كتاباً.',
  quantity: 'الكمية يجب أن تكون بين 1 و {max}.',
};

const phoneRegex = /^[+\d][\d\s().-]{7,19}$/;

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`));

const localeEnum = z.enum(['ar', 'fr', 'en']);

export const cartItemSchema = z.object({
  formatId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1).max(50),
});

export function createCheckoutSchema(messages: ValidationMessages = defaultMessages) {
  return z.object({
    fullName: z
      .string()
      .trim()
      .min(2, fill(messages.minLength, { count: 2 }))
      .max(120, fill(messages.maxLength, { count: 120 })),
    phone: z.string().trim().regex(phoneRegex, messages.phone),
    email: z.string().trim().email(messages.email).or(z.literal('')).optional(),
    wilayaCode: z.string().regex(/^\d{2}$/, messages.required),
    commune: z
      .string()
      .trim()
      .min(2, fill(messages.minLength, { count: 2 }))
      .max(120, fill(messages.maxLength, { count: 120 })),
    address: z
      .string()
      .trim()
      .min(5, fill(messages.minLength, { count: 5 }))
      .max(400, fill(messages.maxLength, { count: 400 })),
    instructions: z.string().trim().max(600).optional().or(z.literal('')),
    deliveryMethod: z.enum(['HOME', 'DESK']),
    paymentMethod: z.enum(['CASH_ON_DELIVERY', 'BANK_TRANSFER', 'POSTAL_TRANSFER']),
    discountCode: z.string().trim().max(40).optional().or(z.literal('')),
    items: z.array(cartItemSchema).min(1).max(50),
    locale: localeEnum,
  });
}

export type CheckoutInput = z.infer<ReturnType<typeof createCheckoutSchema>>;

export function createReviewSchema(messages: ValidationMessages = defaultMessages) {
  return z.object({
    bookId: z.string().uuid(messages.book),
    customerName: z
      .string()
      .trim()
      .min(2, fill(messages.minLength, { count: 2 }))
      .max(80, fill(messages.maxLength, { count: 80 })),
    rating: z.coerce.number().int().min(1, messages.rating).max(5, messages.rating),
    title: z.string().trim().max(120).optional().or(z.literal('')),
    text: z
      .string()
      .trim()
      .min(10, fill(messages.minLength, { count: 10 }))
      .max(3000, fill(messages.maxLength, { count: 3000 })),
    orderNumber: z.string().trim().max(40).optional().or(z.literal('')),
    phone: z.string().trim().regex(phoneRegex, messages.phone).optional().or(z.literal('')),
    locale: localeEnum,
  });
}

export type ReviewInput = z.infer<ReturnType<typeof createReviewSchema>>;

export function createNewsletterSchema(messages: ValidationMessages = defaultMessages) {
  return z.object({
    email: z.string().trim().toLowerCase().email(messages.email),
    name: z.string().trim().max(120).optional().or(z.literal('')),
    consent: z.literal(true, { errorMap: () => ({ message: messages.consent }) }),
    locale: localeEnum,
    source: z.string().trim().max(60).optional().or(z.literal('')),
  });
}

export type NewsletterInput = z.infer<ReturnType<typeof createNewsletterSchema>>;

export function createContactSchema(messages: ValidationMessages = defaultMessages) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(2, fill(messages.minLength, { count: 2 }))
      .max(120, fill(messages.maxLength, { count: 120 })),
    email: z.string().trim().email(messages.email).or(z.literal('')).optional(),
    phone: z.string().trim().max(40).optional().or(z.literal('')),
    subject: z.string().trim().max(160).optional().or(z.literal('')),
    message: z
      .string()
      .trim()
      .min(10, fill(messages.minLength, { count: 10 }))
      .max(4000, fill(messages.maxLength, { count: 4000 })),
    locale: localeEnum,
  });
}

export type ContactInput = z.infer<ReturnType<typeof createContactSchema>>;

export function createQuoteSchema() {
  return z.object({
    items: z.array(cartItemSchema).max(50),
    discountCode: z.string().trim().max(40).optional().or(z.literal('')),
    wilayaCode: z.string().regex(/^\d{2}$/).optional().or(z.literal('')),
    deliveryMethod: z.enum(['HOME', 'DESK']).optional(),
    locale: localeEnum,
  });
}

export type QuoteInput = z.infer<ReturnType<typeof createQuoteSchema>>;
