import * as React from 'react';
import { cn } from '@/lib/utils';

export const fieldBase =
  'w-full rounded-sm border border-border-subtle bg-void/60 px-3.5 text-sm text-ivory placeholder:text-smoke transition-colors duration-200 focus:border-gold/70 focus:outline-none focus:ring-2 focus:ring-gold/25 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-crimson aria-invalid:ring-crimson/20';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = 'text', ...props }, ref) => (
    <input ref={ref} type={type} className={cn(fieldBase, 'h-11', className)} {...props} />
  ),
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, rows = 5, ...props }, ref) => (
  <textarea ref={ref} rows={rows} className={cn(fieldBase, 'py-3 leading-7', className)} {...props} />
));
Textarea.displayName = 'Textarea';

/** Native select, styled to match the rest of the form controls. */
export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <div className="relative">
    <select
      ref={ref}
      className={cn(
        fieldBase,
        'h-11 appearance-none bg-[url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%278%27 viewBox=%270 0 12 8%27 fill=%27none%27%3E%3Cpath d=%27M1 1.5 6 6.5l5-5%27 stroke=%27%23C6A16A%27 stroke-width=%271.4%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E")] bg-[length:12px_8px] bg-[position:right_0.95rem_center] bg-no-repeat pe-9',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  </div>
));
Select.displayName = 'Select';

export function Label({
  className,
  required,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label className={cn('mb-1.5 block text-[0.8rem] font-medium text-ivory/85', className)} {...props}>
      {children}
      {required ? <span className="ms-1 text-fire">*</span> : null}
    </label>
  );
}

export function FieldError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="mt-1.5 text-xs text-[#ff9d95]">{children}</p>;
}

export function FieldHint({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="mt-1.5 text-xs text-smoke">{children}</p>;
}
