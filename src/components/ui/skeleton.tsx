import { cn } from '@/lib/utils';

/** Grey placeholder block used by the `loading.tsx` route states. */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cn('animate-pulse rounded-xs bg-ivory/[0.07]', className)}
      {...props}
    />
  );
}

/**
 * Skeleton for a page that is a hero plus a grid of cards — the shape shared by
 * the catalogue, series, news and reviews pages.
 */
export function PageSkeleton({
  cards = 6,
  label,
  showHero = true,
}: {
  cards?: number;
  label: string;
  showHero?: boolean;
}) {
  return (
    <div className="container-page py-12" role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>

      {showHero ? (
        <div className="mb-12 space-y-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-2/3 max-w-md" />
          <Skeleton className="h-4 w-full max-w-lg" />
        </div>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }, (_, index) => (
          <div key={index} className="space-y-3">
            <Skeleton className="aspect-[3/4] w-full rounded-lg" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}
