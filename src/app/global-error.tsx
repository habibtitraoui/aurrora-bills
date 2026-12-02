'use client';

import { useEffect } from 'react';
import { fontVariables } from '@/lib/fonts';
import './globals.css';

/**
 * Last-resort boundary: it replaces the root layout entirely, which is why it
 * must render its own <html> and <body> and cannot rely on any context.
 *
 * Reached when the `[locale]` or `admin` shell itself fails (for example the
 * database is unreachable while the layout loads settings). Without this file
 * Next renders a bare `__next_error__` shell — no branding, no copy, no retry.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="ar" dir="rtl" className={fontVariables}>
      <body className="flex min-h-dvh flex-col bg-void text-ivory">
        <main className="container-page flex flex-1 flex-col items-center justify-center py-24 text-center">
          <p className="eyebrow">500</p>
          <h1 className="mt-4 font-display text-4xl text-ivory">حدث خلل مؤقت</h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
            تعذّر تحميل الموقع بالكامل. لم يُفقد أي طلب — أعد المحاولة، وإذا استمر الخطأ فعاود
            المحاولة بعد قليل.
          </p>
          <p dir="ltr" className="mt-2 max-w-md text-xs text-smoke">
            The site could not be loaded. Nothing was lost — try again in a moment.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-11 items-center justify-center rounded-sm bg-gradient-to-b from-fire to-crimson px-5 text-sm font-medium text-ivory"
            >
              إعادة المحاولة
            </button>
            {/* A full reload is the only safe escape when the boundary itself failed. */}
            <a
              href="/ar"
              className="inline-flex h-11 items-center justify-center rounded-sm border border-border-strong px-5 text-sm text-ivory"
            >
              العودة إلى الرئيسية
            </a>
          </div>
          {error.digest ? (
            <p dir="ltr" className="mt-6 font-mono text-[0.7rem] text-smoke">
              ref: {error.digest}
            </p>
          ) : null}
        </main>
      </body>
    </html>
  );
}
