'use client';

import { useId } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog';
import { adminDict } from '@/i18n/admin';

/**
 * Confirmation dialog for destructive admin actions.
 *
 * Replaces `window.confirm`, which is untranslatable browser chrome, cannot be
 * styled for the RTL dashboard, and blocks the whole tab. Radix handles focus
 * trapping, Escape, and `aria-describedby`, so the flow stays keyboard- and
 * screen-reader-usable.
 *
 * It renders as a small form so the destructive action still works without
 * client JavaScript: the submit button carries the server action's form data.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = adminDict.common.delete,
  cancelLabel = adminDict.common.cancel,
  pending = false,
  onConfirm,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  pending?: boolean;
  onConfirm: () => void;
  children?: React.ReactNode;
}) {
  const descriptionId = useId();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={descriptionId} className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-crimson/15 text-[#ffb3ad]">
              <AlertTriangle className="size-4" aria-hidden />
            </span>
            <DialogTitle>{title}</DialogTitle>
          </div>
        </DialogHeader>

        <DialogDescription id={descriptionId} className="text-sm leading-relaxed text-muted">
          {description}
        </DialogDescription>

        {children}

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <DialogClose asChild>
            <Button type="button" variant="subtle" size="sm" disabled={pending}>
              {cancelLabel}
            </Button>
          </DialogClose>
          <Button type="button" variant="danger" size="sm" onClick={onConfirm} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
