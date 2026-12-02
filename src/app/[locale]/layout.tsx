import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { defaultLocale, isValidLocale, locales, isRtl, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n';
import { fontVariables } from '@/lib/fonts';
import { getGeneral, getSocial } from '@/lib/settings';
import { CartProvider } from '@/components/cart/cart-provider';
import { CartDrawer } from '@/components/cart/cart-drawer';
import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter } from '@/components/layout/site-footer';
import '../globals.css';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

const dir = (locale: Locale) => (isRtl(locale) ? 'rtl' : 'ltr');

export default async function SiteLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isValidLocale(raw)) notFound();
  const locale: Locale = raw ?? defaultLocale;

  const dict = getDictionary(locale);
  const [general, social] = await Promise.all([getGeneral(), getSocial()]);

  return (
    <html lang={locale} dir={dir(locale)} className={fontVariables}>
      <body className="flex min-h-dvh flex-col">
        <CartProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-gold focus:px-4 focus:py-2 focus:text-sm focus:text-[#20160c]"
          >
            {dict.nav.skipToContent}
          </a>
          <SiteHeader locale={locale} dict={dict} instagramUrl={social.instagram} />
          <main id="main" className="relative z-10 flex-1">
            {children}
          </main>
          <SiteFooter locale={locale} />
          <CartDrawer locale={locale} dict={dict} currency={general.currency} />
        </CartProvider>
      </body>
    </html>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale: Locale = isValidLocale(raw) ? raw : defaultLocale;
  const dict = getDictionary(locale);
  return {
    title: { default: dict.meta.siteTitle, template: `%s · ${dict.meta.siteName}` },
    description: dict.meta.siteDescription,
  };
}
