'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { adminDict } from '@/i18n/admin';
import { ImageField } from './image-field';
import type { LibraryImage } from '@/lib/upload';
import { saveAnnouncementAction } from '@/app/admin/actions/content';
import type { AnnouncementStatus, AnnouncementType } from '@/db';
import { cn } from '@/lib/utils';

export type NewsFormValues = {
  id?: string;
  slug: string;
  type: AnnouncementType;
  title: string;
  excerpt: string;
  content: string;
  coverUrl: string;
  status: AnnouncementStatus;
  publishedAt: string;
  eventDate: string;
  eventLocation: string;
  isFeatured: boolean;
  campaignSlug: string;
  relatedBookId: string;
  fr: { title: string; excerpt: string; content: string; eventLocation: string };
  en: { title: string; excerpt: string; content: string; eventLocation: string };
};

const TYPES: AnnouncementType[] = ['NEWS', 'RELEASE', 'EXHIBITION', 'SIGNING', 'WRITING', 'PROJECT', 'CAMPAIGN'];

export function NewsForm({
  initial,
  books,
  library,
  defaultLocale = 'ar',
}: {
  initial?: Partial<NewsFormValues>;
  books: { id: string; title: string }[];
  library: LibraryImage[];
  defaultLocale?: 'ar' | 'fr' | 'en';
}) {
  const router = useRouter();
  const [values, setValues] = useState<NewsFormValues>({
    slug: '',
    type: 'NEWS',
    title: '',
    excerpt: '',
    content: '',
    coverUrl: '',
    status: 'DRAFT',
    publishedAt: '',
    eventDate: '',
    eventLocation: '',
    isFeatured: false,
    campaignSlug: '',
    relatedBookId: '',
    fr: { title: '', excerpt: '', content: '', eventLocation: '' },
    en: { title: '', excerpt: '', content: '', eventLocation: '' },
    ...initial,
  });
  const [locale, setLocale] = useState<'ar' | 'fr' | 'en'>(defaultLocale);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof NewsFormValues>(key: K, value: NewsFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const field: 'fr' | 'en' = locale === 'en' ? 'en' : 'fr';
  const localized = locale === 'ar' ? null : values[field];

  function setLocalized(patch: Partial<NonNullable<typeof localized>>) {
    if (!localized) return;
    set(field, { ...localized, ...patch });
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!values.title.trim() || !values.content.trim()) {
      setError('العنوان والمحتوى مطلوبان (العربية).');
      return;
    }
    setSaving(true);
    const result = await saveAnnouncementAction({
      id: values.id,
      slug: values.slug || undefined,
      type: values.type,
      title: values.title,
      excerpt: values.excerpt,
      content: values.content,
      coverUrl: values.coverUrl,
      status: values.status,
      publishedAt: values.publishedAt || null,
      eventDate: values.eventDate || null,
      eventLocation: values.eventLocation,
      isFeatured: values.isFeatured,
      campaignSlug: values.campaignSlug,
      relatedBookId: values.relatedBookId || null,
      translations: { fr: values.fr, en: values.en },
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    router.push(`/admin/news/${result.id}?saved=1`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5 xl:grid-cols-[1.6fr_1fr]" noValidate>
      <div className="space-y-4">
        <div className="flex gap-1 border-b border-border-subtle">
          {(['ar', 'fr', 'en'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLocale(code)}
              className={cn(
                'border-b-2 px-3 py-2 text-[0.78rem] transition-colors',
                locale === code ? 'border-gold text-gold-bright' : 'border-transparent text-ash hover:text-ivory',
              )}
            >
              {code === 'ar' ? 'العربية' : code === 'fr' ? 'Français' : 'English'}
            </button>
          ))}
        </div>

        <div>
          <label className="admin-label">{adminDict.news.postTitle} *</label>
          <input
            className="admin-input"
            dir={locale}
            value={locale === 'ar' ? values.title : localized?.title ?? ''}
            onChange={(event) =>
              locale === 'ar' ? set('title', event.target.value) : setLocalized({ title: event.target.value })
            }
            required={locale === 'ar'}
          />
        </div>

        <div>
          <label className="admin-label">{adminDict.news.excerpt}</label>
          <textarea
            rows={2}
            className="admin-textarea"
            dir={locale}
            value={locale === 'ar' ? values.excerpt : localized?.excerpt ?? ''}
            onChange={(event) =>
              locale === 'ar' ? set('excerpt', event.target.value) : setLocalized({ excerpt: event.target.value })
            }
          />
        </div>

        <div>
          <label className="admin-label">{adminDict.news.content} *</label>
          <textarea
            rows={16}
            className="admin-textarea font-mono text-[0.78rem]"
            dir={locale}
            value={locale === 'ar' ? values.content : localized?.content ?? ''}
            onChange={(event) =>
              locale === 'ar' ? set('content', event.target.value) : setLocalized({ content: event.target.value })
            }
            required={locale === 'ar'}
          />
          <p className="mt-1 text-[0.66rem] text-smoke">Markdown: عناوين #، قوائم -، روابط [نص](url)، اقتباس &gt;.</p>
        </div>

        {values.type === 'EXHIBITION' || values.type === 'SIGNING' ? (
          <div>
            <label className="admin-label">{adminDict.news.eventLocation}</label>
            <input
              className="admin-input"
              dir={locale}
              value={locale === 'ar' ? values.eventLocation : localized?.eventLocation ?? ''}
              onChange={(event) =>
                locale === 'ar'
                  ? set('eventLocation', event.target.value)
                  : setLocalized({ eventLocation: event.target.value })
              }
            />
          </div>
        ) : null}

        <p className="rounded-xs bg-charcoal/50 px-3 py-2 text-[0.68rem] leading-5 text-smoke">
          الترجمة الفرنسية والإنجليزية اختيارية: إن تُركت فارغة يظهر النص العربي في تلك اللغات.
        </p>
      </div>

      <aside className="space-y-4">
        <div className="space-y-3 rounded-sm border border-border-subtle p-3">
          <div>
            <label className="admin-label">{adminDict.news.status}</label>
            <select
              className="admin-select"
              value={values.status}
              onChange={(event) => set('status', event.target.value as AnnouncementStatus)}
            >
              <option value="DRAFT">{adminDict.news.draft}</option>
              <option value="SCHEDULED">{adminDict.news.scheduled}</option>
              <option value="PUBLISHED">{adminDict.news.published}</option>
            </select>
          </div>
          <div>
            <label className="admin-label">{adminDict.news.type}</label>
            <select
              className="admin-select"
              value={values.type}
              onChange={(event) => set('type', event.target.value as AnnouncementType)}
            >
              {TYPES.map((type) => (
                <option key={type} value={type}>
                  {adminDict.news.types[type]}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-[0.76rem] text-ivory/85">
            <input
              type="checkbox"
              checked={values.isFeatured}
              onChange={(event) => set('isFeatured', event.target.checked)}
              className="size-4 accent-gold"
            />
            {adminDict.news.featured}
          </label>
          <div>
            <label className="admin-label">{adminDict.news.publishedAt}</label>
            <input
              type="datetime-local"
              className="admin-input"
              dir="ltr"
              value={values.publishedAt}
              onChange={(event) => set('publishedAt', event.target.value)}
            />
          </div>
          <div>
            <label className="admin-label">{adminDict.news.eventDate}</label>
            <input
              type="datetime-local"
              className="admin-input"
              dir="ltr"
              value={values.eventDate}
              onChange={(event) => set('eventDate', event.target.value)}
            />
          </div>
        </div>

        <div className="space-y-3 rounded-sm border border-border-subtle p-3">
          <ImageField
            label={adminDict.news.cover}
            value={values.coverUrl}
            onChange={(url) => set('coverUrl', url)}
            library={library}
            aspect="aspect-[16/9]"
          />
          <div>
            <label className="admin-label">{adminDict.books.slug}</label>
            <input className="admin-input" dir="ltr" value={values.slug} onChange={(event) => set('slug', event.target.value)} />
          </div>
          <div>
            <label className="admin-label">{adminDict.news.relatedBook}</label>
            <select className="admin-select" value={values.relatedBookId} onChange={(event) => set('relatedBookId', event.target.value)}>
              <option value="">{adminDict.common.none}</option>
              {books.map((book) => (
                <option key={book.id} value={book.id}>
                  {book.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label">{adminDict.news.campaignSlug}</label>
            <input
              className="admin-input"
              dir="ltr"
              value={values.campaignSlug}
              onChange={(event) => set('campaignSlug', event.target.value)}
            />
            <p className="mt-1 text-[0.64rem] text-smoke">{adminDict.news.campaignHint}</p>
          </div>
        </div>

        {error ? <p className="rounded-xs bg-crimson/15 px-3 py-2 text-[0.76rem] text-[#ffb3ad]">{error}</p> : null}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xs bg-gradient-to-b from-fire to-crimson px-4 text-[0.8rem] text-ivory disabled:opacity-60"
        >
          {saving ? <Loader2 className="size-3.5 animate-spin" /> : null}
          {saving ? adminDict.common.saving : adminDict.common.save}
        </button>
      </aside>
    </form>
  );
}
