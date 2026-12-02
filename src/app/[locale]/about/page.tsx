import type { Metadata } from 'next';
import Image from 'next/image';
import { Feather, Instagram, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { getPageContext, type PageParams } from '@/i18n/server';
import { LocaleLink } from '@/i18n/client-link';
import { Ornament, Section, SectionHeading } from '@/components/ui/section';
import { Button } from '@/components/ui/button';
import { BookCard } from '@/components/books/book-card';
import { PageHero } from '@/components/layout/page-shell';
import { getNewReleases } from '@/lib/services/catalog';
import { serializeJsonLd } from '@/lib/json-ld';
import { getAbout, getGeneral, getSocial } from '@/lib/settings';
import { absoluteUrl } from '@/lib/utils';

export const revalidate = 300;

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { locale, dict } = await getPageContext(params);
  const about = await getAbout(locale);
  const description = about.biography.replace(/[#>*_]/g, '').slice(0, 160);
  return {
    title: dict.about.title,
    description,
    alternates: {
      canonical: absoluteUrl(`/${locale}/about`),
      languages: Object.fromEntries(
        ['ar', 'fr', 'en'].map((code) => [code, absoluteUrl(`/${code}/about`)]),
      ),
    },
    openGraph: {
      type: 'profile',
      title: `${dict.about.title} · ${about.name}`,
      description,
      images: about.portraitUrl ? [{ url: absoluteUrl(about.portraitUrl) }] : undefined,
    },
  };
}

export default async function AboutPage({ params }: PageParams) {
  const { locale, dict } = await getPageContext(params);
  const [about, social, general, books] = await Promise.all([
    getAbout(locale),
    getSocial(),
    getGeneral(),
    getNewReleases(locale, dict, 4),
  ]);

  const personLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: about.name,
    jobTitle: dict.meta.authorName,
    description: about.biography.replace(/[#>*_]/g, '').slice(0, 300),
    image: about.portraitUrl ? absoluteUrl(about.portraitUrl) : undefined,
    url: absoluteUrl(`/${locale}/about`),
    sameAs: Object.values(social).filter(Boolean),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(personLd) }} />

      <PageHero eyebrow={dict.meta.siteName} title={dict.about.title} description={dict.about.subtitle} />

      <section className="container-page grid gap-12 py-14 lg:grid-cols-[0.8fr_1.2fr] lg:py-20">
        <div className="mx-auto w-full max-w-sm lg:sticky lg:top-24 lg:self-start">
          <div className="relative">
            <div className="absolute -inset-6 -z-10 rounded-lg bg-gradient-to-br from-burgundy/40 to-transparent blur-2xl" />
            <div className="cover-frame aspect-[4/5]">
              {about.portraitUrl ? (
                <Image
                  src={about.portraitUrl}
                  alt={dict.about.portraitAlt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 80vw, 32vw"
                  className="object-cover"
                />
              ) : null}
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-border-subtle bg-charcoal/50 p-5">
            <p className="font-display text-2xl text-ivory">{about.name}</p>
            <p className="mt-1 text-sm text-gold/85">{dict.meta.authorName}</p>
            <a
              href={social.instagram}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-4 inline-flex items-center gap-2 text-sm text-ivory/80 transition-colors hover:text-gold-bright"
            >
              <Instagram className="size-4" aria-hidden />
              @auroraabills
            </a>
            {Object.entries(social)
              .filter(([key, value]) => key !== 'instagram' && value)
              .map(([key, value]) => (
                <a
                  key={key}
                  href={value}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-2 block text-sm capitalize text-ivory/70 hover:text-gold-bright"
                >
                  {key}
                </a>
              ))}
          </div>
        </div>

        <div>
          {about.headline ? (
            <p className="font-display text-2xl leading-relaxed text-gold-bright md:text-3xl">
              «{about.headline}»
            </p>
          ) : null}

          <div className="prose-editorial mt-6">
            <ReactMarkdown>{about.biography}</ReactMarkdown>
          </div>

          {about.journey ? (
            <div className="mt-10">
              <h2 className="text-[0.72rem] uppercase tracking-[0.2em] text-gold">{dict.about.journey}</h2>
              <div className="prose-editorial mt-3">
                <ReactMarkdown>{about.journey}</ReactMarkdown>
              </div>
            </div>
          ) : null}

          {about.interests.length > 0 ? (
            <div className="mt-10">
              <h2 className="text-[0.72rem] uppercase tracking-[0.2em] text-gold">{dict.about.interests}</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {about.interests.map((interest) => (
                  <li
                    key={interest}
                    className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-gold/[0.06] px-3.5 py-1.5 text-[0.8rem] text-gold-bright"
                  >
                    <Feather className="size-3" aria-hidden />
                    {interest}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-10 grid gap-8 sm:grid-cols-2">
            {about.achievements ? (
              <div>
                <h2 className="text-[0.72rem] uppercase tracking-[0.2em] text-gold">
                  {dict.about.achievements}
                </h2>
                <div className="prose-editorial mt-3 text-sm">
                  <ReactMarkdown>{about.achievements}</ReactMarkdown>
                </div>
              </div>
            ) : null}
            {about.events ? (
              <div>
                <h2 className="text-[0.72rem] uppercase tracking-[0.2em] text-gold">{dict.about.events}</h2>
                <div className="prose-editorial mt-3 text-sm">
                  <ReactMarkdown>{about.events}</ReactMarkdown>
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-12 flex flex-wrap gap-3 border-t border-border-subtle pt-8">
            <Button asChild>
              <LocaleLink href="/books" locale={locale}>
                {dict.about.exploreBooks}
              </LocaleLink>
            </Button>
            <Button asChild variant="outline">
              <LocaleLink href="/contact" locale={locale}>
                {dict.nav.contact}
              </LocaleLink>
            </Button>
          </div>
        </div>
      </section>

      {books.length > 0 ? (
        <Section tone="raised">
          <div className="container-page">
            <SectionHeading
              eyebrow={dict.about.works}
              title={dict.home.featuredTitle}
              description={dict.home.featuredSubtitle}
            />
            <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-4">
              {books.map((book) => (
                <BookCard key={book.id} book={book} locale={locale} dict={dict} currency={general.currency} />
              ))}
            </div>
            <Ornament className="mt-12" />
            <p className="mt-4 flex items-center justify-center gap-2 text-center text-[0.72rem] uppercase tracking-[0.2em] text-smoke">
              <Sparkles className="size-3" aria-hidden />
              {dict.instagram.follow}
            </p>
          </div>
        </Section>
      ) : null}
    </>
  );
}
