import { cache } from 'react';
import { eq } from 'drizzle-orm';
import { db, siteSettings } from '@/db';
import { locales, type Locale } from '@/i18n/config';
import {
  defaultAbout,
  defaultContact,
  defaultFooter,
  defaultGeneral,
  defaultHero,
  defaultHomeAbout,
  defaultNewsletter,
  defaultPayments,
  defaultPromo,
  defaultSeo,
  defaultSocial,
} from './content-defaults';
import {
  aboutSchema,
  contactSchema,
  footerSchema,
  generalSchema,
  heroSchema,
  homeAboutSchema,
  newsletterContentSchema,
  paymentsSchema,
  promoSchema,
  seoSchema,
  socialSchema,
  type AboutContent,
  type ContactContent,
  type FooterContent,
  type GeneralSettings,
  type HeroContent,
  type HomeAboutContent,
  type NewsletterContent,
  type PaymentsContent,
  type PromoContent,
  type SeoContent,
  type SocialLinks,
} from './validations/content';

/** Localized content blocks: stored as `{ ar, fr, en }` under one key. */
export const localizedContent = {
  'home.hero': { schema: heroSchema, defaults: defaultHero },
  'home.about': { schema: homeAboutSchema, defaults: defaultHomeAbout },
  'home.newsletter': { schema: newsletterContentSchema, defaults: defaultNewsletter },
  about: { schema: aboutSchema, defaults: defaultAbout },
  footer: { schema: footerSchema, defaults: defaultFooter },
  contact: { schema: contactSchema, defaults: defaultContact },
  promo: { schema: promoSchema, defaults: defaultPromo },
  seo: { schema: seoSchema, defaults: defaultSeo },
  payments: { schema: paymentsSchema, defaults: defaultPayments },
} as const;

export type LocalizedKey = keyof typeof localizedContent;

/** Settings that are the same in every language. */
export const sharedSettings = {
  social: { schema: socialSchema, defaults: defaultSocial },
  general: { schema: generalSchema, defaults: defaultGeneral },
} as const;

export type SharedKey = keyof typeof sharedSettings;

export type LocalizedContentMap = {
  'home.hero': HeroContent;
  'home.about': HomeAboutContent;
  'home.newsletter': NewsletterContent;
  about: AboutContent;
  footer: FooterContent;
  contact: ContactContent;
  promo: PromoContent;
  seo: SeoContent;
  payments: PaymentsContent;
};

export type SharedSettingsMap = {
  social: SocialLinks;
  general: GeneralSettings;
};

const loadSettings = cache(async (): Promise<Record<string, Record<string, unknown>>> => {
  const rows = await db.select().from(siteSettings);
  const map: Record<string, Record<string, unknown>> = {};
  for (const row of rows) {
    map[row.key] = row.value ?? {};
  }
  return map;
});

/** Effective localized content for one key: defaults merged with the stored override. */
export async function getContent<K extends LocalizedKey>(
  key: K,
  locale: Locale,
): Promise<LocalizedContentMap[K]> {
  const { schema, defaults } = localizedContent[key];
  const stored = (await loadSettings())[key] as
    | Partial<Record<Locale, unknown>>
    | undefined;
  const override = stored?.[locale];
  const parsed = schema.partial().safeParse(override);
  return {
    ...defaults[locale],
    ...(parsed.success ? parsed.data : {}),
  } as LocalizedContentMap[K];
}

/** Effective content for every locale (admin editor prefill). */
export async function getContentForAdmin<K extends LocalizedKey>(
  key: K,
): Promise<Record<Locale, LocalizedContentMap[K]>> {
  const result = {} as Record<Locale, LocalizedContentMap[K]>;
  for (const locale of locales) {
    result[locale] = await getContent(key, locale);
  }
  return result;
}

export async function getShared<K extends SharedKey>(key: K): Promise<SharedSettingsMap[K]> {
  const { schema, defaults } = sharedSettings[key];
  const stored = (await loadSettings())[key];
  const parsed = schema.partial().safeParse(stored);
  return { ...defaults, ...(parsed.success ? parsed.data : {}) } as SharedSettingsMap[K];
}

export async function getGeneral(): Promise<GeneralSettings> {
  return getShared('general');
}

export async function getSocial(): Promise<SocialLinks> {
  return getShared('social');
}

/* Typed shortcuts used across the public pages. */

export const getHero = (locale: Locale) => getContent('home.hero', locale);
export const getHomeAbout = (locale: Locale) => getContent('home.about', locale);
export const getNewsletter = (locale: Locale) => getContent('home.newsletter', locale);
export const getAbout = (locale: Locale) => getContent('about', locale);
export const getFooter = (locale: Locale) => getContent('footer', locale);
export const getContact = (locale: Locale) => getContent('contact', locale);
export const getPromo = (locale: Locale) => getContent('promo', locale);
export const getSeo = (locale: Locale) => getContent('seo', locale);
export const getPayments = (locale: Locale) => getContent('payments', locale);

/** Upserts one settings key. */
export async function setSetting(
  key: string,
  value: Record<string, unknown>,
  adminId?: string | null,
): Promise<void> {
  await db
    .insert(siteSettings)
    .values({ key, value, updatedById: adminId ?? null })
    .onConflictDoUpdate({
      target: siteSettings.key,
      set: { value, updatedById: adminId ?? null, updatedAt: new Date() },
    });
}

export async function deleteSetting(key: string): Promise<void> {
  await db.delete(siteSettings).where(eq(siteSettings.key, key));
}
