import type { Locale } from '@/i18n/config';
import type {
  AboutContent,
  ContactContent,
  FooterContent,
  GeneralSettings,
  HeroContent,
  HomeAboutContent,
  NewsletterContent,
  PaymentsContent,
  PromoContent,
  SeoContent,
  SocialLinks,
} from './validations/content';

/**
 * Default site copy. Everything here is placeholder content that the owner
 * replaces from the admin dashboard (محتوى الموقع). No facts about the author
 * are asserted beyond the brand information supplied in the project brief.
 */

export const defaultHero: Record<Locale, HeroContent> = {
  ar: {
    eyebrow: 'أورورا بيليس',
    title: 'Aurora Bills',
    subtitle: 'عالمٌ من النار والظلال، حيث تولد الحكايات من الرماد.',
    primaryCta: 'اكتشف الكتب',
    secondaryCta: 'تعرف على الكاتبة',
    backgroundUrl: '/images/hero.jpg',
    featuredBookId: '',
    showFeaturedBook: true,
  },
  fr: {
    eyebrow: 'Aurora Bills',
    title: 'Aurora Bills',
    subtitle: 'Un monde de feu et d’ombres, où les histoires naissent des cendres.',
    primaryCta: 'Découvrir les livres',
    secondaryCta: 'Découvrir l’autrice',
    backgroundUrl: '/images/hero.jpg',
    featuredBookId: '',
    showFeaturedBook: true,
  },
  en: {
    eyebrow: 'Aurora Bills',
    title: 'Aurora Bills',
    subtitle: 'A world of fire and shadow, where stories are born from the ashes.',
    primaryCta: 'Explore the books',
    secondaryCta: 'Meet the author',
    backgroundUrl: '/images/hero.jpg',
    featuredBookId: '',
    showFeaturedBook: true,
  },
};

export const defaultHomeAbout: Record<Locale, HomeAboutContent> = {
  ar: {
    title: 'Aurora Bills',
    text: 'كاتبة شغوفة بالقراءة والسفر والكتابة والترجمة. في أعمالها تمتزج الفانتازيا المظلمة بعوالم تولد من النار والرماد.',
    portraitUrl: '/images/author-artwork.jpg',
    interests: ['القراءة', 'السفر', 'الكتابة', 'الترجمة'],
  },
  fr: {
    title: 'Aurora Bills',
    text: 'Une autrice passionnée de lecture, de voyage, d’écriture et de traduction. Dans ses œuvres, la fantasy sombre se mêle à des mondes nés du feu et des cendres.',
    portraitUrl: '/images/author-artwork.jpg',
    interests: ['Lecture', 'Voyage', 'Écriture', 'Traduction'],
  },
  en: {
    title: 'Aurora Bills',
    text: 'An author with a passion for reading, travelling, writing and translation. In her work, dark fantasy meets worlds born from fire and ash.',
    portraitUrl: '/images/author-artwork.jpg',
    interests: ['Reading', 'Travelling', 'Writing', 'Translation'],
  },
};

export const defaultNewsletter: Record<Locale, NewsletterContent> = {
  ar: {
    title: 'رسائل Aurora',
    subtitle: 'اشترك لتصلك أخبار الإصدارات الجديدة والفعاليات قبل الجميع.',
  },
  fr: {
    title: 'Les lettres d’Aurora',
    subtitle:
      'Inscrivez-vous pour recevoir les nouvelles parutions et les événements en avant-première.',
  },
  en: {
    title: 'Letters from Aurora',
    subtitle: 'Subscribe to hear about new releases and events before anyone else.',
  },
};

export const defaultAbout: Record<Locale, AboutContent> = {
  ar: {
    name: 'Aurora Bills',
    headline: 'كاتبة تبحث عن الحكاية التي تختبئ خلف النار',
    portraitUrl: '/images/author-artwork.jpg',
    biography:
      'Aurora Bills كاتبة شغوفة بالقراءة والسفر والكتابة والترجمة. في أعمالها تمتزج الفانتازيا المظلمة بعوالم تولد من النار والرماد.\n\n> هذا نص افتراضي للعرض. تُستبدل السيرة من لوحة التحكم: محتوى الموقع ← عن الكاتبة.',
    journey: 'من القراءة إلى الكتابة، ومن الكتابة إلى الترجمة؛ رحلة تتشكّل يوماً بعد يوم.',
    interests: ['القراءة', 'السفر', 'الكتابة', 'الترجمة', 'الفانتازيا المظلمة'],
    achievements: '',
    events: '',
  },
  fr: {
    name: 'Aurora Bills',
    headline: 'Une autrice en quête de l’histoire qui se cache derrière le feu',
    portraitUrl: '/images/author-artwork.jpg',
    biography:
      'Aurora Bills est une autrice passionnée de lecture, de voyage, d’écriture et de traduction. Dans ses œuvres, la fantasy sombre se mêle à des mondes nés du feu et des cendres.\n\n> Texte de démonstration. La biographie se remplace depuis l’administration : Contenu du site → L’autrice.',
    journey:
      'De la lecture à l’écriture, de l’écriture à la traduction : un parcours qui se construit jour après jour.',
    interests: ['Lecture', 'Voyage', 'Écriture', 'Traduction', 'Fantasy sombre'],
    achievements: '',
    events: '',
  },
  en: {
    name: 'Aurora Bills',
    headline: 'An author in search of the story that hides behind the fire',
    portraitUrl: '/images/author-artwork.jpg',
    biography:
      'Aurora Bills is an author with a passion for reading, travelling, writing and translation. In her work, dark fantasy meets worlds born from fire and ash.\n\n> This is placeholder text. The biography is replaced from the admin dashboard: Site content → About the author.',
    journey:
      'From reading to writing, and from writing to translation: a path that takes shape day by day.',
    interests: ['Reading', 'Travelling', 'Writing', 'Translation', 'Dark fantasy'],
    achievements: '',
    events: '',
  },
};

export const defaultFooter: Record<Locale, FooterContent> = {
  ar: {
    tagline: 'الموقع الرسمي للكاتبة Aurora Bills — سيرة، أعمال، ومتجر كتب.',
    copyright: 'Aurora Bills. جميع الحقوق محفوظة.',
  },
  fr: {
    tagline: 'Site officiel de l’autrice Aurora Bills — biographie, œuvres et librairie en ligne.',
    copyright: 'Aurora Bills. Tous droits réservés.',
  },
  en: {
    tagline: 'Official website of author Aurora Bills — biography, works and online bookstore.',
    copyright: 'Aurora Bills. All rights reserved.',
  },
};

export const defaultContact: Record<Locale, ContactContent> = {
  ar: {
    title: 'اتصل بنا',
    subtitle: 'للاستفسارات، الطلبات الخاصة، أو التعاون الأدبي.',
    email: '',
    phone: '',
    address: '',
    hours: '',
    responseNote: 'نردّ عادةً خلال 24 إلى 48 ساعة.',
  },
  fr: {
    title: 'Contact',
    subtitle: 'Pour toute question, commande particulière ou collaboration littéraire.',
    email: '',
    phone: '',
    address: '',
    hours: '',
    responseNote: 'Nous répondons généralement sous 24 à 48 heures.',
  },
  en: {
    title: 'Contact',
    subtitle: 'For questions, special orders or literary collaborations.',
    email: '',
    phone: '',
    address: '',
    hours: '',
    responseNote: 'We usually reply within 24 to 48 hours.',
  },
};

export const defaultPromo: Record<Locale, PromoContent> = {
  ar: { enabled: false, text: '', ctaLabel: '', ctaUrl: '' },
  fr: { enabled: false, text: '', ctaLabel: '', ctaUrl: '' },
  en: { enabled: false, text: '', ctaLabel: '', ctaUrl: '' },
};

export const defaultSeo: Record<Locale, SeoContent> = {
  ar: {
    title: 'Aurora Bills — أورورا بيليس',
    description:
      'الموقع الرسمي للكاتبة Aurora Bills: سيرتها، أعمالها الأدبية، ومتجر كتبها الإلكتروني.',
    ogImage: '/images/hero.jpg',
  },
  fr: {
    title: 'Aurora Bills — أورورا بيليس',
    description:
      'Site officiel de l’autrice Aurora Bills : biographie, œuvres littéraires et librairie en ligne.',
    ogImage: '/images/hero.jpg',
  },
  en: {
    title: 'Aurora Bills — أورورا بيليس',
    description:
      'Official website of author Aurora Bills: biography, literary works and online bookstore.',
    ogImage: '/images/hero.jpg',
  },
};

export const defaultPayments: Record<Locale, PaymentsContent> = {
  ar: {
    cod: { enabled: true, instructions: '' },
    bankTransfer: { enabled: false, instructions: '' },
    postalTransfer: { enabled: false, instructions: '' },
  },
  fr: {
    cod: { enabled: true, instructions: '' },
    bankTransfer: { enabled: false, instructions: '' },
    postalTransfer: { enabled: false, instructions: '' },
  },
  en: {
    cod: { enabled: true, instructions: '' },
    bankTransfer: { enabled: false, instructions: '' },
    postalTransfer: { enabled: false, instructions: '' },
  },
};

export const defaultSocial: SocialLinks = {
  instagram: 'https://www.instagram.com/auroraabills/',
  facebook: '',
  tiktok: '',
  x: '',
  goodreads: '',
  youtube: '',
};

export const defaultGeneral: GeneralSettings = {
  siteName: 'Aurora Bills',
  siteNameAr: 'أورورا بيليس',
  currency: { code: 'DZD', symbolAr: 'د.ج', symbolLatin: 'DA' },
  freeDeliveryThreshold: 0,
  lowStockThreshold: 3,
  reviewsRequireApproval: true,
  orderNotificationEmail: '',
};
