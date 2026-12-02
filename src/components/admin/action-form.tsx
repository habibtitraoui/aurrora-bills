'use client';

import { useState, useTransition } from 'react';
import { Loader2 } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type ActionResult = { ok: boolean; message: string };

/**
 * Progressive-enhancement form: it submits to a Server Action, shows the
 * result inline, and stays usable without client JavaScript.
 */
export function ActionForm({
  action,
  children,
  submitLabel,
  variant = 'primary',
  size = 'sm',
  className,
  confirm,
}: {
  action: (formData: FormData) => Promise<ActionResult>;
  children?: React.ReactNode;
  submitLabel: string;
  variant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
  className?: string;
  confirm?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);

  return (
    <form
      action={(formData) => {
        if (confirm && !window.confirm(confirm)) return;
        startTransition(async () => {
          const value = await action(formData);
          setResult(value);
        });
      }}
      className={cn('space-y-3', className)}
    >
      {children}
      <Button type="submit" size={size} variant={variant} disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
        {submitLabel}
      </Button>
      {result ? (
        <p
          role="status"
          className={cn(
            'rounded-xs px-2.5 py-1.5 text-[0.72rem]',
            result.ok ? 'bg-emerald-950/40 text-emerald-200' : 'bg-crimson/15 text-[#ffb3ad]',
          )}
        >
          {result.message}
        </p>
      ) : null}
    </form>
  );
}
