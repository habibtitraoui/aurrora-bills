'use client';

import { useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { LOCALE_COOKIE, localeNames, localeShort, type Locale } from '@/i18n/config';
import { switchLocalePath } from '@/i18n';
import { cn } from '@/lib/utils';

export function LocaleSwitcher({
  locale,
  label,
  className,
  variant = 'bar',
}: {
  locale: Locale;
  label: string;
  className?: string;
  variant?: 'bar' | 'inline';
}) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [current, setCurrent] = useState(locale);

  const change = (next: Locale) => {
    if (next === current) return;
    document.cookie = `${LOCALE_COOKIE}=${next};path=/;max-age=31536000;samesite=lax`;
    const target = switchLocalePath(pathname, next);
    setCurrent(next);
    startTransition(() => router.push(target));
  };

  if (variant === 'inline') {
    return (
      <select
        aria-label={label}
        value={current}
        onChange={(event) => change(event.target.value as Locale)}
        className="h-9 rounded-sm border border-border-subtle bg-void/60 px-2 text-xs text-ivory"
      >
        {(Object.keys(localeNames) as Locale[]).map((item) => (
          <option key={item} value={item}>
            {localeNames[item]}
          </option>
        ))}
      </select>
    );
  }

  return (
    <div
      role="group"
      aria-label={label}
      className={cn('flex items-center gap-0.5 text-[0.7rem]', className)}
      data-pending={pending || undefined}
    >
      {(Object.keys(localeNames) as Locale[]).map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => change(item)}
          aria-current={item === current ? 'true' : undefined}
          className={cn(
            'rounded-xs px-1.5 py-1 tracking-[0.12em] transition-colors',
            item === current
              ? 'text-gold-bright'
              : 'text-smoke hover:text-ivory',
          )}
        >
          {localeShort[item]}
        </button>
      ))}
    </div>
  );
}
