import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { requireAdminPage } from '@/lib/auth';
import { getPendingOrdersCount } from '@/lib/services/orders';
import { AdminShell } from '@/components/admin/admin-shell';
import { fontVariables } from '@/lib/fonts';
import '../admin.css';

export const metadata: Metadata = {
  title: { default: 'لوحة التحكم', template: '%s · Aurora Bills' },
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdminPage();
  const pendingOrders = await getPendingOrdersCount().catch(() => 0);

  return (
    <html lang="ar" dir="rtl" className={fontVariables}>
      <body>
        <AdminShell
          admin={{ name: admin.name, email: admin.email, role: admin.role }}
          pendingOrders={pendingOrders}
        >
          {children}
        </AdminShell>
      </body>
    </html>
  );
}
