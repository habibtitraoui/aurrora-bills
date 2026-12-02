'use client';

import { useEffect, useState } from 'react';
import { Home, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * Shared full-page failure view used by the public site, the admin dashboard
 * and the global fallback. Client component because it owns the retry button
 * (`reset`) and the offline detector.
 *
 * Deliberately shows no stack trace, request id or error message: those belong
 * in the server log (`instrumentation.ts`), not in the browser.
 */
export function ErrorView({
  title,
  body,
  homeHref,
  homeLabel,
  retryLabel,
  onRetry,
  offlineTitle,
  offlineBody,
  variant = 'site',
}: {
  title: string;
  body: string;
  homeHref: string;
  homeLabel: string;
  retryLabel: string;
  onRetry: () => void;
  offlineTitle: string;
  offlineBody: string;
  variant?: 'site' | 'admin';
}) {
  const offline = useOffline();

  return (
    <div
      className={cn(
        'flex min-h-[60vh] items-center justify-center px-4 py-20',
        variant === 'admin' && 'bg-void text-ivory',
      )}
    >
      <div className="w-full max-w-md text-center" role="alert" aria-live="assertive">
        <p className="eyebrow">{offline ? 'OFFLINE' : '500'}</p>
        <h1 className="mt-4 font-display text-3xl text-ivory sm:text-4xl">
          {offline ? offlineTitle : title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">{offline ? offlineBody : body}</p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button onClick={onRetry} disabled={offline}>
            <RefreshCw aria-hidden />
            {retryLabel}
          </Button>
          <Button asChild variant="outline">
            <a href={homeHref}>
              <Home aria-hidden />
              {homeLabel}
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Tracks `navigator.onLine` so the view can explain a network failure. */
function useOffline(): boolean {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  return offline;
}
