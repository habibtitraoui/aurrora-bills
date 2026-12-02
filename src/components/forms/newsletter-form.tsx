'use client';

import { useState } from 'react';
import { Check, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FieldError, Input, Label } from '@/components/ui/form';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { cn } from '@/lib/utils';

export function NewsletterForm({
  locale,
  dict,
  source = 'home',
  className,
}: {
  locale: Locale;
  dict: Dictionary;
  source?: string;
  className?: string;
}) {
  const copy = dict.home;
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<'idle' | 'loading' | 'success' | 'already' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!consent) {
      setError(dict.validation.consent);
      return;
    }
    setState('loading');
    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, consent: true, locale, source }),
      });
      const data = (await response.json()) as { ok?: boolean; alreadySubscribed?: boolean };
      if (!response.ok || !data.ok) {
        setState('error');
        setError(copy.newsletterError);
        return;
      }
      setState(data.alreadySubscribed ? 'already' : 'success');
      setEmail('');
      setName('');
    } catch {
      setState('error');
      setError(copy.newsletterError);
    }
  }

  if (state === 'success' || state === 'already') {
    return (
      <div
        className={cn(
          'flex items-center gap-3 rounded-sm border border-emerald-700/40 bg-emerald-950/40 px-4 py-4 text-sm text-emerald-100',
          className,
        )}
        role="status"
      >
        <Check className="size-4 shrink-0" aria-hidden />
        {state === 'already' ? copy.newsletterAlready : copy.newsletterSuccess}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className={cn('space-y-3', className)} noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="newsletter-email" required>
            {copy.newsletterEmail}
          </Label>
          <Input
            id="newsletter-email"
            type="email"
            dir="ltr"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={copy.newsletterEmailPlaceholder}
            aria-invalid={state === 'error' || undefined}
          />
        </div>
        <div>
          <Label htmlFor="newsletter-name">{copy.newsletterName}</Label>
          <Input
            id="newsletter-name"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={copy.newsletterNamePlaceholder}
          />
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 text-[0.8rem] leading-6 text-muted">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-1 size-4 shrink-0 rounded-xs border-border-strong bg-void accent-gold"
        />
        <span>{copy.newsletterConsent}</span>
      </label>

      <FieldError>{error}</FieldError>

      <Button type="submit" variant="gold" disabled={state === 'loading'}>
        {state === 'loading' ? (
          <>
            <Loader2 className="animate-spin" aria-hidden />
            {copy.newsletterSubmitting}
          </>
        ) : (
          <>
            <Send aria-hidden />
            {copy.newsletterSubmit}
          </>
        )}
      </Button>
    </form>
  );
}
