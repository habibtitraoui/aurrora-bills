import type { Metadata } from 'next';
import { getPageContext, type PageParams } from '@/i18n/server';
import { LocaleLink } from '@/i18n/client-link';
import { PageHero } from '@/components/layout/page-shell';
import { Button } from '@/components/ui/button';
import { serializeJsonLd } from '@/lib/json-ld';
import { faqContent } from '@/lib/legal';
import { getGeneral } from '@/lib/settings';
import { absoluteUrl } from '@/lib/utils';

export const revalidate = 3600;

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { locale } = await getPageContext(params);
  const content = faqContent[locale];
  return {
    title: content.title,
    description: content.subtitle,
    alternates: {
      canonical: absoluteUrl(`/${locale}/faq`),
      languages: Object.fromEntries(['ar', 'fr', 'en'].map((code) => [code, absoluteUrl(`/${code}/faq`)])),
    },
  };
}

export default async function FaqPage({ params }: PageParams) {
  const { locale, dict } = await getPageContext(params);
  const content = faqContent[locale];
  const general = await getGeneral();

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: content.items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqLd) }} />
      <PageHero eyebrow={general.siteName} title={content.title} description={content.subtitle} />

      <section className="container-page py-12 lg:py-16">
        <div className="mx-auto max-w-3xl divide-y divide-border-subtle border-y border-border-subtle">
          {content.items.map((item, index) => (
            <details key={item.question} className="group py-4" open={index === 0}>
              <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-start">
                <h2 className="font-display text-lg text-ivory group-open:text-gold-bright">{item.question}</h2>
                <span className="mt-1 shrink-0 text-gold transition-transform group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <p className="mt-2 text-sm leading-7 text-muted">{item.answer}</p>
            </details>
          ))}
        </div>

        <div className="mx-auto mt-10 flex max-w-3xl flex-wrap items-center justify-between gap-4 rounded-sm border border-border-subtle bg-charcoal/40 px-4 py-4">
          <p className="text-[0.82rem] text-muted">{content.note}</p>
          <Button asChild variant="outline" size="sm">
            <LocaleLink href="/contact">{dict.nav.contact}</LocaleLink>
          </Button>
        </div>
      </section>
    </>
  );
}
