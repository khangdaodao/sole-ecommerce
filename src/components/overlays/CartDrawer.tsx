import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { Button } from '../ui/Button.tsx';

export function CartDrawer() {
  const { cart, cartCount, cartSubtotal, isCartOpen, setIsCartOpen, updateQuantity, removeFromCart } = useStore();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isCartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCartOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCartOpen, setIsCartOpen]);

  const freeShippingRemaining = Math.max(0, 150 - cartSubtotal);

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#191919]/30 backdrop-blur-[2px]"
            onClick={() => setIsCartOpen(false)}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full w-full max-w-[440px] flex-col bg-white shadow-[0_16px_48px_rgba(25,25,25,0.16)]"
          >
            <div className="flex items-center justify-between border-b border-[#EAEAE7] px-6 py-5">
              <h2 className="font-display text-[20px] font-medium text-[#191919]">
                Shopping Bag <span className="tabular-nums text-[#858585]">({cartCount})</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close shopping bag"
                className="rounded-full p-1.5 text-[#858585] hover:bg-[#F3F3F0] hover:text-[#191919]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.length > 0 && (
              <div className="border-b border-[#EAEAE7] bg-[#EEF1EB] px-6 py-3 text-[12px] font-medium text-[#66745B]">
                {freeShippingRemaining === 0
                  ? '✓ Complimentary standard shipping unlocked'
                  : `Add $${freeShippingRemaining.toFixed(0)} more for complimentary standard shipping`}
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                  <div className="rounded-full bg-[#F3F3F0] p-4 text-[#858585]">
                    <ShoppingBag className="h-7 w-7 stroke-[1.5]" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-[18px] font-medium text-[#191919]">Your bag is empty</p>
                    <p className="text-[13px] text-[#858585]">Explore our running and studio footwear silhouettes.</p>
                  </div>
                  <Button
                    onClick={() => {
                      setIsCartOpen(false);
                      navigate('/shop');
                    }}
                  >
                    Explore Footwear
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-3.5">
                  {cart.map((item) => {
                    const isConfirming = confirmId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`rounded-[8px] border p-3.5 transition-colors ${
                          isConfirming ? 'border-[#B84A39] bg-[#F9ECEA]' : 'border-[#EAEAE7] bg-[#FAFAF8]'
                        }`}
                      >
                        <div className="flex gap-3.5">
                          <Link
                            to={`/product/${item.slug}`}
                            onClick={() => setIsCartOpen(false)}
                            className="h-20 w-20 shrink-0 overflow-hidden rounded-[6px] bg-[#F3F3F0]"
                          >
                            <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                          </Link>
                          <div className="flex flex-1 flex-col justify-between">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <Link
                                  to={`/product/${item.slug}`}
                                  onClick={() => setIsCartOpen(false)}
                                  className="text-[14px] font-semibold text-[#191919] hover:underline"
                                >
                                  {item.name}
                                </Link>
                                <p className="text-[12px] text-[#858585]">
                                  {item.colorName} · {item.size}
                                </p>
                              </div>
                              <p className="tabular-nums text-[14px] font-semibold text-[#191919]">
                                ${(item.price * item.quantity).toFixed(2)}
                              </p>
                            </div>

                            <div className="mt-2 flex items-center justify-between">
                              <div className="inline-flex items-center rounded-[4px] border border-[#EAEAE7] bg-white">
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.id, -1)}
                                  aria-label={`Decrease quantity of ${item.name}`}
                                  className="p-1.5 text-[#191919] hover:bg-[#F3F3F0]"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="tabular-nums px-3 text-[13px] font-medium">{item.quantity}</span>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.id, 1)}
                                  aria-label={`Increase quantity of ${item.name}`}
                                  className="p-1.5 text-[#191919] hover:bg-[#F3F3F0]"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>

                              {isConfirming ? (
                                <div className="flex items-center gap-2 text-[12px]">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      removeFromCart(item.id);
                                      setConfirmId(null);
                                    }}
                                    className="font-medium text-[#B84A39] underline"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmId(null)}
                                    className="text-[#858585] hover:text-[#191919]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmId(item.id)}
                                  aria-label={`Remove ${item.name}`}
                                  className="inline-flex items-center gap-1 text-[12px] text-[#858585] hover:text-[#B84A39]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" /> Remove
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="space-y-3 border-t border-[#EAEAE7] bg-white px-6 py-5">
                <div className="flex items-center justify-between">
                  <span className="text-[14px] text-[#858585]">Subtotal</span>
                  <span className="tabular-nums font-display text-[18px] font-semibold text-[#191919]">
                    ${cartSubtotal.toFixed(2)}
                  </span>
                </div>
                <Button
                  fullWidth
                  onClick={() => {
                    setIsCartOpen(false);
                    navigate('/checkout');
                  }}
                >
                  Proceed to Checkout
                </Button>
                <Button
                  variant="outline"
                  fullWidth
                  onClick={() => {
                    setIsCartOpen(false);
                    navigate('/cart');
                  }}
                >
                  View Full Shopping Bag
                </Button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
