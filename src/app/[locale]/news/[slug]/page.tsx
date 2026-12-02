import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarDays, MapPin } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { getPageContext, type PageParams } from '@/i18n/server';
import { LocaleLink } from '@/i18n/client-link';
import { ShareButton } from '@/components/share/share-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  announcementTypeLabel,
  getAnnouncementBySlug,
  getAnnouncementSlugs,
} from '@/lib/services/content';
import { serializeJsonLd } from '@/lib/json-ld';
import { getGeneral } from '@/lib/settings';
import { formatDate } from '@/lib/format';
import { absoluteUrl, truncate, stripMarkdown } from '@/lib/utils';
import { getDictionary } from '@/i18n';

export const revalidate = 120;

export async function generateStaticParams() {
  try {
    const posts = await getAnnouncementSlugs();
    return posts.flatMap((post) => ['ar', 'fr', 'en'].map((locale) => ({ locale, slug: post.slug })));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = raw === 'fr' || raw === 'en' ? raw : 'ar';
  const dict = getDictionary(locale);
  const post = await getAnnouncementBySlug(slug, locale, dict);
  if (!post) return { title: dict.news.noNews };

  const description = truncate(post.excerpt ?? stripMarkdown(post.content), 160);
  return {
    title: post.title,
    description,
    alternates: {
      canonical: absoluteUrl(`/${locale}/news/${post.slug}`),
      languages: Object.fromEntries(
        ['ar', 'fr', 'en'].map((code) => [code, absoluteUrl(`/${code}/news/${post.slug}`)]),
      ),
    },
    openGraph: {
      type: 'article',
      title: post.title,
      description,
      publishedTime: post.publishedAt?.toISOString(),
      images: post.coverUrl ? [{ url: absoluteUrl(post.coverUrl) }] : undefined,
    },
  };
}

export default async function NewsDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, dict } = await getPageContext(params as unknown as PageParams['params']);
  const { slug } = await params;
  const post = await getAnnouncementBySlug(slug, locale, dict);
  if (!post) notFound();

  const general = await getGeneral();
  const path = `/${locale}/news/${post.slug}`;

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: post.title,
    datePublished: post.publishedAt?.toISOString(),
    image: post.coverUrl ? absoluteUrl(post.coverUrl) : undefined,
    description: truncate(post.excerpt ?? stripMarkdown(post.content), 200),
    author: { '@type': 'Person', name: dict.meta.authorName },
    mainEntityOfPage: absoluteUrl(path),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleLd) }} />

      <article className="container-page max-w-3xl py-12 md:py-16">
        <LocaleLink
          href="/news"
          locale={locale}
          className="inline-flex items-center gap-1.5 text-[0.78rem] text-smoke transition-colors hover:text-gold-bright"
        >
          <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden />
          {dict.news.backToNews}
        </LocaleLink>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Badge variant="gold">{announcementTypeLabel(post.type, dict)}</Badge>
          {post.publishedAt ? (
            <span className="inline-flex items-center gap-1.5 text-[0.75rem] text-smoke">
              <CalendarDays className="size-3.5" aria-hidden />
              {dict.news.publishedOn} {formatDate(post.publishedAt, locale, 'long')}
            </span>
          ) : null}
          {post.eventDate ? (
            <span className="text-[0.75rem] text-gold/85">
              {dict.news.eventDate}: {formatDate(post.eventDate, locale, 'medium')}
            </span>
          ) : null}
        </div>

        <h1 className="mt-4 font-display text-4xl leading-tight text-ivory md:text-5xl">{post.title}</h1>

        {post.eventLocation ? (
          <p className="mt-3 inline-flex items-center gap-2 text-sm text-ivory/75">
            <MapPin className="size-4 text-gold/70" aria-hidden />
            {dict.news.eventLocation}: {post.eventLocation}
          </p>
        ) : null}

        {post.coverUrl ? (
          <div className="cover-frame mt-8 aspect-[16/9]">
            <Image src={post.coverUrl} alt={post.title} fill priority sizes="(max-width: 768px) 100vw, 48rem" className="object-cover" />
          </div>
        ) : null}

        <div className="prose-editorial mt-8">
          <ReactMarkdown>{post.content}</ReactMarkdown>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-6">
          <ShareButton
            title={post.title}
            label={dict.common.share}
            copiedLabel={dict.common.linkCopied}
            path={path}
          />
          <Button asChild variant="outline" size="sm">
            <LocaleLink href="/books" locale={locale}>
              {dict.nav.books}
            </LocaleLink>
          </Button>
        </div>

        {post.relatedBook ? (
          <aside className="mt-10 rounded-lg border border-gold/25 bg-gold/[0.05] p-6">
            <p className="text-[0.72rem] uppercase tracking-[0.2em] text-gold">{dict.news.relatedBook}</p>
            <div className="mt-3 flex items-center justify-between gap-4">
              <p className="font-display text-xl text-ivory">{post.relatedBook.title}</p>
              <Button asChild size="sm" variant="gold">
                <LocaleLink href={`/books/${post.relatedBook.slug}`} locale={locale}>
                  {dict.books.viewDetails}
                </LocaleLink>
              </Button>
            </div>
            <p className="mt-1 text-xs text-smoke">{general.siteName}</p>
          </aside>
        ) : null}
      </article>
    </>
  );
}
