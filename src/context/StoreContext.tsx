import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  api,
  ApiError,
  clearStoredSession,
  getStoredSession,
  setStoredSession,
} from '../lib/api.ts';
import type { CartItem, OrderRecord, Product, ToastItem, UserProfile } from '../types/store.ts';

interface StoreContextValue {
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  promoCode: string;
  discountAmount: number;
  applyPromoCode: (code: string) => boolean;
  clearPromoCode: () => void;
  addToCart: (product: Product, colorName: string, size: string, quantity?: number) => void;
  updateQuantity: (itemId: string, delta: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;

  wishlistIds: string[];
  toggleWishlist: (productId: string, productName?: string) => void;
  isWishlisted: (productId: string) => boolean;

  recentlyViewedIds: string[];
  markViewed: (productId: string) => void;

  user: UserProfile | null;
  authLoading: boolean;
  setUser: (user: UserProfile | null) => void;
  hydrateSession: (token: string, refreshToken: string | undefined, user: UserProfile, wishlistIds: string[]) => Promise<void>;
  logout: () => void;

  orders: OrderRecord[];
  recordOrder: (order: OrderRecord) => void;
  refreshOrders: () => Promise<void>;

  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  isSizeGuideOpen: boolean;
  setIsSizeGuideOpen: (open: boolean) => void;

  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = 'sole_cart_v2';
const WISHLIST_KEY = 'sole_wishlist_v2';
const VIEWED_KEY = 'sole_viewed_v2';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(() => readStorage(CART_KEY, []));
  const [promoCode, setPromoCode] = useState<string>('');
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => readStorage(WISHLIST_KEY, []));
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => readStorage(VIEWED_KEY, []));
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() => Boolean(getStoredSession()));
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(VIEWED_KEY, JSON.stringify(recentlyViewedIds));
    } catch {
      // ignore
    }
  }, [recentlyViewedIds]);

  const refreshOrders = useCallback(async () => {
    if (!getStoredSession()) {
      setOrders([]);
      return;
    }
    try {
      const res = await api.getOrders();
      setOrders(res.orders);
    } catch {
      // leave existing orders unchanged on transient failure
    }
  }, []);

  // Hydrate authenticated session on initial mount
  useEffect(() => {
    const stored = getStoredSession();
    if (!stored) {
      setAuthLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const [{ profile, wishlistIds: remoteWishlist }, { orders: remoteOrders }] = await Promise.all([
          api.getProfile(),
          api.getOrders(),
        ]);
        if (!cancelled) {
          setUser(profile);
          setWishlistIds(remoteWishlist);
          setOrders(remoteOrders);
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401 && stored.refreshToken) {
          try {
            const refreshed = await api.refreshSession(stored.refreshToken);
            if (!cancelled) {
              setStoredSession(refreshed.token, refreshed.refreshToken);
              setUser(refreshed.user);
              setWishlistIds(refreshed.wishlistIds);
              const { orders: remoteOrders } = await api.getOrders();
              if (!cancelled) setOrders(remoteOrders);
            }
          } catch {
            clearStoredSession();
            if (!cancelled) {
              setUser(null);
              setOrders([]);
            }
          }
        } else if (err instanceof ApiError && err.status === 401) {
          clearStoredSession();
          if (!cancelled) {
            setUser(null);
            setOrders([]);
          }
        }
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, tone, message }]);
      window.setTimeout(() => dismissToast(id), 3400);
    },
    [dismissToast]
  );

  const hydrateSession = useCallback(
    async (token: string, refreshToken: string | undefined, nextUser: UserProfile, nextWishlist: string[]) => {
      setStoredSession(token, refreshToken);
      setUser(nextUser);
      setWishlistIds(nextWishlist);
      try {
        const { orders: remoteOrders } = await api.getOrders();
        setOrders(remoteOrders);
      } catch {
        setOrders([]);
      }
    },
    []
  );

  const addToCart = useCallback(
    (product: Product, colorName: string, size: string, quantity = 1) => {
      const colorway = product.colorways.find((c) => c.name === colorName) ?? product.colorways[0];
      const itemId = `${product.id}-${colorway.name}-${size}`;
      setCart((prev) => {
        const existing = prev.find((i) => i.id === itemId);
        if (existing) {
          return prev.map((i) => (i.id === itemId ? { ...i, quantity: i.quantity + quantity } : i));
        }
        return [
          ...prev,
          {
            id: itemId,
            productId: product.id,
            slug: product.slug,
            name: product.name,
            category: product.category,
            colorName: colorway.name,
            colorHex: colorway.hex,
            size,
            price: product.price,
            quantity,
            image: colorway.images[0],
          },
        ];
      });
      pushToast(`Added ${product.name} (${size}) to your bag.`, 'success');
      setIsCartOpen(true);
    },
    [pushToast]
  );

  const updateQuantity = useCallback((itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === itemId ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback(
    (itemId: string) => {
      setCart((prev) => prev.filter((item) => item.id !== itemId));
      pushToast('Item removed from your shopping bag.', 'info');
    },
    [pushToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setPromoCode('');
  }, []);

  const applyPromoCode = useCallback(
    (code: string) => {
      const clean = code.trim().toUpperCase();
      if (clean === 'WELCOME20') {
        setPromoCode(clean);
        pushToast('Promo code WELCOME20 ($20 off) applied.', 'success');
        return true;
      }
      pushToast('Invalid promo code. Try WELCOME20.', 'error');
      return false;
    },
    [pushToast]
  );

  const clearPromoCode = useCallback(() => setPromoCode(''), []);

  const toggleWishlist = useCallback(
    (productId: string, productName?: string) => {
      const label = productName ?? 'Item';
      if (user && UUID_REGEX.test(productId)) {
        // Optimistic update + sync with Supabase
        setWishlistIds((prev) =>
          prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
        );
        api
          .toggleWishlist(productId)
          .then((res) => {
            setWishlistIds(res.wishlistIds);
            pushToast(
              res.added ? `Saved ${label} to your wishlist.` : `Removed ${label} from wishlist.`,
              'info'
            );
          })
          .catch((err) => {
            pushToast(err instanceof Error ? err.message : 'Unable to update wishlist.', 'error');
            api.getProfile().then((p) => setWishlistIds(p.wishlistIds)).catch(() => {});
          });
        return;
      }

      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        pushToast(
          exists ? `Removed ${label} from wishlist.` : `Saved ${label} to your wishlist.`,
          'info'
        );
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [user, pushToast]
  );

  const isWishlisted = useCallback((productId: string) => wishlistIds.includes(productId), [wishlistIds]);

  const markViewed = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 4));
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setUser(null);
    setOrders([]);
    setWishlistIds([]);
    pushToast('You have signed out.', 'info');
  }, [pushToast]);

  const recordOrder = useCallback((order: OrderRecord) => {
    setOrders((prev) => [order, ...prev.filter((o) => o.orderNumber !== order.orderNumber)]);
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);
  const discountAmount = promoCode === 'WELCOME20' && cartSubtotal > 0 ? 20 : 0;

  const value = useMemo<StoreContextValue>(
    () => ({
      cart,
      cartCount,
      cartSubtotal,
      promoCode,
      discountAmount,
      applyPromoCode,
      clearPromoCode,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      wishlistIds,
      toggleWishlist,
      isWishlisted,
      recentlyViewedIds,
      markViewed,
      user,
      authLoading,
      setUser,
      hydrateSession,
      logout,
      orders,
      recordOrder,
      refreshOrders,
      isCartOpen,
      setIsCartOpen,
      isSearchOpen,
      setIsSearchOpen,
      quickViewProduct,
      setQuickViewProduct,
      isSizeGuideOpen,
      setIsSizeGuideOpen,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      cart,
      cartCount,
      cartSubtotal,
      promoCode,
      discountAmount,
      applyPromoCode,
      clearPromoCode,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      wishlistIds,
      toggleWishlist,
      isWishlisted,
      recentlyViewedIds,
      markViewed,
      user,
      authLoading,
      hydrateSession,
      logout,
      orders,
      recordOrder,
      refreshOrders,
      isCartOpen,
      isSearchOpen,
      quickViewProduct,
      isSizeGuideOpen,
      toasts,
      pushToast,
      dismissToast,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
