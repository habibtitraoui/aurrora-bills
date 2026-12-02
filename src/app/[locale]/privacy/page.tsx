import type { Metadata } from 'next';
import { getPageContext, type PageParams } from '@/i18n/server';
import { PageHero } from '@/components/layout/page-shell';
import { privacyContent } from '@/lib/legal';
import { absoluteUrl } from '@/lib/utils';

export const revalidate = 3600;

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { locale } = await getPageContext(params);
  const content = privacyContent[locale];
  return {
    title: content.title,
    description: content.subtitle,
    alternates: {
      canonical: absoluteUrl(`/${locale}/privacy`),
      languages: Object.fromEntries(['ar', 'fr', 'en'].map((code) => [code, absoluteUrl(`/${code}/privacy`)])),
    },
  };
}

export default async function PrivacyPage({ params }: PageParams) {
  const { locale } = await getPageContext(params);
  const content = privacyContent[locale];

  return (
    <>
      <PageHero eyebrow={content.subtitle} title={content.title} />
      <article className="container-page max-w-3xl py-12 lg:py-16">
        {content.sections.map((section) => (
          <section key={section.heading} className="mb-8">
            <h2 className="font-display text-lg text-gold-bright">{section.heading}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph.slice(0, 24)} className="mt-2 text-sm leading-7 text-muted">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </article>
    </>
  );
}
