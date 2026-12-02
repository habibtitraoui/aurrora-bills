import type { Metadata } from 'next';
import Link from 'next/link';
import { getPageContext, type PageParams } from '@/i18n/server';
import { NewsCard } from '@/components/news/news-card';
import { PageHero, EmptyState } from '@/components/layout/page-shell';
import { listAnnouncements } from '@/lib/services/content';
import { absoluteUrl } from '@/lib/utils';
import { cn } from '@/lib/utils';

export const revalidate = 120;

const TYPES = ['ALL', 'RELEASE', 'EXHIBITION', 'SIGNING', 'NEWS', 'WRITING', 'PROJECT', 'CAMPAIGN'] as const;

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { locale, dict } = await getPageContext(params);
  return {
    title: dict.news.title,
    description: dict.news.subtitle,
    alternates: {
      canonical: absoluteUrl(`/${locale}/news`),
      languages: Object.fromEntries(
        ['ar', 'fr', 'en'].map((code) => [code, absoluteUrl(`/${code}/news`)]),
      ),
    },
  };
}

export default async function NewsPage({
  params,
  searchParams,
}: PageParams & { searchParams: Promise<{ type?: string }> }) {
  const { locale, dict } = await getPageContext(params);
  const { type } = await searchParams;
  const activeType = TYPES.includes((type ?? 'ALL') as (typeof TYPES)[number]) ? (type ?? 'ALL') : 'ALL';

  const { items } = await listAnnouncements({ locale, dict, type: activeType, pageSize: 24 });

  const typeLabels: Record<string, string> = {
    ALL: dict.news.allTypes,
    RELEASE: dict.news.typeRelease,
    EXHIBITION: dict.news.typeExhibition,
    SIGNING: dict.news.typeSigning,
    NEWS: dict.news.typeNews,
    WRITING: dict.news.typeWriting,
    PROJECT: dict.news.typeProject,
    CAMPAIGN: dict.news.typeCampaign,
  };

  return (
    <>
      <PageHero eyebrow={dict.nav.news} title={dict.news.title} description={dict.news.subtitle} compact />

      <div className="container-page py-10">
        <nav aria-label={dict.common.filters} className="mb-8 flex flex-wrap gap-2">
          {TYPES.map((item) => (
            <Link
              key={item}
              href={item === 'ALL' ? `/${locale}/news` : `/${locale}/news?type=${item}`}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-[0.75rem] transition-colors',
                activeType === item
                  ? 'border-gold/60 bg-gold/10 text-gold-bright'
                  : 'border-border-subtle text-ash hover:border-gold/30 hover:text-ivory',
              )}
            >
              {typeLabels[item]}
            </Link>
          ))}
        </nav>

        {items.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map((post) => (
              <NewsCard key={post.id} post={post} locale={locale} dict={dict} />
            ))}
          </div>
        ) : (
          <EmptyState message={dict.news.noNews} />
        )}
      </div>
    </>
  );
}
