import Link from 'next/link';
import { fontVariables } from '@/lib/fonts';
import './globals.css';

export default function GlobalNotFound() {
  return (
    <html lang="ar" dir="rtl" className={fontVariables}>
      <body className="flex min-h-dvh items-center justify-center">
        <main className="container-page py-24 text-center">
          <p className="eyebrow">404</p>
          <h1 className="mt-4 font-display text-4xl text-ivory">الصفحة غير موجودة</h1>
          <p className="mt-3 text-muted">
            يبدو أن هذه الصفحة قد انتقلت أو لم تعد موجودة. / This page could not be found.
          </p>
          <Link
            href="/ar"
            className="mt-8 inline-flex h-11 items-center rounded-sm bg-gradient-to-b from-fire to-crimson px-6 text-sm text-ivory"
          >
            العودة إلى الرئيسية
          </Link>
        </main>
      </body>
    </html>
  );
}
