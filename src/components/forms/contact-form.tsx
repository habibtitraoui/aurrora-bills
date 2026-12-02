'use client';

import { useState } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FieldError, Input, Label, Textarea } from '@/components/ui/form';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';

export function ContactForm({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const copy = dict.contact;
  const [values, setValues] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [state, setState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  const update = (key: keyof typeof values) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState('loading');
    setError(null);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, locale }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setError(data.error === 'RATE_LIMITED' ? dict.checkout.rateLimit : copy.error);
        setState('error');
        return;
      }
      setState('success');
      setValues({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch {
      setState('error');
      setError(copy.error);
    }
  }

  if (state === 'success') {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-emerald-700/40 bg-emerald-950/30 p-5 text-sm text-emerald-100">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden />
        <p>{copy.success}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="contact-name" required>
            {copy.name}
          </Label>
          <Input id="contact-name" value={values.name} onChange={update('name')} required minLength={2} autoComplete="name" />
        </div>
        <div>
          <Label htmlFor="contact-email">{copy.email}</Label>
          <Input
            id="contact-email"
            type="email"
            dir="ltr"
            value={values.email}
            onChange={update('email')}
            autoComplete="email"
          />
        </div>
        <div>
          <Label htmlFor="contact-phone">{copy.phone}</Label>
          <Input id="contact-phone" type="tel" dir="ltr" value={values.phone} onChange={update('phone')} autoComplete="tel" />
        </div>
        <div>
          <Label htmlFor="contact-subject">{copy.subject}</Label>
          <Input id="contact-subject" value={values.subject} onChange={update('subject')} maxLength={160} />
        </div>
      </div>
      <div>
        <Label htmlFor="contact-message" required>
          {copy.message}
        </Label>
        <Textarea
          id="contact-message"
          value={values.message}
          onChange={update('message')}
          required
          minLength={10}
          maxLength={4000}
          rows={6}
          placeholder={copy.messagePlaceholder}
        />
      </div>

      <FieldError>{error}</FieldError>

      <Button type="submit" disabled={state === 'loading'}>
        {state === 'loading' ? (
          <>
            <Loader2 className="animate-spin" aria-hidden />
            {copy.sending}
          </>
        ) : (
          <>
            <Send aria-hidden />
            {copy.send}
          </>
        )}
      </Button>
    </form>
  );
}
