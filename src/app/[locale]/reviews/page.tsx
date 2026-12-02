import type { Metadata } from 'next';
import { getPageContext, type PageParams } from '@/i18n/server';
import { PageHero, EmptyState } from '@/components/layout/page-shell';
import { ReviewCard } from '@/components/reviews/review-card';
import { ReviewForm } from '@/components/reviews/review-form';
import { Section } from '@/components/ui/section';
import { getApprovedReviews } from '@/lib/services/content';
import { getNewReleases } from '@/lib/services/catalog';
import { absoluteUrl } from '@/lib/utils';

export const revalidate = 120;

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { locale, dict } = await getPageContext(params);
  return {
    title: dict.reviews.title,
    description: dict.reviews.subtitle,
    alternates: {
      canonical: absoluteUrl(`/${locale}/reviews`),
      languages: Object.fromEntries(
        ['ar', 'fr', 'en'].map((code) => [code, absoluteUrl(`/${code}/reviews`)]),
      ),
    },
  };
}

export default async function ReviewsPage({
  params,
  searchParams,
}: PageParams & { searchParams: Promise<{ book?: string }> }) {
  const { locale, dict } = await getPageContext(params);
  const { book: bookSlug } = await searchParams;

  const [reviews, books] = await Promise.all([
    getApprovedReviews({ limit: 60 }),
    getNewReleases(locale, dict, 50),
  ]);

  const defaultBook = bookSlug ? books.find((item) => item.slug === bookSlug) : books[0];

  return (
    <>
      <PageHero eyebrow={dict.nav.reviews} title={dict.reviews.title} description={dict.reviews.subtitle} compact />

      <div className="container-page grid gap-12 py-12 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          {reviews.length > 0 ? (
            reviews.map((review) => (
              <ReviewCard key={review.id} review={review} locale={locale} dict={dict} />
            ))
          ) : (
            <EmptyState message={dict.reviews.noReviews} />
          )}
        </div>

        <aside id="write" className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-lg border border-border-subtle bg-charcoal/60 p-6">
            <h2 className="font-display text-2xl text-ivory">{dict.reviews.submitTitle}</h2>
            <p className="mt-1.5 text-sm leading-6 text-muted">{dict.reviews.submitSubtitle}</p>
            <div className="mt-5">
              <ReviewForm
                books={books.map((item) => ({ id: item.id, slug: item.slug, title: item.title }))}
                locale={locale}
                dict={dict}
                defaultBookId={defaultBook?.id}
              />
            </div>
          </div>
        </aside>
      </div>

      <Section tone="raised" className="py-10">
        <div className="container-page text-center text-[0.75rem] text-smoke">
          {dict.reviews.moderationNote}
        </div>
      </Section>
    </>
  );
}
