import { createContext, useContext, useState, useCallback, useEffect, useRef, ReactNode } from 'react';
import { useAuth } from './useAuth';

export interface CartAttribute {
  key: string;
  value: string;
}

export interface CartItem {
  variantId: string;
  productId: string;
  title: string;
  variantTitle: string;
  price: string;
  currencyCode: string;
  imageUrl: string;
  quantity: number;
  // Optional Shopify cart/line attributes (e.g. Case Type, Selected Package)
  // forwarded to the order at checkout. Opt-in: items without them produce
  // the same payload as before.
  attributes?: CartAttribute[];
}

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  totalCount: number;
  totalPrice: number;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  removeItem: (variantId: string) => void;
  updateQty: (variantId: string, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const CART_STORAGE_KEY = 'genie_cart';

function loadCartFromStorage(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i) => i && typeof i.variantId === 'string' && typeof i.productId === 'string'
    ) as CartItem[];
  } catch {
    return [];
  }
}

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>(() => loadCartFromStorage());
  const [isOpen, setIsOpen] = useState(false);
  const { user, loading } = useAuth();
  const hasUserRef = useRef<boolean | null>(null);

  // Wipe the in-memory cart the moment a real session ends (user transitions
  // non-null → null after hydrate). Never during the initial auth check
  // (loading) so a logged-in user who refreshes keeps their cart, and never
  // for guests who never had a session — their cart is meant to persist so
  // the signup/MFA flow can resume it (kind: 'cart'). The setItems([]) also
  // rewrites the persisted key via the effect below, so storage clears too.
  useEffect(() => {
    if (loading) return;
    if (user) {
      hasUserRef.current = true;
    } else if (hasUserRef.current) {
      hasUserRef.current = false;
      setItems([]);
    } else {
      hasUserRef.current = false;
    }
  }, [loading, user]);

  // Persist across SPA navigation so an in-progress checkout survives the
  // signup/login/MFA flow (and the email-confirmation new tab).
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable — non-blocking */
    }
  }, [items]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback((incoming: Omit<CartItem, 'quantity'> & { quantity?: number }) => {
    setItems(prev => {
      const existing = prev.find(i => i.variantId === incoming.variantId);
      if (existing) {
        return prev.map(i =>
          i.variantId === incoming.variantId
            ? { ...i, quantity: i.quantity + (incoming.quantity ?? 1) }
            : i
        );
      }
      return [...prev, { ...incoming, quantity: incoming.quantity ?? 1 }];
    });
    setIsOpen(true);
  }, []);

  const removeItem = useCallback((variantId: string) => {
    setItems(prev => prev.filter(i => i.variantId !== variantId));
  }, []);

  const updateQty = useCallback((variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems(prev => prev.filter(i => i.variantId !== variantId));
    } else {
      setItems(prev =>
        prev.map(i => (i.variantId === variantId ? { ...i, quantity } : i))
      );
    }
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + parseFloat(i.price) * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, isOpen, totalCount, totalPrice, openCart, closeCart, addItem, removeItem, updateQty, clearCart }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
