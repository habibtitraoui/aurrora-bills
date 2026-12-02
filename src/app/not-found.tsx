import Link from 'next/link';
import { fontVariables } from '@/lib/fonts';
import './globals.css';

/**
 * Site-wide 404.
 *
 * It sits above the `[locale]` segment, so it cannot read route params and is
 * used for every unknown URL (`/fr/nope`, `/books/x`, `/nonsense`). It is
 * therefore trilingual and links to all three home pages — previously it
 * answered in Arabic only and offered nothing but `/ar` to a French visitor.
 */
export default function GlobalNotFound() {
  return (
    <html lang="ar" dir="rtl" className={fontVariables}>
      <body className="flex min-h-dvh items-center justify-center">
        <main className="container-page py-24 text-center">
          <p className="eyebrow">404</p>
          <h1 className="mt-4 font-display text-4xl text-ivory">الصفحة غير موجودة</h1>
          <p className="mt-3 text-sm text-muted">يبدو أن هذه الصفحة قد انتقلت أو لم تعد موجودة.</p>
          <p dir="ltr" className="mt-1 text-sm text-muted">
            This page could not be found. · Cette page est introuvable.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/ar"
              className="inline-flex h-11 items-center rounded-sm bg-gradient-to-b from-fire to-crimson px-6 text-sm text-ivory"
            >
              العودة إلى الرئيسية
            </Link>
            <Link
              href="/fr"
              className="inline-flex h-11 items-center rounded-sm border border-border-strong px-6 text-sm text-ivory"
            >
              Retour à l’accueil
            </Link>
            <Link
              href="/en"
              className="inline-flex h-11 items-center rounded-sm border border-border-strong px-6 text-sm text-ivory"
            >
              Back to home
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
