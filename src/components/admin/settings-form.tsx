'use client';

import { useState, useTransition } from 'react';
import { Loader2, Save } from 'lucide-react';
import { adminDict } from '@/i18n/admin';
import { saveSharedSettingsAction } from '@/app/admin/actions/content';
import { cn } from '@/lib/utils';

type Json = string | number | boolean | Json[] | { [key: string]: Json };

const LABELS: Record<string, string> = {
  siteName: adminDict.settings.siteName,
  siteNameAr: adminDict.settings.siteNameAr,
  currency: adminDict.settings.currency,
  code: adminDict.settings.currencyCode,
  symbolAr: adminDict.settings.symbolAr,
  symbolLatin: adminDict.settings.symbolLatin,
  freeDeliveryThreshold: adminDict.settings.freeDeliveryThreshold,
  lowStockThreshold: adminDict.settings.lowStockThreshold,
  reviewsRequireApproval: adminDict.settings.reviewsRequireApproval,
  orderNotificationEmail: adminDict.settings.orderNotificationEmail,
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  x: 'X (Twitter)',
  goodreads: 'Goodreads',
  youtube: 'YouTube',
};

export function SettingsForm({
  settingKey,
  initial,
  submitLabel = adminDict.common.save,
}: {
  settingKey: 'general' | 'social';
  initial: Record<string, unknown>;
  submitLabel?: string;
}) {
  const [values, setValues] = useState<Record<string, unknown>>(initial);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const patch = (key: string, value: unknown) => {
    setValues((current) => ({ ...current, [key]: value }));
    setResult(null);
  };

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData();
    formData.set('key', settingKey);
    formData.set('payload', JSON.stringify(values));
    startTransition(async () => {
      const response = await saveSharedSettingsAction(formData);
      setResult({ ok: response.ok, message: response.message });
    });
  }

  function renderField(key: string, value: unknown, depth = 0): React.ReactNode {
    const label = LABELS[key] ?? key;

    if (typeof value === 'boolean') {
      return (
        <label key={key} className="flex items-center gap-2 text-[0.78rem] text-ivory/85">
          <input type="checkbox" checked={value} onChange={(event) => patch(key, event.target.checked)} className="size-4 accent-gold" />
          {label}
        </label>
      );
    }

    if (typeof value === 'number') {
      return (
        <div key={key}>
          <label className="admin-label" htmlFor={`${settingKey}-${key}`}>
            {label}
          </label>
          <input
            id={`${settingKey}-${key}`}
            type="number"
            min={0}
            className="admin-input tabular"
            value={value}
            onChange={(event) => patch(key, Number(event.target.value))}
          />
          {key === 'freeDeliveryThreshold' ? (
            <p className="mt-1 text-[0.64rem] text-smoke">{adminDict.settings.freeDeliveryHint}</p>
          ) : null}
        </div>
      );
    }

    if (typeof value === 'object' && value !== null) {
      return (
        <fieldset key={key} className={cn('space-y-3 rounded-sm border border-border-subtle p-3', depth > 0 && 'ms-2')}>
          <legend className="px-1 text-[0.74rem] text-gold">{label}</legend>
          {Object.entries(value as Record<string, unknown>).map(([childKey, childValue]) =>
            renderField(childKey, childValue, depth + 1),
          )}
        </fieldset>
      );
    }

    const isEmail = key === 'orderNotificationEmail';
    return (
      <div key={key}>
        <label className="admin-label" htmlFor={`${settingKey}-${key}`}>
          {label}
        </label>
        <input
          id={`${settingKey}-${key}`}
          type={isEmail ? 'email' : 'text'}
          dir={isEmail || settingKey === 'social' ? 'ltr' : undefined}
          className="admin-input"
          value={String(value ?? '')}
          onChange={(event) => patch(key, event.target.value)}
        />
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {Object.entries(values)
          .filter(([key]) => !['currency'].includes(key))
          .map(([key, value]) => renderField(key, value))}
      </div>

      {values.currency ? (
        <div className="rounded-sm border border-border-subtle p-3">
          <p className="mb-2 text-[0.74rem] text-gold">{adminDict.settings.currency}</p>
          <div className="grid gap-3 md:grid-cols-3">
            {Object.entries(values.currency as Record<string, unknown>).map(([key, value]) => (
              <div key={key}>
                <label className="admin-label" htmlFor={`currency-${key}`}>
                  {LABELS[key] ?? key}
                </label>
                <input
                  id={`currency-${key}`}
                  className="admin-input"
                  dir="ltr"
                  value={String(value ?? '')}
                  onChange={(event) => patch('currency', { ...(values.currency as Record<string, unknown>), [key]: event.target.value })}
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {result ? (
        <p
          role="status"
          className={cn(
            'rounded-xs px-3 py-2 text-[0.76rem]',
            result.ok ? 'bg-emerald-950/40 text-emerald-200' : 'bg-crimson/15 text-[#ffb3ad]',
          )}
        >
          {result.message}
        </p>
      ) : null}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 items-center gap-1.5 rounded-xs bg-gradient-to-b from-fire to-crimson px-4 text-[0.78rem] text-ivory disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" aria-hidden />}
          {pending ? adminDict.common.saving : submitLabel}
        </button>
      </div>
    </form>
  );
}
