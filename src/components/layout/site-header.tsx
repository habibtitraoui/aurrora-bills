'use client';

import { useEffect, useState } from 'react';
import { LocaleLink, useParams } from '@/i18n/client-link';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { useCart } from '@/components/cart/cart-provider';
import { LocaleSwitcher } from './locale-switcher';
import { cn } from '@/lib/utils';

type NavItem = { href: string; label: string };

export function SiteHeader({
  locale,
  dict,
  instagramUrl,
}: {
  locale: 'ar' | 'fr' | 'en';
  dict: {
    nav: Record<string, string>;
    language: { label: string };
    cart: { title: string };
  };
  instagramUrl: string;
}) {
  const params = useParams<{ locale?: string }>();
  const activeLocale = (params?.locale ?? locale) as 'ar' | 'fr' | 'en';
  const { count, openCart, isReady } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const items: NavItem[] = [
    { href: '/', label: dict.nav.home },
    { href: '/about', label: dict.nav.about },
    { href: '/books', label: dict.nav.books },
    { href: '/series', label: dict.nav.series },
    { href: '/news', label: dict.nav.news },
    { href: '/reviews', label: dict.nav.reviews },
    { href: '/contact', label: dict.nav.contact },
  ];

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b transition-colors duration-300',
        scrolled
          ? 'border-border-subtle bg-void/92 backdrop-blur-md'
          : 'border-transparent bg-gradient-to-b from-void/85 to-transparent',
      )}
    >
      <div className="container-page flex h-[var(--header-height)] items-center gap-4">
        <LocaleLink
          href="/"
          locale={activeLocale}
          className="group flex items-center gap-2.5"
          aria-label="Aurora Bills"
        >
          <span className="flex size-9 items-center justify-center rounded-full border border-gold/40 bg-gradient-to-br from-burgundy to-void font-display text-[0.95rem] text-gold-bright shadow-[0_0_24px_-6px_rgba(198,161,106,0.6)]">
            AB
          </span>
          <span className="hidden flex-col leading-none sm:flex">
            <span className="font-display text-[1.05rem] tracking-[0.14em] text-ivory transition-colors group-hover:text-gold-bright">
              AURORA BILLS
            </span>
            <span className="mt-1 text-[0.62rem] tracking-[0.28em] text-smoke">أورورا بيليس</span>
          </span>
        </LocaleLink>

        <nav aria-label="Main" className="mx-auto hidden items-center gap-1 lg:flex">
          {items.map((item) => (
            <LocaleLink
              key={item.href}
              href={item.href}
              locale={activeLocale}
              className="rounded-sm px-3 py-2 text-[0.82rem] text-ivory/75 transition-colors hover:text-gold-bright"
            >
              {item.label}
            </LocaleLink>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-1 lg:ms-0">
          <LocaleLink
            href="/books"
            locale={activeLocale}
            aria-label={dict.nav.books}
            className="hidden size-9 items-center justify-center rounded-sm text-ash transition-colors hover:text-gold-bright sm:flex"
          >
            <Search className="size-4" aria-hidden />
          </LocaleLink>

          <LocaleSwitcher locale={activeLocale} label={dict.language.label} />

          <button
            type="button"
            onClick={openCart}
            aria-label={dict.cart.title}
            className="relative flex size-9 items-center justify-center rounded-sm text-ivory/85 transition-colors hover:text-gold-bright"
          >
            <ShoppingBag className="size-[1.15rem]" aria-hidden />
            {isReady && count > 0 ? (
              <span className="tabular absolute -end-0.5 -top-0.5 flex size-4.5 min-w-4.5 items-center justify-center rounded-full bg-fire px-1 text-[0.62rem] font-semibold text-ivory">
                {count > 99 ? '99+' : count}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={dict.nav.openMenu ?? 'Menu'}
            className="flex size-9 items-center justify-center rounded-sm text-ivory/85 transition-colors hover:text-gold-bright lg:hidden"
          >
            <Menu className="size-5" aria-hidden />
          </button>
        </div>
      </div>

      <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-void/85 backdrop-blur-sm" />
          <Dialog.Content className="fixed inset-y-0 z-50 flex h-full w-[min(22rem,90vw)] flex-col border-e border-border-subtle bg-charcoal shadow-2xl outline-none start-auto end-0">
            <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
              <span className="font-display text-sm tracking-[0.2em] text-gold">AURORA BILLS</span>
              <Dialog.Close className="rounded-sm p-1.5 text-muted hover:text-ivory">
                <X className="size-4" />
                <span className="sr-only">{dict.nav.closeMenu ?? 'Close'}</span>
              </Dialog.Close>
            </div>
            <nav aria-label="Mobile" className="flex flex-1 flex-col overflow-y-auto px-3 py-4">
              {items.map((item) => (
                <LocaleLink
                  key={item.href}
                  href={item.href}
                  locale={activeLocale}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-sm px-3 py-3 text-[0.95rem] text-ivory/85 transition-colors hover:bg-gold/10 hover:text-gold-bright"
                >
                  {item.label}
                </LocaleLink>
              ))}
            </nav>
            <div className="border-t border-border-subtle px-5 py-4">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="text-xs tracking-wide text-muted hover:text-gold-bright"
              >
                @auroraabills
              </a>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </header>
  );
}
