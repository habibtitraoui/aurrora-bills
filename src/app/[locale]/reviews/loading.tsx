import { PageSkeleton } from '@/components/ui/skeleton';

/** Reviews index skeleton. */
export default function ReviewsLoading() {
  return <PageSkeleton cards={6} label="جارٍ تحميل التقييمات…" />;
}
