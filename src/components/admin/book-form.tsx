'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { adminDict } from '@/i18n/admin';
import { requestJson } from '@/lib/http-client';
import { ImageField } from './image-field';
import type { LibraryImage } from '@/lib/upload';
import { cn } from '@/lib/utils';

type FormatType = 'PAPERBACK' | 'HARDCOVER' | 'DIGITAL_PDF' | 'DIGITAL_EPUB' | 'SPECIAL';

type FormatRow = {
  key: string;
  id?: string;
  type: FormatType;
  label: string;
  sku: string;
  price: string;
  compareAtPrice: string;
  isDigital: boolean;
  isAvailable: boolean;
  stock: string;
  digitalFileUrl: string;
  sortOrder: number;
};

type TranslationRow = {
  title: string;
  subtitle: string;
  shortDescription: string;
  fullDescription: string;
};

export type BookFormValues = {
  id?: string;
  title: string;
  subtitle: string;
  slug: string;
  code: string;
  authorName: string;
  categoryId: string;
  coverUrl: string;
  coverOverlay: boolean;
  shortDescription: string;
  fullDescription: string;
  themes: string;
  sampleText: string;
  publicationStatus: 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';
  publicationDate: string;
  isFeatured: boolean;
  isVerified: boolean;
  originalLanguage: string;
  genre: string;
  isbn: string;
  publisher: string;
  pages: string;
  edition: string;
  seriesId: string;
  seriesPosition: string;
  formats: FormatRow[];
  images: { url: string; alt: string }[];
  fr: TranslationRow;
  en: TranslationRow;
};

const FORMAT_TYPES: FormatType[] = ['PAPERBACK', 'HARDCOVER', 'SPECIAL', 'DIGITAL_PDF', 'DIGITAL_EPUB'];

const FORMAT_LABEL: Record<FormatType, string> = {
  PAPERBACK: adminFormat('PAPERBACK', 'غلاف ورقي'),
  HARDCOVER: adminFormat('HARDCOVER', 'غلاف مقوى'),
  SPECIAL: adminFormat('SPECIAL', 'إصدار خاص'),
  DIGITAL_PDF: adminFormat('DIGITAL_PDF', 'نسخة رقمية PDF'),
  DIGITAL_EPUB: adminFormat('DIGITAL_EPUB', 'نسخة رقمية EPUB'),
};

function adminFormat(_type: FormatType, label: string) {
  return label;
}

let counter = 0;
const nextKey = () => `f${++counter}`;

function emptyFormat(type: FormatType = 'PAPERBACK'): FormatRow {
  return {
    key: nextKey(),
    type,
    label: '',
    sku: '',
    price: '',
    compareAtPrice: '',
    isDigital: type.startsWith('DIGITAL'),
    isAvailable: true,
    stock: '',
    digitalFileUrl: '',
    sortOrder: 0,
  };
}

export function BookForm({
  initial,
  categories,
  series,
  library,
}: {
  initial?: Partial<BookFormValues>;
  categories: { id: string; name: string }[];
  series: { id: string; name: string }[];
  library: LibraryImage[];
}) {
  const router = useRouter();
  const [values, setValues] = useState<BookFormValues>(() => ({
    title: '',
    subtitle: '',
    slug: '',
    code: '',
    authorName: 'Aurora Bills',
    categoryId: '',
    coverUrl: '',
    coverOverlay: true,
    shortDescription: '',
    fullDescription: '',
    themes: '',
    sampleText: '',
    publicationStatus: 'DRAFT',
    publicationDate: '',
    isFeatured: false,
    isVerified: false,
    originalLanguage: 'ar',
    genre: '',
    isbn: '',
    publisher: '',
    pages: '',
    edition: '',
    seriesId: '',
    seriesPosition: '',
    images: [],
    fr: { title: '', subtitle: '', shortDescription: '', fullDescription: '' },
    en: { title: '', subtitle: '', shortDescription: '', fullDescription: '' },
    ...initial,
    formats: initial?.formats?.length ? initial.formats : [emptyFormat()],
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'basic' | 'description' | 'formats' | 'media' | 'translations'>('basic');

  const set = <K extends keyof BookFormValues>(key: K, value: BookFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const setFormat = (key: string, patch: Partial<FormatRow>) =>
    setValues((current) => ({
      ...current,
      formats: current.formats.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    }));

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!values.title.trim()) {
      setError(adminDict.books.missingTitle);
      setTab('basic');
      return;
    }
    if (values.formats.length === 0) {
      setError(adminDict.books.missingFormat);
      setTab('formats');
      return;
    }

    setSaving(true);

    const result = await requestJson<{ ok?: boolean; id?: string; error?: string }>('/api/admin/books', {
      method: 'POST',
      body: {
        ...values,
        images: [
          ...(values.coverUrl ? [{ url: values.coverUrl, alt: values.title, cover: true }] : []),
          ...values.images.filter((image) => image.url),
        ],
      },
      // A book save is a plain upsert: retrying is safe and hides a transient 503.
      timeoutMs: 30_000,
    });

    if (!result.ok || !result.data?.ok) {
      const code = result.ok ? result.data?.error : result.error;
      setError(code === 'FORMAT_REQUIRED' ? adminDict.books.missingFormat : adminDict.common.saveError);
      setSaving(false);
      return;
    }

    const saved = result.data;
    router.push(`/admin/books/${saved.id}?saved=1`);
    router.refresh();
  }

  const tabs = [
    { key: 'basic' as const, label: 'البيانات الأساسية' },
    { key: 'description' as const, label: 'الوصف والنشر' },
    { key: 'formats' as const, label: adminDict.books.formats },
    { key: 'media' as const, label: 'الصور' },
    { key: 'translations' as const, label: adminDict.books.translations },
  ];

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="flex flex-wrap gap-1 border-b border-border-subtle">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              'border-b-2 px-3 py-2 text-[0.8rem] transition-colors',
              tab === item.key
                ? 'border-gold text-gold-bright'
                : 'border-transparent text-ash hover:text-ivory',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'basic' ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="admin-label" htmlFor="title">
              {adminDict.books.titleAr} *
            </label>
            <input id="title" className="admin-input" value={values.title} onChange={(e) => set('title', e.target.value)} required />
          </div>
          <div>
            <label className="admin-label" htmlFor="subtitle">
              {adminDict.books.subtitleField}
            </label>
            <input id="subtitle" className="admin-input" value={values.subtitle} onChange={(e) => set('subtitle', e.target.value)} />
          </div>
          <div>
            <label className="admin-label" htmlFor="author">
              {adminDict.books.author}
            </label>
            <input id="author" className="admin-input" value={values.authorName} onChange={(e) => set('authorName', e.target.value)} />
          </div>
          <div>
            <label className="admin-label" htmlFor="slug">
              {adminDict.books.slug}
            </label>
            <input
              id="slug"
              className="admin-input"
              dir="ltr"
              value={values.slug}
              onChange={(e) => set('slug', e.target.value)}
              placeholder="tiryak-al-intiqam"
            />
          </div>
          <div>
            <label className="admin-label" htmlFor="code">
              {adminDict.books.code}
            </label>
            <input id="code" className="admin-input" dir="ltr" value={values.code} onChange={(e) => set('code', e.target.value)} />
          </div>
          <div>
            <label className="admin-label" htmlFor="category">
              {adminDict.books.category}
            </label>
            <select id="category" className="admin-select" value={values.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
              <option value="">{adminDict.common.none}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="series">
              {adminDict.books.series}
            </label>
            <select id="series" className="admin-select" value={values.seriesId} onChange={(e) => set('seriesId', e.target.value)}>
              <option value="">{adminDict.common.none}</option>
              {series.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="seriesPosition">
              {adminDict.books.seriesPosition}
            </label>
            <input
              id="seriesPosition"
              type="number"
              min={1}
              className="admin-input tabular"
              value={values.seriesPosition}
              onChange={(e) => set('seriesPosition', e.target.value)}
              disabled={!values.seriesId}
            />
          </div>
          <div>
            <label className="admin-label" htmlFor="language">
              {adminDict.books.language}
            </label>
            <select id="language" className="admin-select" value={values.originalLanguage} onChange={(e) => set('originalLanguage', e.target.value)}>
              <option value="ar">العربية</option>
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="genre">
              {adminDict.books.genre}
            </label>
            <input id="genre" className="admin-input" value={values.genre} onChange={(e) => set('genre', e.target.value)} />
          </div>
          <div className="md:col-span-2 flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 text-[0.78rem] text-ivory/85">
              <input type="checkbox" checked={values.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} className="size-4 accent-gold" />
              {adminDict.books.isFeatured}
            </label>
            <label className="flex items-center gap-2 text-[0.78rem] text-ivory/85">
              <input type="checkbox" checked={values.isVerified} onChange={(e) => set('isVerified', e.target.checked)} className="size-4 accent-gold" />
              {adminDict.books.isVerified}
            </label>
            <label className="flex items-center gap-2 text-[0.78rem] text-ivory/85">
              <input type="checkbox" checked={values.coverOverlay} onChange={(e) => set('coverOverlay', e.target.checked)} className="size-4 accent-gold" />
              تعتيم الغلاف خلف النص
            </label>
          </div>
        </div>
      ) : null}

      {tab === 'description' ? (
        <div className="grid gap-4">
          <div>
            <label className="admin-label" htmlFor="short">
              {adminDict.books.shortDescription}
            </label>
            <textarea id="short" rows={3} className="admin-textarea" value={values.shortDescription} onChange={(e) => set('shortDescription', e.target.value)} />
          </div>
          <div>
            <label className="admin-label" htmlFor="full">
              {adminDict.books.fullDescription} <span className="text-smoke">(Markdown)</span>
            </label>
            <textarea id="full" rows={10} className="admin-textarea" value={values.fullDescription} onChange={(e) => set('fullDescription', e.target.value)} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="admin-label" htmlFor="themes">
                {adminDict.books.themes}
              </label>
              <input id="themes" className="admin-input" value={values.themes} onChange={(e) => set('themes', e.target.value)} />
            </div>
            <div>
              <label className="admin-label" htmlFor="sample">
                {adminDict.books.sampleText}
              </label>
              <textarea id="sample" rows={3} className="admin-textarea" value={values.sampleText} onChange={(e) => set('sampleText', e.target.value)} />
            </div>
            <div>
              <label className="admin-label" htmlFor="pubDate">
                {adminDict.books.publicationDate}
              </label>
              <input id="pubDate" type="date" className="admin-input" dir="ltr" value={values.publicationDate} onChange={(e) => set('publicationDate', e.target.value)} />
            </div>
            <div>
              <label className="admin-label" htmlFor="status">
                {adminDict.books.publicationStatus}
              </label>
              <select
                id="status"
                className="admin-select"
                value={values.publicationStatus}
                onChange={(e) => set('publicationStatus', e.target.value as BookFormValues['publicationStatus'])}
              >
                <option value="DRAFT">{adminDict.books.draft}</option>
                <option value="SCHEDULED">{adminDict.books.scheduled}</option>
                <option value="PUBLISHED">{adminDict.books.published}</option>
                <option value="ARCHIVED">{adminDict.books.archived}</option>
              </select>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <label className="admin-label" htmlFor="isbn">
                {adminDict.books.isbn}
              </label>
              <input id="isbn" className="admin-input" dir="ltr" value={values.isbn} onChange={(e) => set('isbn', e.target.value)} />
            </div>
            <div>
              <label className="admin-label" htmlFor="publisher">
                {adminDict.books.publisher}
              </label>
              <input id="publisher" className="admin-input" value={values.publisher} onChange={(e) => set('publisher', e.target.value)} />
            </div>
            <div>
              <label className="admin-label" htmlFor="pages">
                {adminDict.books.pages}
              </label>
              <input id="pages" type="number" min={1} className="admin-input tabular" value={values.pages} onChange={(e) => set('pages', e.target.value)} />
            </div>
            <div>
              <label className="admin-label" htmlFor="edition">
                {adminDict.books.edition}
              </label>
              <input id="edition" className="admin-input" value={values.edition} onChange={(e) => set('edition', e.target.value)} />
            </div>
          </div>
        </div>
      ) : null}

      {tab === 'formats' ? (
        <div className="space-y-3">
          {values.formats.map((format, index) => (
            <div key={format.key} className="rounded-sm border border-border-subtle p-3">
              <div className="grid gap-3 md:grid-cols-4">
                <div>
                  <label className="admin-label">{adminDict.books.formatType}</label>
                  <select
                    className="admin-select"
                    value={format.type}
                    onChange={(e) => {
                      const type = e.target.value as FormatType;
                      setFormat(format.key, { type, isDigital: type.startsWith('DIGITAL') });
                    }}
                  >
                    {FORMAT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {FORMAT_LABEL[type]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="admin-label">{adminDict.common.salePrice} *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="admin-input tabular"
                    value={format.price}
                    onChange={(e) => setFormat(format.key, { price: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="admin-label">{adminDict.books.sku}</label>
                  <input className="admin-input" dir="ltr" value={format.sku} onChange={(e) => setFormat(format.key, { sku: e.target.value })} />
                </div>
                <div>
                  <label className="admin-label">{adminDict.books.stock}</label>
                  <input
                    type="number"
                    min={0}
                    className="admin-input tabular"
                    value={format.stock}
                    disabled={format.isDigital}
                    onChange={(e) => setFormat(format.key, { stock: e.target.value })}
                  />
                </div>
                <div>
                  <label className="admin-label">{adminDict.books.formatLabel}</label>
                  <input className="admin-input" value={format.label} onChange={(e) => setFormat(format.key, { label: e.target.value })} />
                </div>
                <div>
                  <label className="admin-label">{adminDict.common.compareAtPrice}</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="admin-input tabular"
                    value={format.compareAtPrice}
                    onChange={(e) => setFormat(format.key, { compareAtPrice: e.target.value })}
                  />
                </div>
                {format.isDigital ? (
                  <div className="md:col-span-2">
                    <label className="admin-label">{adminDict.books.digitalFile}</label>
                    <input
                      className="admin-input"
                      dir="ltr"
                      value={format.digitalFileUrl}
                      onChange={(e) => setFormat(format.key, { digitalFileUrl: e.target.value })}
                    />
                  </div>
                ) : null}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-[0.75rem] text-ivory/85">
                  <input
                    type="checkbox"
                    checked={format.isAvailable}
                    onChange={(e) => setFormat(format.key, { isAvailable: e.target.checked })}
                    className="size-4 accent-gold"
                  />
                  {adminDict.books.available}
                </label>
                {index > 0 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setValues((current) => ({
                        ...current,
                        formats: current.formats.filter((row) => row.key !== format.key),
                      }))
                    }
                    className="inline-flex items-center gap-1 text-[0.72rem] text-[#ffb3ad] hover:underline"
                  >
                    <Trash2 className="size-3" />
                    {adminDict.common.delete}
                  </button>
                ) : null}
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() =>
              setValues((current) => ({
                ...current,
                formats: [...current.formats, emptyFormat('HARDCOVER')],
              }))
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-xs border border-dashed border-border-strong px-3 text-[0.76rem] text-ivory hover:border-gold/50"
          >
            <Plus className="size-3.5" />
            {adminDict.books.addFormat}
          </button>
          <p className="text-[0.68rem] leading-5 text-smoke">{adminDict.books.noFormats}</p>
        </div>
      ) : null}

      {tab === 'media' ? (
        <div className="space-y-4">
          <ImageField
            label={adminDict.books.cover}
            value={values.coverUrl}
            onChange={(url) => set('coverUrl', url)}
            library={library}
            hint={adminDict.upload.hint}
          />
          <div className="space-y-2">
            <p className="admin-label">{adminDict.books.gallery}</p>
            {values.images.map((image, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  className="admin-input"
                  dir="ltr"
                  value={image.url}
                  onChange={(e) =>
                    set(
                      'images',
                      values.images.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, url: e.target.value } : row,
                      ),
                    )
                  }
                />
                <button
                  type="button"
                  onClick={() => set('images', values.images.filter((_, rowIndex) => rowIndex !== index))}
                  className="shrink-0 rounded-xs p-1.5 text-[#ffb3ad] hover:bg-crimson/15"
                  aria-label={adminDict.common.remove}
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => set('images', [...values.images, { url: '', alt: '' }])}
                className="inline-flex h-8 items-center gap-1 rounded-xs border border-dashed border-border-strong px-2.5 text-[0.72rem] text-ivory hover:border-gold/50"
              >
                <Plus className="size-3" />
                إضافة صورة
              </button>
              <LibraryPicker library={library} onPick={(url) => set('images', [...values.images, { url, alt: values.title }])} />
            </div>
          </div>
        </div>
      ) : null}

      {tab === 'translations' ? (
        <div className="grid gap-6 md:grid-cols-2">
          {(['fr', 'en'] as const).map((locale) => (
            <div key={locale} className="space-y-3 rounded-sm border border-border-subtle p-3">
              <p className="text-[0.75rem] font-medium uppercase tracking-[0.14em] text-gold">
                {locale === 'fr' ? 'Français' : 'English'}
              </p>
              <div>
                <label className="admin-label">{adminDict.books.titleAr}</label>
                <input
                  className="admin-input"
                  dir={locale}
                  value={values[locale].title}
                  onChange={(e) => set(locale, { ...values[locale], title: e.target.value })}
                />
              </div>
              <div>
                <label className="admin-label">{adminDict.books.subtitleField}</label>
                <input
                  className="admin-input"
                  dir={locale}
                  value={values[locale].subtitle}
                  onChange={(e) => set(locale, { ...values[locale], subtitle: e.target.value })}
                />
              </div>
              <div>
                <label className="admin-label">{adminDict.books.shortDescription}</label>
                <textarea
                  className="admin-textarea"
                  rows={3}
                  dir={locale}
                  value={values[locale].shortDescription}
                  onChange={(e) => set(locale, { ...values[locale], shortDescription: e.target.value })}
                />
              </div>
              <div>
                <label className="admin-label">{adminDict.books.fullDescription}</label>
                <textarea
                  className="admin-textarea"
                  rows={5}
                  dir={locale}
                  value={values[locale].fullDescription}
                  onChange={(e) => set(locale, { ...values[locale], fullDescription: e.target.value })}
                />
              </div>
            </div>
          ))}
          <p className="text-[0.68rem] leading-5 text-smoke md:col-span-2">{adminDict.books.translationsHint}</p>
        </div>
      ) : null}

      {error ? <p className="rounded-xs bg-crimson/15 px-3 py-2 text-[0.78rem] text-[#ffb3ad]">{error}</p> : null}

      <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-border-subtle bg-void/90 py-3 backdrop-blur">
        <button
          type="button"
          onClick={() => router.push('/admin/books')}
          className="h-9 rounded-xs border border-border-subtle px-3.5 text-[0.78rem] text-ivory hover:border-gold/40"
        >
          {adminDict.common.cancel}
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-9 items-center gap-1.5 rounded-xs bg-gradient-to-b from-fire to-crimson px-4 text-[0.8rem] text-ivory disabled:opacity-60"
        >
          {saving ? <Loader2 className="size-3.5 animate-spin" /> : null}
          {saving ? adminDict.common.saving : adminDict.common.save}
        </button>
      </div>
    </form>
  );
}

function LibraryPicker({ library, onPick }: { library: LibraryImage[]; onPick: (url: string) => void }) {
  const [open, setOpen] = useState(false);
  if (library.length === 0) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-8 items-center gap-1 rounded-xs border border-border-subtle px-2.5 text-[0.72rem] text-ivory hover:border-gold/40"
      >
        {adminDict.upload.chooseExisting}
      </button>
      {open ? (
        <div className="grid w-full grid-cols-4 gap-2 rounded-xs border border-border-subtle p-2 sm:grid-cols-6">
          {library.map((image) => (
            <button
              key={image.url}
              type="button"
              onClick={() => {
                onPick(image.url);
                setOpen(false);
              }}
              className="rounded-xs border border-transparent px-2 py-2 text-[0.62rem] text-ash hover:border-gold/50 hover:text-ivory"
              title={image.name}
            >
              {image.name}
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}
