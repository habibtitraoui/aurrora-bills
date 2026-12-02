import { PageSkeleton } from '@/components/ui/skeleton';

/** News index skeleton (an index route cannot 404, so streaming is safe). */
export default function NewsLoading() {
  return <PageSkeleton cards={6} label="جارٍ تحميل الأخبار…" />;
}
