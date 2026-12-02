import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAdmin } from '@/lib/auth';
import { adminDict } from '@/i18n/admin';
import { fontVariables } from '@/lib/fonts';
import { LoginForm } from './login-form';
import '../admin.css';

export const metadata: Metadata = {
  title: adminDict.auth.title,
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const admin = await getAdmin();
  if (admin) redirect('/admin');

  return (
    <html lang="ar" dir="rtl" className={fontVariables}>
      <body className="admin-shell">
        <main className="flex min-h-dvh items-center justify-center px-5 py-12">
          <div className="w-full max-w-sm">
            <div className="text-center">
              <p className="font-display text-2xl tracking-[0.2em] text-ivory">AURORA BILLS</p>
              <p className="mt-1 text-[0.7rem] tracking-[0.24em] text-gold/80">أورورا بيليس</p>
            </div>

            <div className="admin-panel mt-8 p-6">
              <h1 className="font-display text-xl text-ivory">{adminDict.auth.title}</h1>
              <p className="mt-1 text-[0.8rem] text-muted">{adminDict.auth.subtitle}</p>
              <div className="mt-6">
                <LoginForm />
              </div>
            </div>

            <p className="mt-6 text-center text-[0.72rem] text-smoke">
              <a href="/ar" className="hover:text-gold-bright">
                {adminDict.auth.backToSite}
              </a>
            </p>
          </div>
        </main>
      </body>
    </html>
  );
}
