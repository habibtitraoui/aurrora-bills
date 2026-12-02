'use client';

import { ErrorView } from '@/components/layout/error-view';
import { adminDict } from '@/i18n/admin';

/** Error boundary for the admin dashboard (Arabic / RTL). */
export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // The server copy is logged by instrumentation.onRequestError.
  if (process.env.NODE_ENV !== 'production') console.error(error);

  return (
    <ErrorView
      variant="admin"
      title={adminDict.common.errorTitle}
      body={adminDict.common.errorBody}
      homeHref="/admin"
      homeLabel={adminDict.common.errorHome}
      retryLabel={adminDict.common.retry}
      offlineTitle={adminDict.common.offlineTitle}
      offlineBody={adminDict.common.offlineBody}
      onRetry={reset}
    />
  );
}
