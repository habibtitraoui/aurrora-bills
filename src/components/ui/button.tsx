import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm text-sm font-medium transition-all duration-300 ease-out disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary:
          'bg-gradient-to-b from-fire to-crimson text-ivory shadow-[0_10px_30px_-12px_rgba(197,42,36,0.8)] hover:from-[#d3392f] hover:to-[#9c1a28] hover:shadow-[0_14px_34px_-12px_rgba(197,42,36,0.95)]',
        gold: 'bg-gradient-to-b from-gold-bright to-gold text-[#20160c] shadow-[0_10px_30px_-14px_rgba(198,161,106,0.9)] hover:from-[#f0d6ab] hover:to-[#cfa976]',
        outline:
          'border border-border-strong bg-transparent text-ivory hover:border-gold hover:bg-gold/10 hover:text-gold-bright',
        subtle: 'bg-ivory/[0.06] text-ivory hover:bg-ivory/[0.12]',
        ghost: 'text-ash hover:bg-ivory/[0.06] hover:text-ivory',
        link: 'text-gold underline-offset-4 hover:text-gold-bright hover:underline',
        danger: 'border border-crimson/60 bg-crimson/15 text-[#ffb3ad] hover:bg-crimson/30',
        success: 'border border-emerald-700/50 bg-emerald-900/25 text-emerald-200 hover:bg-emerald-900/40',
      },
      size: {
        sm: 'h-9 px-3.5 text-[0.8rem]',
        md: 'h-11 px-5',
        lg: 'h-12 px-7 text-[0.95rem] tracking-wide',
        icon: 'size-10',
        iconSm: 'size-8',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : (type ?? 'button')}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { buttonVariants };
