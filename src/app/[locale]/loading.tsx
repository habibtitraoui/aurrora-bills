import { PageSkeleton } from '@/components/ui/skeleton';

/**
 * Segment-level loading UI. Next shows this instantly while a page's server
 * render is in flight, which matters on a slow connection or a cold database
 * connection — previously the browser sat on the previous page with no
 * feedback until the new HTML arrived.
 */
export default function LocaleLoading() {
  return <PageSkeleton label="جارٍ التحميل…" />;
}
