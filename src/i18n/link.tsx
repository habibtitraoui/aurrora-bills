'use client';

import Link, { type LinkProps } from 'next/link';
import { useParams } from 'next/navigation';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { defaultLocale, isValidLocale, type Locale } from './config';
import { withLocale } from './index';

type LocaleLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> &
  LinkProps & { children: ReactNode; locale?: Locale };

/** `next/link` that automatically prefixes public hrefs with the current locale. */
export function LocaleLink({ href, locale, children, ...props }: LocaleLinkProps) {
  const params = useParams<{ locale?: string }>();
  const activeLocale = locale ?? (isValidLocale(params?.locale) ? params.locale : defaultLocale);
  const target = typeof href === 'string' ? withLocale(href, activeLocale) : href;

  return (
    <Link href={target} {...props}>
      {children}
    </Link>
  );
}
