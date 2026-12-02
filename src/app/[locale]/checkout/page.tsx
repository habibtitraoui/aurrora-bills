import type { Metadata } from 'next';
import { getPageContext, type PageParams } from '@/i18n/server';
import { PageHero } from '@/components/layout/page-shell';
import { CheckoutForm } from '@/components/checkout/checkout-form';
import { getDeliveryZones } from '@/lib/services/commerce';
import { getGeneral, getPayments } from '@/lib/settings';

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function CheckoutPage({ params }: PageParams) {
  const { locale, dict } = await getPageContext(params);
  const [zones, payments, general] = await Promise.all([
    getDeliveryZones(),
    getPayments(locale),
    getGeneral(),
  ]);

  return (
    <>
      <PageHero
        eyebrow={dict.meta.siteName}
        title={dict.checkout.title}
        description={dict.checkout.subtitle}
        compact
      />
      <div className="container-page py-10">
        <CheckoutForm
          locale={locale}
          dict={dict}
          currency={general.currency}
          zones={zones.map((zone) => ({
            code: zone.code,
            homeFee: zone.homeFee,
            deskFee: zone.deskFee,
            estimatedDays: zone.estimatedDays,
          }))}
          payments={payments}
          siteName={general.siteName}
        />
      </div>
    </>
  );
}
