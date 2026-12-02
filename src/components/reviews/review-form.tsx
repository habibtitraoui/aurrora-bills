'use client';

import { useState } from 'react';
import { CheckCircle2, Loader2, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FieldError, FieldHint, Input, Label, Select, Textarea } from '@/components/ui/form';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';
import { cn } from '@/lib/utils';

type BookOption = { id: string; slug: string; title: string };

export function ReviewForm({
  books,
  locale,
  dict,
  defaultBookId,
}: {
  books: BookOption[];
  locale: Locale;
  dict: Dictionary;
  defaultBookId?: string;
}) {
  const copy = dict.reviews;
  const [bookId, setBookId] = useState(defaultBookId ?? books[0]?.id ?? '');
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setState('loading');
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId,
          rating,
          customerName: name,
          title,
          text,
          orderNumber,
          phone,
          locale,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; verified?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setState('error');
        setError(
          data.error === 'ORDER_NOT_MATCHED'
            ? dict.reviews.error
            : data.error === 'RATE_LIMITED'
              ? dict.checkout.rateLimit
              : dict.reviews.error,
        );
        return;
      }
      setVerified(Boolean(data.verified));
      setState('success');
    } catch {
      setState('error');
      setError(dict.reviews.error);
    }
  }

  if (state === 'success') {
    return (
      <div className="rounded-lg border border-emerald-700/40 bg-emerald-950/30 p-6 text-center">
        <CheckCircle2 className="mx-auto size-8 text-emerald-300" aria-hidden />
        <p className="mt-3 font-display text-xl text-ivory">{copy.success}</p>
        <p className="mt-2 text-sm text-muted">{copy.moderationNote}</p>
        {verified ? (
          <p className="mt-2 text-xs text-emerald-200">✓ {copy.verifiedPurchase}</p>
        ) : null}
      </div>
    );
  }

  if (books.length === 0) {
    return <p className="text-sm text-muted">{dict.home.featuredEmpty}</p>;
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="review-book" required>
            {copy.selectBook}
          </Label>
          <Select id="review-book" value={bookId} onChange={(event) => setBookId(event.target.value)} required>
            {books.map((book) => (
              <option key={book.id} value={book.id}>
                {book.title}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="review-name" required>
            {copy.yourName}
          </Label>
          <Input
            id="review-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            minLength={2}
            autoComplete="name"
          />
        </div>
      </div>

      <fieldset>
        <legend className="mb-1.5 block text-[0.8rem] font-medium text-ivory/85">{copy.yourRating}</legend>
        <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              onMouseEnter={() => setHover(value)}
              aria-label={`${value} / 5`}
              aria-pressed={rating === value}
              className="p-0.5"
            >
              <Star
                className={cn(
                  'size-6 transition-colors',
                  (hover || rating) >= value ? 'fill-gold text-gold' : 'text-ash/40',
                )}
                aria-hidden
              />
            </button>
          ))}
          <span className="tabular ms-2 text-sm text-muted">{rating} / 5</span>
        </div>
      </fieldset>

      <div>
        <Label htmlFor="review-title">{copy.reviewTitle}</Label>
        <Input id="review-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} />
      </div>

      <div>
        <Label htmlFor="review-text" required>
          {copy.yourReview}
        </Label>
        <Textarea
          id="review-text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          required
          minLength={10}
          maxLength={3000}
          rows={5}
        />
        <FieldHint>{copy.moderationNote}</FieldHint>
      </div>

      <div className="grid gap-4 rounded-sm border border-border-subtle bg-void/30 p-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="review-order">{copy.orderNumber}</Label>
          <Input
            id="review-order"
            value={orderNumber}
            onChange={(event) => setOrderNumber(event.target.value)}
            placeholder="AB-20260101-0001"
            dir="ltr"
          />
          <FieldHint>{copy.orderNumberHint}</FieldHint>
        </div>
        <div>
          <Label htmlFor="review-phone">{copy.phone}</Label>
          <Input
            id="review-phone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder={dict.checkout.phonePlaceholder}
            dir="ltr"
            inputMode="tel"
          />
        </div>
      </div>

      <FieldError>{error}</FieldError>

      <Button type="submit" disabled={state === 'loading'} className="w-full sm:w-auto">
        {state === 'loading' ? (
          <>
            <Loader2 className="animate-spin" aria-hidden />
            {copy.submitting}
          </>
        ) : (
          copy.submit
        )}
      </Button>
    </form>
  );
}
