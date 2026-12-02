import { NextResponse } from 'next/server';
import { destroySession, getAdmin } from '@/lib/auth';
import { logAudit } from '@/lib/audit';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const admin = await getAdmin();
  if (admin) {
    await logAudit({ adminId: admin.id, action: 'admin.logout', entity: 'admin_user', entityId: admin.id });
  }
  await destroySession();
  return NextResponse.redirect(new URL('/admin/login', request.url), { status: 303 });
}
