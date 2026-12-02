import Link from 'next/link';
import { adminDict } from '@/i18n/admin';
import { Button } from '@/components/ui/button';

/**
 * 404 for the admin area.
 *
 * The public site streams its pages (pages declare their own revalidate, no
 * segment-level loading boundary), so `notFound()` there still produces a real
 * 404 status. The dashboard is fully dynamic with a client shell, which makes a
 * streamed 200 unavoidable — so an unknown record gets explicit, translated
 * copy and a way back instead of a blank dashboard panel.
 */
export default function AdminNotFound() {
  return (
    <div className="mx-auto max-w-md py-20 text-center" role="alert">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 font-display text-2xl text-ivory">{adminDict.common.notFoundTitle}</h1>
      <p className="mt-2 text-sm text-muted">{adminDict.common.notFoundBody}</p>
      <div className="mt-6 flex justify-center gap-2">
        <Button asChild size="sm">
          <Link href="/admin">{adminDict.common.errorHome}</Link>
        </Button>
        <Button asChild size="sm" variant="outline">
          <Link href="/admin/orders">{adminDict.nav.orders}</Link>
        </Button>
      </div>
    </div>
  );
}
