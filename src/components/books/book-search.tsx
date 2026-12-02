'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { Search, X } from 'lucide-react';

/** Small search box used on the books page and in the header overlay. */
export function BookSearch({
  placeholder,
  initialValue = '',
  clearLabel,
}: {
  placeholder: string;
  initialValue?: string;
  clearLabel: string;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const [value, setValue] = useState(initialValue);
  const [, startTransition] = useTransition();

  useEffect(() => setValue(initialValue), [initialValue]);

  const submit = (next: string) => {
    const params = new URLSearchParams(
      typeof window !== 'undefined' ? window.location.search : '',
    );
    if (next.trim()) params.set('q', next.trim());
    else params.delete('q');
    params.delete('page');
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  };

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        submit(value);
      }}
      className="relative flex w-full items-center"
    >
      <Search className="pointer-events-none absolute start-3.5 size-4 text-smoke" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-11 w-full rounded-sm border border-border-subtle bg-void/60 ps-10 pe-24 text-sm text-ivory placeholder:text-smoke focus:border-gold/70 focus:outline-none focus:ring-2 focus:ring-gold/20"
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            setValue('');
            submit('');
          }}
          aria-label={clearLabel}
          className="absolute end-16 rounded-xs p-1 text-smoke hover:text-ivory"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      ) : null}
      <button
        type="submit"
        className="absolute end-1.5 h-8 rounded-xs bg-gold/90 px-3 text-[0.72rem] font-medium text-[#20160c] transition-colors hover:bg-gold-bright"
      >
        {placeholder}
      </button>
    </form>
  );
}
