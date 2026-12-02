import { PageSkeleton } from '@/components/ui/skeleton';

/**
 * Loading UI for the catalogue index only.
 *
 * It is deliberately NOT at the `[locale]` segment: a `loading.tsx` there makes
 * Next stream the shell before the page resolves, which commits a 200 status —
 * and every public 404 (`notFound()` for an unknown book, series, article or
 * order token) then answered 200 instead of 404. Index routes cannot 404, so
 * they are the safe place for a streaming skeleton.
 */
export default function BooksLoading() {
  return <PageSkeleton cards={9} label="جارٍ تحميل الكتب…" />;
}
