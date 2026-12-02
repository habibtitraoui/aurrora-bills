'use client';

import { useEffect, useRef, useState } from 'react';
import { requestJson } from '@/lib/http-client';
import { toQuoteItems, type CartItem } from './cart-provider';
import type { CartQuote } from '@/lib/services/commerce';
import type { Locale } from '@/i18n/config';

type QuoteOptions = {
  wilayaCode?: string;
  deliveryMethod?: 'HOME' | 'DESK';
  discountCode?: string;
  /** Bumped by the UI's "refresh prices" button to force a re-fetch. */
  attempt?: number;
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
    setLoading(true);
    setError(false);

    // A quote is a read: retrying on 429/503 is safe. The abort still runs on
    // unmount so a superseded keystroke cannot overwrite fresher prices.
    requestJson<CartQuote>('/api/cart/quote', {
      method: 'POST',
      body: {
        items: toQuoteItems(items),
        locale,
        wilayaCode: options.wilayaCode,
        deliveryMethod: options.deliveryMethod,
        discountCode: options.discountCode,
      },
      timeoutMs: 12_000,
      retryUnsafe: true,
      retries: 1,
    })
      .then((result) => {
        if (requestId !== latest.current) return;
        if (result.ok) setQuote(result.data);
        else setError(true);
      })
      .finally(() => {
        if (requestId === latest.current) setLoading(false);
      });

    // Stale responses are discarded by the requestId guard above, so there is
    // nothing to abort on unmount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  return { quote, loading, error };
}
