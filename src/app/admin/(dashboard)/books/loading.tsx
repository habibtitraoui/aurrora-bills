import { Skeleton } from '@/components/ui/skeleton';

/** Books table skeleton. */
export default function AdminBooksLoading() {
  return (
    <div className="space-y-4" role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">جارٍ تحميل الكتب…</span>
      <Skeleton className="h-6 w-40" />
      {Array.from({ length: 8 }, (_, index) => (
        <Skeleton key={index} className="h-12 w-full" />
      ))}
    </div>
  );
}
