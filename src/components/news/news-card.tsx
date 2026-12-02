import Image from 'next/image';
import { ArrowRight, CalendarDays, MapPin } from 'lucide-react';
import { LocaleLink } from '@/i18n/client-link';
import type { Locale } from '@/i18n/config';
import { formatDate } from '@/lib/format';
import { announcementTypeLabel, type AnnouncementView } from '@/lib/services/content';
import type { Dictionary } from '@/i18n';
import { cn } from '@/lib/utils';

export function NewsCard({
  post,
  locale,
  dict,
  featured = false,
  className,
}: {
  post: AnnouncementView;
  locale: Locale;
  dict: Dictionary;
  featured?: boolean;
  className?: string;
}) {
  return (
    <article
      className={cn(
        'group relative overflow-hidden rounded-lg border border-border-subtle bg-charcoal/60 transition-all duration-500 hover:border-gold/35',
        featured && 'md:col-span-2',
        className,
      )}
    >
      <LocaleLink href={`/news/${post.slug}`} className="block">
        <div className={cn('relative overflow-hidden bg-void', featured ? 'aspect-[16/9]' : 'aspect-[4/3]')}>
          {post.coverUrl ? (
            <Image
              src={post.coverUrl}
              alt={post.title}
              fill
              sizes={featured ? '(max-width: 768px) 100vw, 60vw' : '(max-width: 768px) 100vw, 33vw'}
              className="object-cover transition-transform duration-[1.2s] group-hover:scale-[1.03]"
            />
          ) : (
            <div className="h-full bg-gradient-to-br from-burgundy/40 to-void" />
          )}
          <span className="absolute start-3 top-3 rounded-full border border-gold/35 bg-void/75 px-2.5 py-0.5 text-[0.65rem] text-gold-bright backdrop-blur">
            {announcementTypeLabel(post.type, dict)}
          </span>
        </div>

        <div className="p-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.7rem] text-smoke">
            {post.publishedAt ? (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3" aria-hidden />
                {formatDate(post.publishedAt, locale, 'medium')}
              </span>
            ) : null}
            {post.eventLocation ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3" aria-hidden />
                {post.eventLocation}
              </span>
            ) : null}
          </div>

          <h3
            className={cn(
              'mt-2 font-display leading-snug text-ivory transition-colors group-hover:text-gold-bright',
              featured ? 'text-2xl' : 'text-lg',
            )}
          >
            {post.title}
          </h3>

          {post.excerpt ? (
            <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">{post.excerpt}</p>
          ) : null}

          <span className="mt-3 inline-flex items-center gap-1.5 text-[0.78rem] text-gold">
            {dict.news.readMore}
            <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden />
          </span>
        </div>
      </LocaleLink>
    </article>
  );
}
