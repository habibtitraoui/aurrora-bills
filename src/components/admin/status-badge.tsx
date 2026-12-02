import { Badge } from '@/components/ui/badge';
import { adminDict } from '@/i18n/admin';

const orderStatus: Record<string, { label: string; variant: 'gold' | 'crimson' | 'success' | 'info' | 'warning' | 'muted' }> = {
  PENDING: { label: adminDict.orders.statusPending, variant: 'warning' },
  CONFIRMED: { label: adminDict.orders.statusConfirmed, variant: 'info' },
  PREPARING: { label: adminDict.orders.statusPreparing, variant: 'info' },
  SHIPPED: { label: adminDict.orders.statusShipped, variant: 'gold' },
  DELIVERED: { label: adminDict.orders.statusDelivered, variant: 'success' },
  CANCELLED: { label: adminDict.orders.statusCancelled, variant: 'crimson' },
  RETURNED: { label: adminDict.orders.statusReturned, variant: 'muted' },
};

const paymentStatus: Record<
  string,
  { label: string; variant: 'gold' | 'crimson' | 'success' | 'warning' | 'info' | 'muted' }
> = {
  PENDING: { label: adminDict.orders.pending, variant: 'warning' },
  AWAITING_TRANSFER: { label: adminDict.orders.awaitingTransfer, variant: 'info' },
  PARTIALLY_PAID: { label: adminDict.orders.partiallyPaid, variant: 'gold' },
  PAID: { label: adminDict.orders.paid, variant: 'success' },
  FAILED: { label: adminDict.orders.failed, variant: 'crimson' },
  REFUNDED: { label: adminDict.orders.refunded, variant: 'muted' },
};

export function OrderStatusBadge({ status }: { status: string }) {
  const entry = orderStatus[status] ?? { label: status, variant: 'muted' as const };
  return <Badge variant={entry.variant}>{entry.label}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: string }) {
  const entry = paymentStatus[status] ?? { label: status, variant: 'muted' as const };
  return <Badge variant={entry.variant}>{entry.label}</Badge>;
}

export function ReviewStatusBadge({ status }: { status: string }) {
  if (status === 'APPROVED') return <Badge variant="success">{adminDict.reviews.approved}</Badge>;
  if (status === 'PENDING') return <Badge variant="warning">{adminDict.reviews.pending}</Badge>;
  if (status === 'REJECTED') return <Badge variant="crimson">{adminDict.reviews.rejected}</Badge>;
  return <Badge variant="muted">{adminDict.reviews.hidden}</Badge>;
}

export function PublicationBadge({ status }: { status: string }) {
  if (status === 'PUBLISHED') return <Badge variant="success">{adminDict.books.published}</Badge>;
  if (status === 'SCHEDULED') return <Badge variant="info">{adminDict.books.scheduled}</Badge>;
  if (status === 'ARCHIVED') return <Badge variant="muted">{adminDict.books.archived}</Badge>;
  return <Badge variant="warning">{adminDict.books.draft}</Badge>;
}

export function StockBadge({ state }: { state: 'ok' | 'low' | 'out' | 'digital' }) {
  if (state === 'out') return <Badge variant="crimson">{adminDict.inventory.out}</Badge>;
  if (state === 'low') return <Badge variant="warning">{adminDict.inventory.low}</Badge>;
  if (state === 'digital') return <Badge variant="info">{adminDict.inventory.digital}</Badge>;
  return <Badge variant="success">{adminDict.inventory.ok}</Badge>;
}
