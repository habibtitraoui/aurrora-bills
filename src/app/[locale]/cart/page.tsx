import type { Metadata } from 'next';
import { getPageContext, type PageParams } from '@/i18n/server';
import { PageHero } from '@/components/layout/page-shell';
import { CartView } from '@/components/cart/cart-view';
import { getGeneral } from '@/lib/settings';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function CartPage({ params }: PageParams) {
  const { locale, dict } = await getPageContext(params);
  const general = await getGeneral();

  return (
    <>
      <PageHero eyebrow={dict.meta.siteName} title={dict.cart.title} compact />
      <div className="container-page py-10">
        <CartView locale={locale} dict={dict} currency={general.currency} />
      </div>
    </>
  );
}
