import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Section({
  children,
  className,
  id,
  tone = 'default',
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  tone?: 'default' | 'raised' | 'burgundy';
}) {
  const tones = {
    default: '',
    raised: 'bg-charcoal/45 border-y border-border-subtle',
    burgundy:
      'bg-gradient-to-b from-burgundy-deep/70 via-burgundy/25 to-void border-y border-crimson/20',
  };
  return (
    <section id={id} className={cn('relative py-16 md:py-24', tones[tone], className)}>
      {children}
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = 'start',
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string | null;
  action?: ReactNode;
  align?: 'start' | 'center';
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between',
        align === 'center' && 'md:flex-col md:items-center md:text-center',
        className,
      )}
    >
      <div className={cn('max-w-2xl', align === 'center' && 'mx-auto')}>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2 className="mt-3 font-display text-3xl leading-tight text-ivory md:text-[2.6rem]">
          {title}
        </h2>
        {description ? (
          <p className="mt-3 text-[0.95rem] leading-7 text-muted">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/** Decorative divider: a thin gold line with a diamond in the middle. */
export function Ornament({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center justify-center gap-3 text-gold/60', className)} aria-hidden>
      <span className="h-px w-16 bg-gradient-to-r from-transparent to-gold/50" />
      <span className="size-1.5 rotate-45 border border-gold/60" />
      <span className="h-px w-16 bg-gradient-to-l from-transparent to-gold/50" />
    </div>
  );
}
