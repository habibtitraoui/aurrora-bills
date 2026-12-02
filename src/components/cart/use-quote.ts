'use client';

import { useEffect, useRef, useState } from 'react';
import { toQuoteItems, type CartItem } from './cart-provider';
import type { CartQuote } from '@/lib/services/commerce';
import type { Locale } from '@/i18n/config';

type QuoteOptions = {
  wilayaCode?: string;
  deliveryMethod?: 'HOME' | 'DESK';
  discountCode?: string;
};

/** Asks the server for the authoritative prices, stock and delivery quote. */
export function useQuote(items: CartItem[], locale: Locale, options: QuoteOptions) {
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const signature = JSON.stringify({ items: toQuoteItems(items), ...options, locale });
  const latest = useRef(0);

  useEffect(() => {
    if (items.length === 0) {
      setQuote(null);
      return;
    }
    const requestId = ++latest.current;
    const controller = new AbortController();
    setLoading(true);
    setError(false);

    fetch('/api/cart/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: toQuoteItems(items), locale, ...options }),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        return (await response.json()) as CartQuote;
      })
      .then((data) => {
        if (requestId === latest.current) setQuote(data);
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'AbortError') return;
        if (requestId === latest.current) setError(true);
      })
      .finally(() => {
        if (requestId === latest.current) setLoading(false);
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  return { quote, loading, error };
}
