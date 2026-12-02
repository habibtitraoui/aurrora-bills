import { NextResponse } from 'next/server';
import { getAdmin } from '@/lib/auth';
import { logAudit } from '@/lib/audit';
import { saveUpload } from '@/lib/upload';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Admin-only image upload. Files are re-encoded with sharp before being stored. */
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: 'UNAUTHORIZED' }, { status: 401 });

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, error: 'INVALID_INPUT' }, { status: 400 });
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: 'INVALID_INPUT' }, { status: 400 });
  }

  const result = await saveUpload(file);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: result.error === 'TOO_LARGE' ? 413 : result.error === 'TYPE' ? 415 : 500 },
    );
  }

  await logAudit({
    adminId: admin.id,
    action: 'media.upload',
    entity: 'media',
    metadata: { url: result.url, size: file.size, type: file.type },
  });

  return NextResponse.json({ ok: true, url: result.url });
}
