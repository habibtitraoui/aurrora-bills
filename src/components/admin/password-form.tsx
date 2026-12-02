'use client';

import { useState } from 'react';
import { Loader2, KeyRound } from 'lucide-react';
import { adminDict } from '@/i18n/admin';
import { cn } from '@/lib/utils';

export function PasswordForm() {
  const [values, setValues] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(null);
    if (values.newPassword !== values.confirmPassword) {
      setResult({ ok: false, message: adminDict.settings.passwordMismatch });
      return;
    }
    if (values.newPassword.length < 10) {
      setResult({ ok: false, message: adminDict.settings.passwordShort });
      return;
    }

    setSaving(true);
    try {
      const response = await fetch('/api/admin/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (response.ok && data.ok) {
        setResult({ ok: true, message: adminDict.settings.passwordChanged });
        setValues({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        const message =
          data.error === 'WRONG_PASSWORD'
            ? adminDict.settings.passwordWrong
            : data.error === 'WEAK'
              ? adminDict.settings.passwordShort
              : data.error === 'SAME_PASSWORD'
                ? 'كلمة المرور الجديدة مطابقة للحالية.'
                : adminDict.common.saveError;
        setResult({ ok: false, message });
      }
    } catch {
      setResult({ ok: false, message: adminDict.common.saveError });
    } finally {
      setSaving(false);
    }
  }

  const fields: { key: keyof typeof values; label: string; autoComplete: string }[] = [
    { key: 'currentPassword', label: adminDict.settings.currentPassword, autoComplete: 'current-password' },
    { key: 'newPassword', label: adminDict.settings.newPassword, autoComplete: 'new-password' },
    { key: 'confirmPassword', label: adminDict.settings.confirmPassword, autoComplete: 'new-password' },
  ];

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      {fields.map((field) => (
        <div key={field.key}>
          <label className="admin-label" htmlFor={`pwd-${field.key}`}>
            {field.label}
          </label>
          <input
            id={`pwd-${field.key}`}
            type="password"
            autoComplete={field.autoComplete}
            dir="ltr"
            className="admin-input"
            value={values[field.key]}
            onChange={(event) => setValues({ ...values, [field.key]: event.target.value })}
            required
          />
        </div>
      ))}

      {result ? (
        <p
          role="status"
          className={cn(
            'rounded-xs px-3 py-2 text-[0.74rem]',
            result.ok ? 'bg-emerald-950/40 text-emerald-200' : 'bg-crimson/15 text-[#ffb3ad]',
          )}
        >
          {result.message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xs border border-border-subtle px-3 text-[0.76rem] text-ivory hover:border-gold/40 disabled:opacity-60"
      >
        {saving ? <Loader2 className="size-3.5 animate-spin" /> : <KeyRound className="size-3.5" aria-hidden />}
        {adminDict.settings.changePassword}
      </button>
    </form>
  );
}
