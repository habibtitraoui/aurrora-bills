import Link from 'next/link';
import { cn } from '@/lib/utils';

/**
 * Page numbers with a window around the current page.
 *
 * The catalogue used to render one link per page, so a 200-page result set
 * produced 200 links on every visit. This keeps the row to at most
 * `2 * siblingCount + 5` items with ellipses, which stays stable in height and
 * cheap to render.
 */
export function pageWindow(
  current: number,
  total: number,
  siblingCount = 1,
): (number | 'gap-start' | 'gap-end')[] {
  // first + last + current + 2 siblings + 2 gaps
  const visible = siblingCount * 2 + 5;
  if (total <= visible) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const start = Math.max(2, current - siblingCount);
  const end = Math.min(total - 1, current + siblingCount);
  const pages: (number | 'gap-start' | 'gap-end')[] = [1];

  if (start > 2) pages.push('gap-start');
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < total - 1) pages.push('gap-end');

  pages.push(total);
  return pages;
}

export function Pagination({
  current,
  total,
  hrefFor,
  label,
  previousLabel,
  nextLabel,
}: {
  current: number;
  total: number;
  hrefFor: (page: number) => string;
  label: string;
  previousLabel: string;
  nextLabel: string;
}) {
  if (total <= 1) return null;

  const cell = 'tabular flex size-9 items-center justify-center rounded-sm border text-sm transition-colors';

  return (
    <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label={label}>
      <Link
        href={hrefFor(Math.max(1, current - 1))}
        aria-disabled={current === 1}
        className={cn(
          cell,
          'w-auto px-3 border-border-subtle',
          current === 1 ? 'pointer-events-none text-smoke' : 'text-ash hover:text-ivory',
        )}
      >
        {previousLabel}
      </Link>

      {pageWindow(current, total).map((entry) =>
        typeof entry === 'number' ? (
          <Link
            key={entry}
            href={hrefFor(entry)}
            aria-current={entry === current ? 'page' : undefined}
            className={cn(
              cell,
              entry === current
                ? 'border-gold/60 bg-gold/15 text-gold-bright'
                : 'border-border-subtle text-ash hover:text-ivory',
            )}
          >
            {entry}
          </Link>
        ) : (
          <span key={entry} aria-hidden className="px-1 text-smoke">
            …
          </span>
        ),
      )}

      <Link
        href={hrefFor(Math.min(total, current + 1))}
        aria-disabled={current === total}
        className={cn(
          cell,
          'w-auto px-3 border-border-subtle',
          current === total ? 'pointer-events-none text-smoke' : 'text-ash hover:text-ivory',
        )}
      >
        {nextLabel}
      </Link>
    </nav>
  );
}
