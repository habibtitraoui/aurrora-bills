import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'default',
  href,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: LucideIcon;
  tone?: 'default' | 'gold' | 'fire' | 'success' | 'muted' | 'warning' | 'crimson';
  href?: string;
}) {
  const tones = {
    default: 'text-ivory',
    gold: 'text-gold-bright',
    fire: 'text-[#ff9d95]',
    success: 'text-emerald-300',
    muted: 'text-muted',
    warning: 'text-amber-300',
    crimson: 'text-[#ffb3ad]',
  } as const;

  const body = (
    <div className="admin-panel h-full p-4 transition-colors hover:border-gold/30">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[0.72rem] text-smoke">{label}</p>
        {Icon ? <Icon className="size-4 text-gold/60" aria-hidden /> : null}
      </div>
      <p className={cn('tabular mt-2 font-display text-2xl', tones[tone])}>{value}</p>
      {hint ? <p className="mt-1 text-[0.66rem] leading-4 text-smoke">{hint}</p> : null}
    </div>
  );

  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}
