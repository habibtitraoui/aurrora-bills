import Image from 'next/image';
import { ArrowRight, BookOpen, Feather, Instagram } from 'lucide-react';
import type { Metadata } from 'next';
import { getPageContext, type PageParams } from '@/i18n/server';
import { LocaleLink } from '@/i18n/client-link';
import { BookGrid } from '@/components/books/book-card';
import { NewsCard } from '@/components/news/news-card';
import { ReviewCard } from '@/components/reviews/review-card';
import { SeriesCard } from '@/components/series/series-card';
import { NewsletterForm } from '@/components/forms/newsletter-form';
import { Ornament, Section, SectionHeading } from '@/components/ui/section';
import { Button } from '@/components/ui/button';
import {
  getCatalogLanguages,
  getFeaturedBooks,
  getFeaturedSeries,
} from '@/lib/services/catalog';
import { getApprovedReviews, getLatestAnnouncements } from '@/lib/services/content';
import {
  getGeneral,
  getHero,
  getHomeAbout,
  getNewsletter,
  getSocial,
} from '@/lib/settings';
import { absoluteUrl } from '@/lib/utils';

export const revalidate = 120;

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { locale, dict } = await getPageContext(params);
  const alternateLocales = ['ar', 'fr', 'en'] as const;
  return {
    title: dict.meta.siteTitle,
    description: dict.meta.siteDescription,
    alternates: {
      canonical: absoluteUrl(`/${locale}`),
      languages: Object.fromEntries(
        alternateLocales.map((code) => [code, absoluteUrl(`/${code}`)]),
      ),
    },
    openGraph: {
      type: 'website',
      title: dict.meta.siteTitle,
      description: dict.meta.siteDescription,
      url: absoluteUrl(`/${locale}`),
      siteName: dict.meta.siteName,
      images: [{ url: absoluteUrl('/images/hero.jpg'), width: 1200, height: 630, alt: 'Aurora Bills' }],
    },
  };
}

export default async function HomePage({ params }: PageParams) {
  const { locale, dict } = await getPageContext(params);

  const [hero, homeAbout, newsletterCopy, general, social] = await Promise.all([
    getHero(locale),
    getHomeAbout(locale),
    getNewsletter(locale),
    getGeneral(),
    getSocial(),
  ]);

  const [featured, series, news, reviews] = await Promise.all([
    getFeaturedBooks(locale, dict, 4),
    getFeaturedSeries(locale, dict, 1),
    getLatestAnnouncements(locale, dict, 3),
    getApprovedReviews({ featuredOnly: true, limit: 3 }),
  ]);
  const languages = await getCatalogLanguages();

  const heroBook = featured[0] ?? null;
  const secondaryReviews = reviews.length > 0 ? reviews : await getApprovedReviews({ limit: 3 });

  return (
    <>
      {/* ---------------------------------------------------------------- Hero */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <Image
            src={hero.backgroundUrl || '/images/hero.jpg'}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-void/70 via-void/75 to-void" />
          <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_70%_30%,rgba(197,42,36,0.18),transparent_65%)]" />
        </div>

        <div className="container-page grid min-h-[min(88vh,52rem)] items-center gap-12 py-20 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div className="max-w-xl">
            <p className="eyebrow animate-fade">{hero.eyebrow}</p>
            <h1 className="animate-rise mt-5 font-display text-5xl leading-[1.05] text-ivory md:text-7xl">
              <span className="text-gold-gradient">{hero.title}</span>
            </h1>
            <p className="animate-rise delay-1 mt-5 text-[1.05rem] leading-8 text-ivory/80 md:text-lg">
              {hero.subtitle}
            </p>

            <div className="animate-rise delay-2 mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <LocaleLink href="/books" locale={locale}>
                  <BookOpen aria-hidden />
                  {hero.primaryCta || dict.home.exploreBooks}
                </LocaleLink>
              </Button>
              <Button asChild size="lg" variant="outline">
                <LocaleLink href="/about" locale={locale}>
                  {hero.secondaryCta || dict.home.meetAuthor}
                  <ArrowRight className="rtl:rotate-180" aria-hidden />
                </LocaleLink>
              </Button>
            </div>

            <div className="animate-rise delay-3 mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-[0.72rem] uppercase tracking-[0.18em] text-smoke">
              <span>{dict.availability.inStock} · {languages.length > 0 ? languages.join(' · ') : dict.books.languageAr}</span>
              <span className="hidden h-3 w-px bg-border-strong sm:block" />
              <a
                href={social.instagram}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 text-gold/80 transition-colors hover:text-gold-bright"
              >
                <Instagram className="size-3.5" aria-hidden />
                @auroraabills
              </a>
            </div>
          </div>

          {heroBook && hero.showFeaturedBook ? (
            <div className="animate-fade relative mx-auto w-full max-w-sm lg:max-w-md">
              <div className="absolute -inset-10 -z-10 rounded-full bg-fire/10 blur-3xl" />
              <LocaleLink href={`/books/${heroBook.slug}`} locale={locale} className="group block">
                <div className="cover-frame aspect-[2/3]">
                  {heroBook.coverUrl ? (
                    <Image
                      src={heroBook.coverUrl}
                      alt={heroBook.title}
                      fill
                      priority
                      sizes="(max-width: 1024px) 80vw, 40vw"
                      className="object-cover transition-transform duration-[1.4s] group-hover:scale-[1.03]"
                    />
                  ) : null}
                </div>
              </LocaleLink>
              <div className="mt-5 text-center">
                <p className="text-[0.68rem] uppercase tracking-[0.24em] text-gold/80">
                  {heroBook.series?.name ?? dict.common.featured}
                </p>
                <p className="mt-1.5 font-display text-xl text-ivory">{heroBook.title}</p>
              </div>
            </div>
          ) : null}
        </div>

        <Ornament className="pb-10" />
      </section>

      {/* ------------------------------------------------------------- Featured */}
      <Section>
        <div className="container-page">
          <SectionHeading
            eyebrow={dict.common.featured}
            title={dict.home.featuredTitle}
            description={dict.home.featuredSubtitle}
            action={
              <Button asChild variant="outline" size="sm">
                <LocaleLink href="/books" locale={locale}>
                  {dict.common.viewAll}
                  <ArrowRight className="rtl:rotate-180" aria-hidden />
                </LocaleLink>
              </Button>
            }
          />
          {featured.length > 0 ? (
            <BookGrid books={featured} locale={locale} dict={dict} currency={general.currency} />
          ) : (
            <p className="rounded-sm border border-border-subtle bg-charcoal/50 px-6 py-10 text-center text-sm text-muted">
              {dict.home.featuredEmpty}
            </p>
          )}
        </div>
      </Section>

      {/* --------------------------------------------------------------- Series */}
      {series.length > 0 ? (
        <Section tone="raised">
          <div className="container-page">
            <SectionHeading
              eyebrow={dict.nav.series}
              title={dict.home.seriesTitle}
              description={dict.home.seriesSubtitle}
              action={
                <Button asChild variant="outline" size="sm">
                  <LocaleLink href="/series" locale={locale}>
                    {dict.common.viewAll}
                    <ArrowRight className="rtl:rotate-180" aria-hidden />
                  </LocaleLink>
                </Button>
              }
            />
            <div className="space-y-6">
              {series.map((item) => (
                <SeriesCard key={item.id} series={item} locale={locale} dict={dict} />
              ))}
            </div>
          </div>
        </Section>
      ) : null}

      {/* ---------------------------------------------------------------- About */}
      <Section>
        <div className="container-page grid items-center gap-12 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute -inset-6 -z-10 rounded-lg bg-gradient-to-br from-burgundy/40 to-transparent blur-2xl" />
            <div className="cover-frame aspect-[4/5]">
              {homeAbout.portraitUrl ? (
                <Image
                  src={homeAbout.portraitUrl}
                  alt={dict.about.portraitAlt}
                  fill
                  sizes="(max-width: 1024px) 80vw, 32vw"
                  className="object-cover"
                />
              ) : null}
            </div>
          </div>

          <div>
            <p className="eyebrow">{dict.nav.about}</p>
            <h2 className="mt-3 font-display text-3xl text-ivory md:text-[2.6rem]">
              {homeAbout.title}
            </h2>
            <p className="mt-4 text-[0.98rem] leading-8 text-ivory/80">{homeAbout.text}</p>

            <ul className="mt-6 flex flex-wrap gap-2">
              {homeAbout.interests.map((interest) => (
                <li
                  key={interest}
                  className="rounded-full border border-gold/25 bg-gold/[0.06] px-3.5 py-1.5 text-[0.78rem] text-gold-bright"
                >
                  <Feather className="me-1.5 inline size-3" aria-hidden />
                  {interest}
                </li>
              ))}
            </ul>

            <Button asChild variant="outline" className="mt-8">
              <LocaleLink href="/about" locale={locale}>
                {dict.home.readMoreAbout}
                <ArrowRight className="rtl:rotate-180" aria-hidden />
              </LocaleLink>
            </Button>
          </div>
        </div>
      </Section>

      {/* ----------------------------------------------------------------- News */}
      {news.length > 0 ? (
        <Section tone="raised">
          <div className="container-page">
            <SectionHeading
              eyebrow={dict.nav.news}
              title={dict.home.newsTitle}
              description={dict.home.newsSubtitle}
              action={
                <Button asChild variant="outline" size="sm">
                  <LocaleLink href="/news" locale={locale}>
                    {dict.home.allNews}
                    <ArrowRight className="rtl:rotate-180" aria-hidden />
                  </LocaleLink>
                </Button>
              }
            />
            <div className="grid gap-6 md:grid-cols-3">
              {news.map((post, index) => (
                <NewsCard
                  key={post.id}
                  post={post}
                  locale={locale}
                  dict={dict}
                  featured={index === 0 && news.length > 1}
                  className={index === 0 && news.length > 1 ? 'md:col-span-2 lg:col-span-1' : undefined}
                />
              ))}
            </div>
          </div>
        </Section>
      ) : null}

      {/* -------------------------------------------------------------- Reviews */}
      <Section>
        <div className="container-page">
          <SectionHeading
            eyebrow={dict.nav.reviews}
            title={dict.home.reviewsTitle}
            description={dict.home.reviewsSubtitle}
            align="center"
          />
          {secondaryReviews.length > 0 ? (
            <>
              <div className="grid gap-6 md:grid-cols-3">
                {secondaryReviews.map((review) => (
                  <ReviewCard key={review.id} review={review} locale={locale} dict={dict} />
                ))}
              </div>
              <div className="mt-8 text-center">
                <Button asChild variant="ghost">
                  <LocaleLink href="/reviews" locale={locale}>
                    {dict.home.allReviews}
                  </LocaleLink>
                </Button>
              </div>
            </>
          ) : (
            <div className="text-center">
              <p className="text-sm text-muted">{dict.home.noReviews}</p>
              <Button asChild variant="outline" size="sm" className="mt-4">
                <LocaleLink href="/books" locale={locale}>
                  {dict.home.beFirstToReview}
                </LocaleLink>
              </Button>
            </div>
          )}
        </div>
      </Section>

      {/* ----------------------------------------------------------- Newsletter */}
      <Section tone="burgundy">
        <div className="container-page grid items-center gap-10 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="eyebrow">{dict.home.newsletterTitle}</p>
            <h2 className="mt-3 font-display text-3xl text-ivory md:text-[2.4rem]">
              {newsletterCopy.title}
            </h2>
            <p className="mt-3 max-w-md text-[0.95rem] leading-7 text-ivory/75">
              {newsletterCopy.subtitle}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-void/50 p-6 backdrop-blur">
            <NewsletterForm locale={locale} dict={dict} source="home" />
          </div>
        </div>
      </Section>
    </>
  );
}
