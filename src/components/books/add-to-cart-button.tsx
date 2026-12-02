'use client';

import { ShoppingBag } from 'lucide-react';
import { useCart, type CartItem } from '@/components/cart/cart-provider';
import { Button, type ButtonProps } from '@/components/ui/button';
import type { Locale } from '@/i18n/config';

type AddToCartPayload = Omit<CartItem, 'quantity'>;

export function AddToCartButton({
  payload,
  locale,
  dict,
  quantity = 1,
  label,
  className,
  size = 'md',
  variant = 'primary',
  disabled,
}: {
  payload: AddToCartPayload | null;
  locale: Locale;
  dict: { books: { addToCart: string }; common: { detailsPending: string } };
  quantity?: number;
  label?: string;
  className?: string;
  size?: ButtonProps['size'];
  variant?: ButtonProps['variant'];
  disabled?: boolean;
}) {
  const { add } = useCart();

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      className={className}
      disabled={disabled || !payload}
      onClick={() => {
        if (!payload) return;
        add(payload, quantity);
      }}
      data-locale={locale}
    >
      <ShoppingBag aria-hidden />
      {label ?? (payload ? dict.books.addToCart : dict.common.detailsPending)}
    </Button>
  );
}
