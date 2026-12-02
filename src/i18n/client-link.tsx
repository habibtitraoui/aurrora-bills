'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { defaultLocale, isValidLocale } from '@/i18n/config';
import { withLocale } from '@/i18n';

export { useParams };

type LocaleLinkProps = {
  href: string;
  children: ReactNode;
  locale?: 'ar' | 'fr' | 'en';
  className?: string;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  target?: string;
  rel?: string;
  title?: string;
  id?: string;
  prefetch?: boolean | null;
  replace?: boolean;
  scroll?: boolean;
  'aria-label'?: string;
  'aria-current'?: 'page' | 'true' | 'false' | undefined;
  dir?: string;
  style?: React.CSSProperties;
};

/** `next/link` that prefixes public hrefs with the active locale. */
export function LocaleLink({ href, locale, children, ...props }: LocaleLinkProps) {
  const params = useParams<{ locale?: string }>();
  const active =
    locale ?? (isValidLocale(params?.locale) ? params.locale : defaultLocale);

  return (
    <Link href={withLocale(href, active)} {...props}>
      {children}
    </Link>
  );
}
