'use client';

import { useState, useTransition } from 'react';
import { Loader2, RotateCcw, Save } from 'lucide-react';
import { adminDict } from '@/i18n/admin';
import { ImageField } from './image-field';
import type { LibraryImage } from '@/lib/upload';
import { saveContentAction } from '@/app/admin/actions/content';
import { cn } from '@/lib/utils';

type Json = string | number | boolean | string[] | Json[] | { [key: string]: Json };
type ContentValue = Record<string, Json>;

const FIELD_LABELS: Record<string, string> = {
  eyebrow: 'سطر علوي',
  title: 'العنوان',
  subtitle: 'الوصف',
  primaryCta: 'الزر الأساسي',
  secondaryCta: 'الزر الثانوي',
  backgroundUrl: 'صورة الخلفية',
  featuredBookId: 'معرّف الكتاب المميز',
  showFeaturedBook: 'إظهار الكتاب المميز',
  text: 'النص',
  portraitUrl: 'صورة الكاتبة',
  interests: 'الاهتمامات',
  name: 'الاسم',
  headline: 'العبارة التعريفية',
  biography: 'السيرة',
  journey: 'الرحلة',
  achievements: 'الإنجازات',
  events: 'المشاركات والفعاليات',
  tagline: 'الشعار النصي',
  copyright: 'حقوق النشر',
  email: 'البريد الإلكتروني',
  phone: 'الهاتف',
  address: 'العنوان',
  hours: 'أوقات العمل',
  responseNote: 'ملاحظة وقت الرد',
  enabled: 'مفعّل',
  ctaLabel: 'نص الزر',
  ctaUrl: 'رابط الزر',
  description: 'وصف مختصر',
  ogImage: 'صورة المشاركة',
  cod: 'الدفع عند الاستلام',
  bankTransfer: 'تحويل بنكي',
  postalTransfer: 'تحويل بريدي',
  instructions: 'تعليمات الدفع',
};

const IMAGE_KEYS = new Set(['backgroundUrl', 'portraitUrl', 'ogImage']);
const LONG_KEYS = new Set(['text', 'biography', 'journey', 'achievements', 'events', 'instructions', 'subtitle', 'description']);
const LINE_KEYS = new Set(['interests']);

export function ContentEditor({
  blocks,
  values,
  library,
}: {
  blocks: string[];
  values: Record<string, Record<'ar' | 'fr' | 'en', ContentValue>>;
  library: LibraryImage[];
}) {
  const [block, setBlock] = useState(blocks[0]);
  const [locale, setLocale] = useState<'ar' | 'fr' | 'en'>('ar');
  const [drafts, setDrafts] = useState(values);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const current = drafts[block]?.[locale] ?? {};

  function patch(key: string, value: Json) {
    setDrafts((previous) => ({
      ...previous,
      [block]: {
        ...previous[block],
        [locale]: { ...previous[block][locale], [key]: value },
      },
    }));
    setResult(null);
  }

  function submit(mode: 'save' | 'reset') {
    const formData = new FormData();
    formData.set('key', block);
    formData.set('locale', locale);
    formData.set('mode', mode);
    formData.set('payload', JSON.stringify(current));
    startTransition(async () => {
      const response = await saveContentAction(formData);
      setResult({ ok: response.ok, message: response.message });
      if (response.ok && mode === 'save') {
        window.setTimeout(() => window.location.reload(), 600);
      }
    });
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[220px_1fr]">
      <aside className="space-y-1">
        {blocks.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setBlock(key);
              setResult(null);
            }}
            className={cn(
              'w-full rounded-xs px-3 py-2 text-start text-[0.78rem] transition-colors',
              block === key ? 'bg-gold/12 text-gold-bright' : 'text-ash hover:bg-void/60 hover:text-ivory',
            )}
          >
            {adminDict.content.blocks[key as keyof typeof adminDict.content.blocks] ?? key}
          </button>
        ))}
      </aside>

      <section className="admin-panel p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
          <div>
            <h2 className="text-sm text-ivory">
              {adminDict.content.blocks[block as keyof typeof adminDict.content.blocks] ?? block}
            </h2>
            <p className="mt-0.5 text-[0.68rem] text-smoke">
              {adminDict.content.blockHints[block as keyof typeof adminDict.content.blockHints] ?? ''}
            </p>
          </div>
          <div className="flex gap-1">
            {(['ar', 'fr', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => {
                  setLocale(code);
                  setResult(null);
                }}
                className={cn(
                  'rounded-xs border px-2.5 py-1 text-[0.7rem]',
                  locale === code
                    ? 'border-gold/60 bg-gold/12 text-gold-bright'
                    : 'border-border-subtle text-ash hover:text-ivory',
                )}
              >
                {code === 'ar' ? 'العربية' : code === 'fr' ? 'Français' : 'English'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {Object.entries(current).map(([key, value]) => (
            <Field
              key={key}
              name={key}
              value={value}
              locale={locale}
              library={library}
              onChange={(next) => patch(key, next)}
            />
          ))}
        </div>

        {result ? (
          <p
            role="status"
            className={cn(
              'mt-4 rounded-xs px-3 py-2 text-[0.76rem]',
              result.ok ? 'bg-emerald-950/40 text-emerald-200' : 'bg-crimson/15 text-[#ffb3ad]',
            )}
          >
            {result.message}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle pt-3">
          <button
            type="button"
            onClick={() => submit('reset')}
            disabled={pending}
            className="inline-flex h-9 items-center gap-1.5 rounded-xs border border-border-subtle px-3 text-[0.76rem] text-ivory hover:border-gold/40 disabled:opacity-50"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            {adminDict.content.resetBlock}
          </button>
          <button
            type="button"
            onClick={() => submit('save')}
            disabled={pending}
            className="inline-flex h-9 items-center gap-1.5 rounded-xs bg-gradient-to-b from-fire to-crimson px-4 text-[0.78rem] text-ivory disabled:opacity-60"
          >
            {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" aria-hidden />}
            {pending ? adminDict.common.saving : adminDict.common.save}
          </button>
        </div>
      </section>
    </div>
  );
}

function Field({
  name,
  value,
  locale,
  library,
  onChange,
  depth = 0,
}: {
  name: string;
  value: Json;
  locale: 'ar' | 'fr' | 'en';
  library: LibraryImage[];
  onChange: (value: Json) => void;
  depth?: number;
}) {
  const label = FIELD_LABELS[name] ?? name;

  if (typeof value === 'boolean') {
    return (
      <label className="flex items-center gap-2 text-[0.78rem] text-ivory/85">
        <input
          type="checkbox"
          checked={value}
          onChange={(event) => onChange(event.target.checked)}
          className="size-4 accent-gold"
        />
        {label}
      </label>
    );
  }

  if (typeof value === 'number') {
    return (
      <div>
        <label className="admin-label">{label}</label>
        <input
          type="number"
          className="admin-input tabular"
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
        />
      </div>
    );
  }

  if (Array.isArray(value)) {
    return (
      <div>
        <label className="admin-label">{label}</label>
        <textarea
          rows={4}
          dir={locale}
          className="admin-textarea"
          value={value.join('\n')}
          onChange={(event) =>
            onChange(
              event.target.value
                .split('\n')
                .map((line) => line.trim())
                .filter(Boolean),
            )
          }
        />
        {LINE_KEYS.has(name) ? <p className="mt-1 text-[0.64rem] text-smoke">{adminDict.content.linesHint}</p> : null}
      </div>
    );
  }

  if (typeof value === 'object' && value !== null) {
    return (
      <fieldset className={cn('space-y-3 rounded-sm border border-border-subtle p-3', depth > 0 && 'ms-2')}>
        <legend className="px-1 text-[0.74rem] text-gold">{label}</legend>
        {Object.entries(value).map(([childKey, childValue]) => (
          <Field
            key={childKey}
            name={childKey}
            value={childValue as Json}
            locale={locale}
            library={library}
            depth={depth + 1}
            onChange={(next) =>
              onChange({ ...(value as Record<string, Json>), [childKey]: next })
            }
          />
        ))}
      </fieldset>
    );
  }

  if (IMAGE_KEYS.has(name)) {
    return (
      <ImageField
        label={label}
        value={String(value ?? '')}
        onChange={(url) => onChange(url)}
        library={library}
        aspect="aspect-[16/9]"
      />
    );
  }

  if (LONG_KEYS.has(name) || String(value ?? '').length > 90) {
    return (
      <div>
        <label className="admin-label">{label}</label>
        <textarea
          rows={name === 'biography' || name === 'instructions' ? 8 : 3}
          dir={locale}
          className="admin-textarea"
          value={String(value ?? '')}
          onChange={(event) => onChange(event.target.value)}
        />
        <p className="mt-1 text-[0.62rem] text-smoke">{adminDict.content.markdownHint}</p>
      </div>
    );
  }

  return (
    <div>
      <label className="admin-label">{label}</label>
      <input
        className="admin-input"
        dir={locale}
        value={String(value ?? '')}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
