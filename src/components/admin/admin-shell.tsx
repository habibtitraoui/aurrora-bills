'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  BookOpen,
  Boxes,
  Brush,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Package,
  Settings,
  ShoppingBag,
  Star,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { adminDict } from '@/i18n/admin';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/admin', label: adminDict.nav.dashboard, icon: LayoutDashboard, exact: true },
  { href: '/admin/orders', label: adminDict.nav.orders, icon: ShoppingBag },
  { href: '/admin/books', label: adminDict.nav.books, icon: BookOpen },
  { href: '/admin/series', label: adminDict.nav.series, icon: Package },
  { href: '/admin/categories', label: adminDict.nav.categories, icon: Tag },
  { href: '/admin/inventory', label: adminDict.nav.inventory, icon: Boxes },
  { href: '/admin/customers', label: adminDict.nav.customers, icon: Users },
  { href: '/admin/analytics', label: adminDict.nav.analytics, icon: BarChart3 },
  { href: '/admin/reviews', label: adminDict.nav.reviews, icon: Star },
  { href: '/admin/news', label: adminDict.nav.news, icon: Newspaper },
  { href: '/admin/content', label: adminDict.nav.content, icon: Brush },
  { href: '/admin/settings', label: adminDict.nav.settings, icon: Settings },
  { href: '/admin/messages', label: 'رسائل التواصل', icon: FileText },
];

export function AdminShell({
  admin,
  pendingOrders,
  children,
}: {
  admin: { name: string; email: string; role: string };
  pendingOrders: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? '/admin';
  const [open, setOpen] = useState(false);

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const nav = (
    <nav className="flex flex-col gap-0.5 p-3">
      {NAV.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          prefetch={false}
          data-active={isActive(item.href, item.exact)}
          onClick={() => setOpen(false)}
          className="admin-nav-link"
        >
          <item.icon className="size-4 shrink-0" aria-hidden />
          <span className="flex-1">{item.label}</span>
          {item.href === '/admin/orders' && pendingOrders > 0 ? (
            <span className="tabular rounded-full bg-fire/85 px-1.5 text-[0.62rem] text-ivory">
              {pendingOrders}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="admin-shell flex min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e border-border-subtle bg-void/60 lg:flex">
        <div className="border-b border-border-subtle px-5 py-4">
          <p className="font-display text-lg tracking-[0.14em] text-ivory">AURORA BILLS</p>
          <p className="mt-0.5 text-[0.68rem] tracking-[0.2em] text-gold/80">{adminDict.brandSub}</p>
        </div>
        <div className="flex-1 overflow-y-auto">{nav}</div>
        <div className="border-t border-border-subtle p-4">
          <Link
            href="/ar"
            target="_blank"
            className="inline-flex items-center gap-1.5 text-[0.75rem] text-muted hover:text-gold-bright"
          >
            <ExternalLink className="size-3.5" aria-hidden />
            {adminDict.nav.viewSite}
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border-subtle bg-void/85 px-4 py-3 backdrop-blur md:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-sm p-1.5 text-ivory lg:hidden"
            aria-label={adminDict.nav.openMenu}
          >
            <Menu className="size-5" />
          </button>

          <div className="min-w-0">
            <p className="truncate text-sm text-ivory">{admin.name}</p>
            <p className="truncate text-[0.68rem] text-smoke">{admin.email}</p>
          </div>

          <div className="ms-auto flex items-center gap-2">
            <span className="hidden rounded-full border border-border-subtle px-2.5 py-0.5 text-[0.62rem] uppercase tracking-[0.16em] text-gold/80 sm:inline">
              {admin.role}
            </span>
            <form action="/api/admin/logout" method="post">
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-sm border border-border-subtle px-2.5 py-1.5 text-[0.72rem] text-muted transition-colors hover:border-crimson/50 hover:text-[#ffb3ad]"
              >
                <LogOut className="size-3.5" aria-hidden />
                {adminDict.nav.logout}
              </button>
            </form>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </div>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label={adminDict.common.close}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-void/85 backdrop-blur-sm"
          />
          <div className="absolute inset-y-0 end-0 flex w-[min(18rem,88vw)] flex-col border-s border-border-subtle bg-charcoal">
            <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
              <p className="font-display tracking-[0.14em] text-ivory">AURORA BILLS</p>
              <button type="button" onClick={() => setOpen(false)} className="text-muted">
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{nav}</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function AdminPageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-6 flex flex-wrap items-end justify-between gap-4', className)}>
      <div>
        <h1 className="font-display text-2xl text-ivory md:text-3xl">{title}</h1>
        {subtitle ? <p className="mt-1 text-[0.82rem] text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
