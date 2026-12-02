import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-medium leading-5 transition-colors',
  {
    variants: {
      variant: {
        default: 'border-border-strong bg-ivory/[0.04] text-ivory',
        gold: 'border-gold/45 bg-gold/12 text-gold-bright',
        crimson: 'border-crimson/55 bg-crimson/15 text-[#ffb9b3]',
        success: 'border-emerald-700/50 bg-emerald-900/25 text-emerald-200',
        warning: 'border-amber-600/50 bg-amber-900/25 text-amber-200',
        info: 'border-sky-700/50 bg-sky-900/25 text-sky-200',
        muted: 'border-transparent bg-ivory/[0.06] text-muted',
        outline: 'border-border-strong bg-transparent text-ash',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export type BadgeProps = React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { badgeVariants };
