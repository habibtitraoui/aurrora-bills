'use client';

import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { localeDirection, isValidLocale, defaultLocale, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n';
import { ErrorView } from '@/components/layout/error-view';

/**
 * Error boundary for the public website.
 *
 * Covers server-render and client-render failures in every `[locale]` page, so
 * a database outage or a bad query shows branded, translated copy with a retry
 * action instead of the browser's blank error page.
 */
export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const params = useParams<{ locale?: string }>();
  const locale: Locale = isValidLocale(params?.locale) ? params.locale : defaultLocale;
  const dict = getDictionary(locale).common;

  useEffect(() => {
    // The server-side copy is logged by instrumentation.onRequestError; this
    // keeps the browser console useful during local development.
    console.error(error);
  }, [error]);

  return (
    <ErrorView
      title={dict.errorTitle}
      body={dict.errorBody}
      homeHref={`/${locale}`}
      homeLabel={dict.errorHome}
      retryLabel={dict.retry}
      offlineTitle={dict.offlineTitle}
      offlineBody={dict.offlineBody}
      onRetry={reset}
    />
  );
}
