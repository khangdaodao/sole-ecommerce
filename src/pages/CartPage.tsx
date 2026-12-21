import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Modal } from '../components/ui/Modal.tsx';
import { SeoHead } from '../components/ui/SeoHead.tsx';

export function CartPage() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    promoCode,
    discountAmount,
    applyPromoCode,
    clearPromoCode,
    updateQuantity,
    removeFromCart,
  } = useStore();
  const [promoInput, setPromoInput] = useState(promoCode);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);
  const navigate = useNavigate();

  const shippingFee = cartSubtotal === 0 || cartSubtotal >= 150 ? 0 : 12;
  const total = Math.max(0, cartSubtotal - discountAmount + shippingFee);
  const pendingItem = cart.find((i) => i.id === pendingRemoveId);

  return (
    <div className="mx-auto max-w-[1320px] px-5 py-10 md:px-10 md:py-14">
      <SeoHead title="Shopping Bag" description="Review your SOLE sneaker selections and proceed to checkout." />

      <nav aria-label="Breadcrumb" className="mb-4 text-[12px] text-[#858585]">
        <Link to="/" className="hover:text-[#191919]">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="text-[#191919]">Shopping Bag</span>
      </nav>

      <h1 className="mb-8 font-display text-[30px] font-semibold tracking-[-0.02em] text-[#191919] md:text-[40px]">
        Your Shopping Bag <span className="tabular-nums text-[#858585]">({cartCount})</span>
      </h1>

      {cart.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-[8px] border border-[#EAEAE7] bg-white px-6 py-20 text-center">
          <div className="rounded-full bg-[#F3F3F0] p-4 text-[#858585]">
            <ShoppingBag className="h-8 w-8 stroke-[1.5]" />
          </div>
          <h2 className="font-display text-[24px] font-medium text-[#191919]">Your shopping bag is currently empty.</h2>
          <p className="max-w-md text-[14px] text-[#858585]">
            Explore our running, lifestyle, and court footwear designed for everyday movement.
          </p>
          <Button onClick={() => navigate('/shop')}>Explore Footwear</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {cart.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-4 rounded-[8px] border border-[#EAEAE7] bg-white p-5 sm:flex-row sm:items-center"
              >
                <Link
                  to={`/product/${item.slug}`}
                  className="h-24 w-24 shrink-0 overflow-hidden rounded-[6px] bg-[#F3F3F0]"
                >
                  <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                </Link>

                <div className="flex-1 space-y-1">
                  <Link to={`/product/${item.slug}`} className="text-[16px] font-semibold text-[#191919] hover:underline">
                    {item.name}
                  </Link>
                  <p className="text-[13px] text-[#858585]">
                    Color: {item.colorName} · Size: {item.size}
                  </p>
                  <p className="tabular-nums text-[12px] text-[#858585]">${item.price}.00 each</p>
                </div>

                <div className="flex items-center justify-between gap-6 sm:justify-end">
                  <div className="inline-flex items-center rounded-[4px] border border-[#EAEAE7] bg-[#FAFAF8]">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, -1)}
                      aria-label={`Decrease quantity for ${item.name}`}
                      className="p-2 text-[#191919] hover:bg-[#F3F3F0]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="tabular-nums w-8 text-center text-[13px] font-medium">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, 1)}
                      aria-label={`Increase quantity for ${item.name}`}
                      className="p-2 text-[#191919] hover:bg-[#F3F3F0]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="tabular-nums text-[16px] font-semibold text-[#191919]">
                      ${(item.price * item.quantity).toFixed(2)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setPendingRemoveId(item.id)}
                      className="mt-1 inline-flex items-center gap-1 text-[12px] text-[#858585] hover:text-[#B84A39]"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}

            <Button variant="ghost" onClick={() => navigate('/shop')}>
              ← Continue Shopping
            </Button>
          </div>

          <aside className="lg:col-span-4">
            <div className="sticky top-[96px] space-y-5 rounded-[8px] border border-[#EAEAE7] bg-white p-6">
              <h2 className="font-display text-[22px] font-medium text-[#191919]">Order Summary</h2>

              <div className="space-y-3 text-[14px]">
                <div className="flex justify-between">
                  <span className="text-[#858585]">Subtotal</span>
                  <span className="tabular-nums font-medium text-[#191919]">${cartSubtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#858585]">Shipping Fee</span>
                  <span className={`tabular-nums font-medium ${shippingFee === 0 ? 'text-[#4A6B4E]' : 'text-[#191919]'}`}>
                    {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#858585]">Discount ({promoCode})</span>
                    <span className="tabular-nums font-medium text-[#66745B]">-${discountAmount.toFixed(2)}</span>
                  </div>
                )}
              </div>

              {/* Promo Code */}
              <div className="space-y-2 border-t border-[#EAEAE7] pt-4">
                <label htmlFor="promo-code" className="text-[12px] font-medium text-[#191919]">
                  Promo Code (try <span className="text-[#66745B]">WELCOME20</span>)
                </label>
                <div className="flex gap-2">
                  <input
                    id="promo-code"
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter code"
                    className="flex-1 rounded-[4px] border border-[#EAEAE7] px-3 py-2 text-[13px] focus:border-[#66745B] focus:outline-none"
                  />
                  {promoCode ? (
                    <Button variant="outline" size="sm" onClick={clearPromoCode}>
                      Clear
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => applyPromoCode(promoInput)}>
                      Apply
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#EAEAE7] pt-4">
                <span className="text-[15px] font-semibold text-[#191919]">Total (USD)</span>
                <span className="tabular-nums font-display text-[22px] font-semibold text-[#191919]">
                  ${total.toFixed(2)}
                </span>
              </div>

              <Button fullWidth onClick={() => navigate('/checkout')}>
                Proceed to Checkout
              </Button>
            </div>
          </aside>
        </div>
      )}

      {/* Remove Confirmation Modal */}
      <Modal
        open={Boolean(pendingItem)}
        onClose={() => setPendingRemoveId(null)}
        title="Remove Item from Bag?"
      >
        {pendingItem && (
          <div className="space-y-5">
            <p className="text-[14px] text-[#858585]">
              Are you sure you want to remove <strong className="text-[#191919]">{pendingItem.name}</strong> ({pendingItem.size} · {pendingItem.colorName}) from your shopping bag?
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setPendingRemoveId(null)}>
                Keep Item
              </Button>
              <Button
                onClick={() => {
                  removeFromCart(pendingItem.id);
                  setPendingRemoveId(null);
                }}
              >
                Remove Item
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
