'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { GripVertical, Loader2, Plus, Trash2 } from 'lucide-react';
import { adminDict } from '@/i18n/admin';
import { ImageField } from './image-field';
import type { LibraryImage } from '@/lib/upload';
import { saveSeriesAction } from '@/app/admin/actions/series';
import type { SeriesStatus } from '@/db';

type BookOption = { id: string; title: string; slug: string };

export function SeriesForm({
  initial,
  allBooks,
  library,
}: {
  initial?: {
    id: string;
    name: string;
    slug: string;
    description: string;
    coverUrl: string;
    status: SeriesStatus;
    publicationInfo: string;
    isFeatured: boolean;
    sortOrder: number;
    books: BookOption[];
    fr: { name: string; description: string; publicationInfo: string };
    en: { name: string; description: string; publicationInfo: string };
  };
  allBooks: BookOption[];
  library: LibraryImage[];
}) {
  const router = useRouter();
  const [values, setValues] = useState({
    name: initial?.name ?? '',
    slug: initial?.slug ?? '',
    description: initial?.description ?? '',
    coverUrl: initial?.coverUrl ?? '',
    status: (initial?.status ?? 'ONGOING') as SeriesStatus,
    publicationInfo: initial?.publicationInfo ?? '',
    isFeatured: initial?.isFeatured ?? false,
    sortOrder: initial?.sortOrder ?? 0,
    fr: initial?.fr ?? { name: '', description: '', publicationInfo: '' },
    en: initial?.en ?? { name: '', description: '', publicationInfo: '' },
  });
  const [books, setBooks] = useState<BookOption[]>(initial?.books ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const available = allBooks.filter(
    (book) => !books.some((entry) => entry.id === book.id) && book.title.includes(query.trim()),
  );

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= books.length) return;
    const next = [...books];
    [next[index], next[target]] = [next[target], next[index]];
    setBooks(next);
  };

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!values.name.trim()) {
      setError('اسم السلسلة مطلوب.');
      return;
    }
    setSaving(true);
    const result = await saveSeriesAction({
      id: initial?.id,
      name: values.name,
      slug: values.slug,
      description: values.description,
      coverUrl: values.coverUrl,
      status: values.status,
      publicationInfo: values.publicationInfo,
      isFeatured: values.isFeatured,
      sortOrder: Number(values.sortOrder) || 0,
      bookIds: books.map((book) => book.id),
      fr: values.fr,
      en: values.en,
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    router.push(`/admin/series/${result.id}?saved=1`);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5 lg:grid-cols-[1.4fr_1fr]" noValidate>
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="admin-label" htmlFor="series-name">
              {adminDict.series.name} *
            </label>
            <input
              id="series-name"
              className="admin-input"
              value={values.name}
              onChange={(event) => setValues({ ...values, name: event.target.value })}
              required
            />
          </div>
          <div>
            <label className="admin-label" htmlFor="series-slug">
              {adminDict.books.slug}
            </label>
            <input
              id="series-slug"
              className="admin-input"
              dir="ltr"
              value={values.slug}
              onChange={(event) => setValues({ ...values, slug: event.target.value })}
            />
          </div>
          <div>
            <label className="admin-label" htmlFor="series-status">
              {adminDict.series.status}
            </label>
            <select
              id="series-status"
              className="admin-select"
              value={values.status}
              onChange={(event) => setValues({ ...values, status: event.target.value as SeriesStatus })}
            >
              <option value="ONGOING">{adminDict.series.statusOngoing}</option>
              <option value="COMPLETED">{adminDict.series.statusCompleted}</option>
              <option value="PLANNED">{adminDict.series.statusPlanned}</option>
              <option value="HIATUS">{adminDict.series.statusHiatus}</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="admin-label" htmlFor="series-description">
              {adminDict.series.description}
            </label>
            <textarea
              id="series-description"
              rows={4}
              className="admin-textarea"
              value={values.description}
              onChange={(event) => setValues({ ...values, description: event.target.value })}
            />
          </div>
          <div className="md:col-span-2">
            <label className="admin-label" htmlFor="series-info">
              {adminDict.series.publicationInfo}
            </label>
            <textarea
              id="series-info"
              rows={2}
              className="admin-textarea"
              value={values.publicationInfo}
              onChange={(event) => setValues({ ...values, publicationInfo: event.target.value })}
            />
          </div>
          <div>
            <label className="admin-label" htmlFor="series-sort">
              {adminDict.categories.sortOrder}
            </label>
            <input
              id="series-sort"
              type="number"
              className="admin-input tabular"
              value={values.sortOrder}
              onChange={(event) => setValues({ ...values, sortOrder: Number(event.target.value) })}
            />
          </div>
          <label className="flex items-center gap-2 self-end pb-2 text-[0.78rem] text-ivory/85">
            <input
              type="checkbox"
              checked={values.isFeatured}
              onChange={(event) => setValues({ ...values, isFeatured: event.target.checked })}
              className="size-4 accent-gold"
            />
            {adminDict.common.preview} / {adminDict.series.title}
          </label>
        </div>

        <div>
          <span className="admin-label">{adminDict.series.cover}</span>
          <ImageField
            label={adminDict.series.cover}
            value={values.coverUrl}
            onChange={(url) => setValues({ ...values, coverUrl: url })}
            library={library}
            aspect="aspect-[16/9]"
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {(['fr', 'en'] as const).map((locale) => (
            <div key={locale} className="space-y-2 rounded-sm border border-border-subtle p-3">
              <p className="text-[0.72rem] uppercase tracking-[0.14em] text-gold">
                {locale === 'fr' ? 'Français' : 'English'}
              </p>
              <input
                className="admin-input"
                placeholder={adminDict.series.name}
                value={values[locale].name}
                dir={locale}
                onChange={(event) => setValues({ ...values, [locale]: { ...values[locale], name: event.target.value } })}
              />
              <textarea
                className="admin-textarea"
                rows={3}
                placeholder={adminDict.series.description}
                value={values[locale].description}
                dir={locale}
                onChange={(event) =>
                  setValues({ ...values, [locale]: { ...values[locale], description: event.target.value } })
                }
              />
            </div>
          ))}
        </div>
      </div>

      <aside className="space-y-3">
        <div className="rounded-sm border border-border-subtle p-3">
          <p className="admin-label">{adminDict.series.readingOrder}</p>
          {books.length === 0 ? (
            <p className="py-3 text-center text-[0.75rem] text-smoke">{adminDict.series.noBooks}</p>
          ) : (
            <ol className="space-y-1.5">
              {books.map((book, index) => (
                <li key={book.id} className="flex items-center gap-2 rounded-xs bg-void/40 px-2 py-1.5">
                  <GripVertical className="size-3 text-smoke" aria-hidden />
                  <span className="tabular w-4 text-[0.7rem] text-gold">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-[0.78rem] text-ivory">{book.title}</span>
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    className="text-[0.62rem] text-ash hover:text-ivory disabled:opacity-30"
                    aria-label={adminDict.series.moveUp}
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === books.length - 1}
                    className="text-[0.62rem] text-ash hover:text-ivory disabled:opacity-30"
                    aria-label={adminDict.series.moveDown}
                  >
                    ▼
                  </button>
                  <button
                    type="button"
                    onClick={() => setBooks(books.filter((entry) => entry.id !== book.id))}
                    className="text-[#ffb3ad] hover:text-crimson"
                    aria-label={adminDict.series.removeBook}
                  >
                    <Trash2 className="size-3" />
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="rounded-sm border border-border-subtle p-3">
          <p className="admin-label">{adminDict.series.addBook}</p>
          <input
            className="admin-input mb-2"
            placeholder={adminDict.common.search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <ul className="max-h-52 space-y-1 overflow-y-auto">
            {available.slice(0, 30).map((book) => (
              <li key={book.id}>
                <button
                  type="button"
                  onClick={() => {
                    setBooks([...books, book]);
                    setQuery('');
                  }}
                  className="flex w-full items-center gap-1.5 rounded-xs px-2 py-1 text-start text-[0.76rem] text-ivory/80 hover:bg-gold/10 hover:text-gold-bright"
                >
                  <Plus className="size-3" aria-hidden />
                  <span className="truncate">{book.title}</span>
                </button>
              </li>
            ))}
            {available.length === 0 ? (
              <li className="px-2 py-2 text-[0.72rem] text-smoke">{adminDict.common.noResults}</li>
            ) : null}
          </ul>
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
