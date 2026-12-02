import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Stars({
  value,
  size = 'sm',
  className,
  label,
}: {
  value: number;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
  label?: string;
}) {
  const sizes = { xs: 'size-3', sm: 'size-3.5', md: 'size-5' };
  const rounded = Math.round(value * 2) / 2;

  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      role="img"
      aria-label={label ?? `${value} / 5`}
    >
      {[1, 2, 3, 4, 5].map((index) => {
        const filled = rounded >= index;
        const half = !filled && rounded >= index - 0.5;
        return (
          <Star
            key={index}
            aria-hidden
            className={cn(
              sizes[size],
              filled || half ? 'fill-gold text-gold' : 'text-ash/40',
              half && 'opacity-60',
            )}
          />
        );
      })}
    </span>
  );
}

/** Read-only rating summary with the count, used on book pages and cards. */
export function RatingSummary({
  value,
  count,
  countLabel,
  className,
}: {
  value: number;
  count: number;
  countLabel: string;
  className?: string;
}) {
  if (count === 0) return null;
  return (
    <span className={cn('inline-flex items-center gap-2 text-xs text-muted', className)}>
      <Stars value={value} />
      <span className="tabular text-gold-bright">{value.toFixed(1)}</span>
      <span>{countLabel}</span>
    </span>
  );
}
