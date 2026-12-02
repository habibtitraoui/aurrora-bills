import { z } from 'zod';

/**
 * Schemas for editable site content. They are used by the admin forms and
 * to validate stored values before they are merged with the defaults.
 */

const url = z.string().max(500);

export const heroSchema = z.object({
  eyebrow: z.string().max(120),
  title: z.string().min(1, 'العنوان مطلوب').max(160),
  subtitle: z.string().max(400),
  primaryCta: z.string().min(1, 'النص مطلوب').max(60),
  secondaryCta: z.string().min(1, 'النص مطلوب').max(60),
  backgroundUrl: url,
  featuredBookId: z.string().max(64),
  showFeaturedBook: z.boolean(),
});

export const homeAboutSchema = z.object({
  title: z.string().min(1, 'العنوان مطلوب').max(160),
  text: z.string().max(1200),
  portraitUrl: url,
  interests: z.array(z.string().max(80)).max(12),
});

export const newsletterContentSchema = z.object({
  title: z.string().min(1, 'العنوان مطلوب').max(160),
  subtitle: z.string().max(500),
});

export const aboutSchema = z.object({
  name: z.string().min(1, 'الاسم مطلوب').max(160),
  headline: z.string().max(240),
  portraitUrl: url,
  biography: z.string().max(20000),
  journey: z.string().max(10000),
  interests: z.array(z.string().max(80)).max(16),
  achievements: z.string().max(10000),
  events: z.string().max(10000),
});

export const footerSchema = z.object({
  tagline: z.string().max(400),
  copyright: z.string().max(240),
});

export const contactSchema = z.object({
  title: z.string().min(1, 'العنوان مطلوب').max(160),
  subtitle: z.string().max(500),
  email: z.string().email('بريد إلكتروني غير صحيح').or(z.literal('')),
  phone: z.string().max(60),
  address: z.string().max(400),
  hours: z.string().max(240),
  responseNote: z.string().max(240),
});

export const promoSchema = z.object({
  enabled: z.boolean(),
  text: z.string().max(240),
  ctaLabel: z.string().max(80),
  ctaUrl: z.string().max(500),
});

export const seoSchema = z.object({
  title: z.string().min(1, 'العنوان مطلوب').max(160),
  description: z.string().max(400),
  ogImage: url,
});

export const paymentMethodSettingSchema = z.object({
  enabled: z.boolean(),
  instructions: z.string().max(3000),
});

export const paymentsSchema = z.object({
  cod: paymentMethodSettingSchema,
  bankTransfer: paymentMethodSettingSchema,
  postalTransfer: paymentMethodSettingSchema,
});

export const socialSchema = z.object({
  instagram: z.string().max(300),
  facebook: z.string().max(300),
  tiktok: z.string().max(300),
  x: z.string().max(300),
  goodreads: z.string().max(300),
  youtube: z.string().max(300),
});

export const currencySchema = z.object({
  code: z.string().min(1).max(10),
  symbolAr: z.string().min(1).max(12),
  symbolLatin: z.string().min(1).max(12),
});

export const generalSchema = z.object({
  siteName: z.string().min(1, 'اسم الموقع مطلوب').max(120),
  siteNameAr: z.string().max(120),
  currency: currencySchema,
  freeDeliveryThreshold: z.coerce.number().min(0).max(10_000_000),
  lowStockThreshold: z.coerce.number().int().min(0).max(1000),
  reviewsRequireApproval: z.boolean(),
  orderNotificationEmail: z.string().email('بريد إلكتروني غير صحيح').or(z.literal('')),
});

export type HeroContent = z.infer<typeof heroSchema>;
export type HomeAboutContent = z.infer<typeof homeAboutSchema>;
export type NewsletterContent = z.infer<typeof newsletterContentSchema>;
export type AboutContent = z.infer<typeof aboutSchema>;
export type FooterContent = z.infer<typeof footerSchema>;
export type ContactContent = z.infer<typeof contactSchema>;
export type PromoContent = z.infer<typeof promoSchema>;
export type SeoContent = z.infer<typeof seoSchema>;
export type PaymentsContent = z.infer<typeof paymentsSchema>;
export type SocialLinks = z.infer<typeof socialSchema>;
export type GeneralSettings = z.infer<typeof generalSchema>;
