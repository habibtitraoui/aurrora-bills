import localFont from 'next/font/local';

/**
 * Self-hosted fonts (copied from the Fontsource packages by `npm run fonts`).
 *
 * - Amiri        → Arabic display serif, used for literary headings in Arabic.
 * - Cormorant    → Latin display serif, used for headings in French/English.
 * - IBM Plex Sans Arabic → Arabic/Latin UI text, highly readable at small sizes.
 * - Inter        → Latin UI text fallback.
 */

const amiri = localFont({
  src: [
    { path: '../../public/fonts/amiri-arabic-400.woff2', weight: '400', style: 'normal' },
    { path: '../../public/fonts/amiri-arabic-700.woff2', weight: '700', style: 'normal' },
    { path: '../../public/fonts/amiri-latin-400.woff2', weight: '400', style: 'normal' },
    { path: '../../public/fonts/amiri-latin-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-amiri',
  display: 'swap',
  fallback: ['Times New Roman', 'serif'],
  adjustFontFallback: false,
});

const cormorant = localFont({
  src: [
    { path: '../../public/fonts/cormorant-400.woff2', weight: '400', style: 'normal' },
    { path: '../../public/fonts/cormorant-500.woff2', weight: '500', style: 'normal' },
    { path: '../../public/fonts/cormorant-600.woff2', weight: '600', style: 'normal' },
    { path: '../../public/fonts/cormorant-700.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-cormorant',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
  adjustFontFallback: false,
});

const plexArabic = localFont({
  src: [
    { path: '../../public/fonts/plex-arabic-400.woff2', weight: '400', style: 'normal' },
    { path: '../../public/fonts/plex-arabic-500.woff2', weight: '500', style: 'normal' },
    { path: '../../public/fonts/plex-arabic-600.woff2', weight: '600', style: 'normal' },
    { path: '../../public/fonts/plex-latin-400.woff2', weight: '400', style: 'normal' },
    { path: '../../public/fonts/plex-latin-500.woff2', weight: '500', style: 'normal' },
    { path: '../../public/fonts/plex-latin-600.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-plex-arabic',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
  adjustFontFallback: false,
});

const inter = localFont({
  src: [
    { path: '../../public/fonts/inter-400.woff2', weight: '400', style: 'normal' },
    { path: '../../public/fonts/inter-500.woff2', weight: '500', style: 'normal' },
    { path: '../../public/fonts/inter-600.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-inter',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
  adjustFontFallback: false,
});

export const fontVariables = [
  amiri.variable,
  cormorant.variable,
  plexArabic.variable,
  inter.variable,
].join(' ');
