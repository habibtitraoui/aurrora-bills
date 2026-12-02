'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type CartItem = {
  /** Book format id — the smallest purchasable unit of the catalog. */
  formatId: string;
  bookId: string;
  slug: string;
  title: string;
  formatLabel: string;
  coverUrl: string | null;
  unitPrice: number;
  quantity: number;
  /** null for digital editions (unlimited). */
  maxQuantity: number | null;
};

const STORAGE_KEY = 'ab_cart_v1';
const DISCOUNT_KEY = 'ab_cart_discount_v1';
const MAX_LINES = 30;

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  isReady: boolean;
  add: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  remove: (formatId: string) => void;
  setQuantity: (formatId: string, quantity: number) => void;
  clear: () => void;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  /** Set right after adding an item, so the UI can confirm the action. */
  lastAdded: string | null;
  /** Discount code applied on the cart page, carried through to checkout. */
  discountCode: string;
  setDiscountCode: (code: string) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function clampQuantity(quantity: number, max: number | null) {
  const upper = max ?? 50;
  return Math.max(1, Math.min(Math.round(quantity) || 1, Math.max(1, upper)));
}

function readStorage(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((row) => row && typeof row.formatId === 'string' && typeof row.unitPrice === 'number')
      .slice(0, MAX_LINES);
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<string | null>(null);
  const [discountCode, setDiscountCodeState] = useState('');

  useEffect(() => {
    setItems(readStorage());
    setIsReady(true);
    try {
      setDiscountCodeState(window.localStorage.getItem(DISCOUNT_KEY) ?? '');
    } catch {
      /* ignore */
    }
  }, []);

  const setDiscountCode = useCallback((code: string) => {
    setDiscountCodeState(code);
    try {
      if (code) window.localStorage.setItem(DISCOUNT_KEY, code);
      else window.localStorage.removeItem(DISCOUNT_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!isReady) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage full or disabled — the cart stays in memory */
    }
  }, [items, isReady]);

  // Keep multiple tabs in sync.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setItems(readStorage());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const add = useCallback((item: Omit<CartItem, 'quantity'>, quantity = 1) => {
    setItems((current) => {
      const existing = current.find((row) => row.formatId === item.formatId);
      if (existing) {
        return current.map((row) =>
          row.formatId === item.formatId
            ? { ...row, ...item, quantity: clampQuantity(row.quantity + quantity, item.maxQuantity) }
            : row,
        );
      }
      if (current.length >= MAX_LINES) return current;
      return [...current, { ...item, quantity: clampQuantity(quantity, item.maxQuantity) }];
    });
    setLastAdded(item.formatId);
    setIsOpen(true);
  }, []);

  const remove = useCallback((formatId: string) => {
    setItems((current) => current.filter((row) => row.formatId !== formatId));
  }, []);

  const setQuantity = useCallback((formatId: string, quantity: number) => {
    setItems((current) =>
      current.map((row) =>
        row.formatId === formatId
          ? { ...row, quantity: clampQuantity(quantity, row.maxQuantity) }
          : row,
      ),
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);
  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((total, row) => total + row.quantity, 0);
    const subtotal = items.reduce((total, row) => total + row.unitPrice * row.quantity, 0);
    return {
      items,
      count,
      subtotal: Math.round(subtotal * 100) / 100,
      isReady,
      add,
      remove,
      setQuantity,
      clear,
      isOpen,
      openCart,
      closeCart,
      lastAdded,
      discountCode,
      setDiscountCode,
    };
  }, [
    items,
    isReady,
    add,
    remove,
    setQuantity,
    clear,
    isOpen,
    openCart,
    closeCart,
    lastAdded,
    discountCode,
    setDiscountCode,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside <CartProvider>');
  return context;
}

/** Payload accepted by `POST /api/cart/quote`. */
export function toQuoteItems(items: CartItem[]) {
  return items.map((item) => ({ formatId: item.formatId, quantity: item.quantity }));
}
