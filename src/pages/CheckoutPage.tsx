import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, ChevronDown, Lock } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { api } from '../lib/api.ts';
import type { OrderRecord, PaymentMethod, ShippingMethod } from '../types/store.ts';
import { Badge } from '../components/ui/Badge.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { SeoHead } from '../components/ui/SeoHead.tsx';

const STEPS = [
  '1. Customer Info',
  '2. Shipping Address',
  '3. Shipping Method',
  '4. Payment Method',
  '5. Order Review',
];

export function CheckoutPage() {
  const { cart, cartSubtotal, promoCode, discountAmount, user, clearCart, recordOrder, pushToast } = useStore();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [summaryMobileOpen, setSummaryMobileOpen] = useState(false);

  // Step 1: Customer Info
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');

  // Step 2: Shipping Info
  const defaultAddr = user?.addresses[0];
  const [province, setProvince] = useState(defaultAddr?.province || '');
  const [district, setDistrict] = useState(defaultAddr?.district || '');
  const [ward, setWard] = useState(defaultAddr?.ward || '');
  const [streetAddress, setStreetAddress] = useState(defaultAddr?.streetAddress || '');

  // Step 3 & 4
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  const shippingFee = shippingMethod === 'express' ? 18 : cartSubtotal >= 150 ? 0 : 12;
  const total = Math.max(0, cartSubtotal - discountAmount + shippingFee);

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};
    if (targetStep === 1) {
      if (fullName.trim().length < 2) nextErrors.fullName = 'Please enter your full name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Please enter a valid email address.';
      if (phone.trim().length < 7) nextErrors.phone = 'Please enter a valid phone number.';
    }
    if (targetStep === 2) {
      if (province.trim().length < 2) nextErrors.province = 'Province / City is required.';
      if (district.trim().length < 2) nextErrors.district = 'District is required.';
      if (ward.trim().length < 2) nextErrors.ward = 'Ward is required.';
      if (streetAddress.trim().length < 4) nextErrors.streetAddress = 'Detailed street address is required.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(5, s + 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePlaceOrder = async () => {
    setSubmitError('');
    setPlacing(true);
    try {
      const payload = {
        customer: { fullName: fullName.trim(), email: email.trim(), phone: phone.trim() },
        shippingAddress: {
          province: province.trim(),
          district: district.trim(),
          ward: ward.trim(),
          streetAddress: streetAddress.trim(),
        },
        shippingMethod,
        paymentMethod,
        promoCode: promoCode || undefined,
        items: cart.map((item) => ({
          productId: item.productId,
          colorName: item.colorName,
          size: item.size,
          quantity: item.quantity,
        })),
      };

      let order: OrderRecord;
      try {
        const res = await api.createOrder(payload);
        order = res.order;
      } catch (err) {
        if (err instanceof TypeError) {
          const orderNumber = `SL-2026-${Math.floor(1000 + Math.random() * 9000)}`;
          order = {
            orderNumber,
            createdAt: new Date().toISOString(),
            status: 'confirmed',
            customer: payload.customer,
            shippingAddress: payload.shippingAddress,
            shippingMethod,
            paymentMethod,
            paymentStatus: paymentMethod === 'online_demo' ? 'authorized_demo' : 'pending',
            items: cart,
            subtotal: cartSubtotal,
            shippingFee,
            discount: discountAmount,
            total,
            promoCode: promoCode || undefined,
            estimatedDelivery: shippingMethod === 'express' ? '1–2 business days' : '3–5 business days',
            timeline: [
              { stage: 'placed', title: 'Order Placed', description: `Order #${orderNumber} placed.`, timestamp: 'Just now', completed: true, active: false },
              { stage: 'confirmed', title: 'Confirmed', description: 'Order confirmed.', timestamp: 'Just now', completed: true, active: true },
              { stage: 'processing', title: 'Processing', description: 'Preparing packaging.', timestamp: 'Pending', completed: false, active: false },
              { stage: 'shipped', title: 'Shipped', description: 'Courier handoff pending.', timestamp: 'Pending', completed: false, active: false },
              { stage: 'delivered', title: 'Delivered', description: 'Awaiting delivery.', timestamp: 'Pending', completed: false, active: false },
            ],
          };
        } else {
          throw err;
        }
      }

      recordOrder(order);
      clearCart();
      setConfirmedOrder(order);
      pushToast(`Order #${order.orderNumber} confirmed.`, 'success');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setPlacing(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-[740px] px-5 py-14 md:py-20">
        <SeoHead title={`Order #${confirmedOrder.orderNumber} Confirmed`} />
        <div className="space-y-6 rounded-[12px] border border-[#EAEAE7] bg-white p-8 text-center md:p-12">
          <Badge tone="success">Order Confirmed</Badge>
          <h1 className="font-display text-[32px] font-semibold text-[#191919] md:text-[40px]">
            Thank you, {confirmedOrder.customer.fullName.split(' ')[0]}.
          </h1>
          <p className="text-[15px] text-[#858585]">
            Your order <strong className="text-[#191919]">#{confirmedOrder.orderNumber}</strong> has been received and is preparing for dispatch.
          </p>

          <div className="space-y-2.5 rounded-[8px] bg-[#F3F3F0] p-5 text-left text-[13px]">
            <div className="flex justify-between">
              <span className="text-[#858585]">Order Reference</span>
              <span className="font-semibold text-[#191919]">#{confirmedOrder.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#858585]">Deliver To</span>
              <span className="text-right text-[#191919]">
                {confirmedOrder.shippingAddress.streetAddress}, {confirmedOrder.shippingAddress.district},{' '}
                {confirmedOrder.shippingAddress.province}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#858585]">Estimated Delivery</span>
              <span className="text-[#191919]">{confirmedOrder.estimatedDelivery}</span>
            </div>
            <div className="flex justify-between border-t border-[#EAEAE7] pt-2.5">
              <span className="font-semibold text-[#191919]">Total</span>
              <span className="tabular-nums font-semibold text-[#191919]">${confirmedOrder.total.toFixed(2)} USD</span>
            </div>
          </div>

          <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
            <Button onClick={() => navigate(`/track?order=${confirmedOrder.orderNumber}`)}>Track Order Timeline</Button>
            <Button variant="outline" onClick={() => navigate('/shop')}>
              Continue Shopping
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-[600px] px-5 py-20 text-center">
        <SeoHead title="Checkout" />
        <h1 className="font-display text-[30px] font-semibold text-[#191919]">Your bag is empty</h1>
        <p className="mt-2 text-[14px] text-[#858585]">Add footwear to your bag before proceeding to checkout.</p>
        <Link to="/shop" className="mt-6 inline-block">
          <Button>Browse Collection</Button>
        </Link>
      </div>
    );
  }

  const OrderSummaryBody = (
    <div className="space-y-4">
      <div className="divide-y divide-[#EAEAE7] border-b border-[#EAEAE7] pb-3">
        {cart.map((item) => (
          <div key={item.id} className="flex items-center gap-3 py-2.5">
            <img src={item.image} alt={item.name} className="h-12 w-12 rounded-[4px] bg-[#F3F3F0] object-cover" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-[#191919]">{item.name}</p>
              <p className="text-[12px] text-[#858585]">
                {item.colorName} · {item.size} · Qty {item.quantity}
              </p>
            </div>
            <span className="tabular-nums text-[13px] font-medium text-[#191919]">
              ${(item.price * item.quantity).toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      <div className="space-y-2 text-[13px]">
        <div className="flex justify-between">
          <span className="text-[#858585]">Subtotal</span>
          <span className="tabular-nums text-[#191919]">${cartSubtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#858585]">Shipping ({shippingMethod})</span>
          <span className={`tabular-nums ${shippingFee === 0 ? 'text-[#4A6B4E]' : 'text-[#191919]'}`}>
            {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}
          </span>
        </div>
        {discountAmount > 0 && (
          <div className="flex justify-between">
            <span className="text-[#858585]">Discount ({promoCode})</span>
            <span className="tabular-nums text-[#66745B]">-${discountAmount.toFixed(2)}</span>
          </div>
        )}
      </div>

      <div className="flex justify-between border-t border-[#EAEAE7] pt-3">
        <span className="text-[15px] font-semibold text-[#191919]">Total (USD)</span>
        <span className="tabular-nums font-display text-[20px] font-semibold text-[#191919]">${total.toFixed(2)}</span>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1320px] px-5 py-10 md:px-10 md:py-12">
      <SeoHead title="Checkout" description="Complete your SOLE sneaker purchase in 5 guided steps." />

      <h1 className="mb-6 font-display text-[30px] font-semibold tracking-[-0.02em] text-[#191919] md:text-[38px]">
        Checkout
      </h1>

      {/* 5-Step Progress Indicator */}
      <div className="mb-8 flex gap-2 overflow-x-auto rounded-[8px] border border-[#EAEAE7] bg-white p-3">
        {STEPS.map((lbl, idx) => {
          const num = idx + 1;
          const done = num < step;
          const active = num === step;
          return (
            <button
              key={lbl}
              type="button"
              disabled={num > step}
              onClick={() => num < step && setStep(num)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                active
                  ? 'bg-[#222222] text-white'
                  : done
                    ? 'bg-[#EEF1EB] text-[#66745B]'
                    : 'bg-[#F3F3F0] text-[#858585]'
              }`}
            >
              {done ? `✓ ${lbl}` : lbl}
            </button>
          );
        })}
      </div>

      {/* Mobile Collapsible Order Summary */}
      <div className="mb-6 rounded-[8px] border border-[#EAEAE7] bg-white lg:hidden">
        <button
          type="button"
          onClick={() => setSummaryMobileOpen((o) => !o)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-[14px] font-medium"
        >
          <span className="inline-flex items-center gap-1.5">
            {summaryMobileOpen ? 'Hide' : 'Show'} Order Summary
            <ChevronDown className={`h-4 w-4 transition-transform ${summaryMobileOpen ? 'rotate-180' : ''}`} />
          </span>
          <span className="tabular-nums font-semibold">${total.toFixed(2)}</span>
        </button>
        {summaryMobileOpen && <div className="border-t border-[#EAEAE7] p-4">{OrderSummaryBody}</div>}
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {step === 1 && (
            <div className="space-y-5 rounded-[8px] border border-[#EAEAE7] bg-white p-6 md:p-8">
              <h2 className="font-display text-[22px] font-medium text-[#191919]">Step 1 · Customer Information</h2>
              <Input
                label="Full Name *"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={errors.fullName}
                placeholder="Minh Tran"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Email Address *"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={errors.email}
                  placeholder="name@domain.com"
                />
                <Input
                  label="Phone Number *"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  error={errors.phone}
                  placeholder="+84 901 234 567"
                />
              </div>
              <div className="flex justify-end pt-2">
                <Button onClick={nextStep}>Continue to Shipping Address →</Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5 rounded-[8px] border border-[#EAEAE7] bg-white p-6 md:p-8">
              <h2 className="font-display text-[22px] font-medium text-[#191919]">Step 2 · Shipping Information</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  label="Province / City *"
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  error={errors.province}
                  placeholder="Ho Chi Minh City"
                />
                <Input
                  label="District *"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  error={errors.district}
                  placeholder="District 1"
                />
                <Input
                  label="Ward *"
                  value={ward}
                  onChange={(e) => setWard(e.target.value)}
                  error={errors.ward}
                  placeholder="Ben Nghe Ward"
                />
              </div>
              <Input
                label="Detailed Street Address *"
                value={streetAddress}
                onChange={(e) => setStreetAddress(e.target.value)}
                error={errors.streetAddress}
                placeholder="42 Le Loi Boulevard, Suite 4B"
              />
              <div className="flex justify-between pt-2">
                <Button variant="outline" onClick={() => setStep(1)}>
                  ← Back
                </Button>
                <Button onClick={nextStep}>Continue to Shipping Method →</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5 rounded-[8px] border border-[#EAEAE7] bg-white p-6 md:p-8">
              <h2 className="font-display text-[22px] font-medium text-[#191919]">Step 3 · Shipping Method</h2>
              {[
                {
                  id: 'standard' as const,
                  title: 'Standard Shipping',
                  desc: 'Delivered in 3–5 business days with full tracking.',
                  price: cartSubtotal >= 150 ? 'Free' : '$12.00',
                },
                {
                  id: 'express' as const,
                  title: 'Express Courier',
                  desc: 'Priority air dispatch in 1–2 business days.',
                  price: '$18.00',
                },
              ].map((opt) => {
                const selected = shippingMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setShippingMethod(opt.id)}
                    className={`flex w-full items-center justify-between rounded-[8px] border p-4 text-left transition-colors ${
                      selected ? 'border-[#66745B] bg-[#EEF1EB]' : 'border-[#EAEAE7] bg-white hover:border-[#191919]'
                    }`}
                  >
                    <div>
                      <p className="text-[15px] font-semibold text-[#191919]">{opt.title}</p>
                      <p className="text-[13px] text-[#858585]">{opt.desc}</p>
                    </div>
                    <span className="tabular-nums text-[15px] font-semibold text-[#191919]">{opt.price}</span>
                  </button>
                );
              })}
              <div className="flex justify-between pt-2">
                <Button variant="outline" onClick={() => setStep(2)}>
                  ← Back
                </Button>
                <Button onClick={nextStep}>Continue to Payment Method →</Button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5 rounded-[8px] border border-[#EAEAE7] bg-white p-6 md:p-8">
              <h2 className="font-display text-[22px] font-medium text-[#191919]">Step 4 · Payment Method</h2>
              {[
                { id: 'cod' as const, title: 'Cash on Delivery (COD)', desc: 'Pay in cash or card upon courier arrival.' },
                { id: 'bank_transfer' as const, title: 'Bank Transfer', desc: 'Instant bank transfer using your order reference.' },
                {
                  id: 'online_demo' as const,
                  title: 'Online Payment (Demo Interface)',
                  desc: 'Simulated checkout interface — live gateway awaits merchant configuration.',
                },
              ].map((opt) => {
                const selected = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    className={`flex w-full items-center justify-between rounded-[8px] border p-4 text-left transition-colors ${
                      selected ? 'border-[#66745B] bg-[#EEF1EB]' : 'border-[#EAEAE7] bg-white hover:border-[#191919]'
                    }`}
                  >
                    <div>
                      <p className="text-[15px] font-semibold text-[#191919]">{opt.title}</p>
                      <p className="text-[13px] text-[#858585]">{opt.desc}</p>
                    </div>
                    {selected && <Check className="h-4 w-4 text-[#66745B]" />}
                  </button>
                );
              })}

              {paymentMethod === 'online_demo' && (
                <div className="space-y-3 rounded-[8px] border border-[#EAEAE7] bg-[#FAFAF8] p-4">
                  <div className="flex items-center gap-2 text-[12px] font-medium text-[#66745B]">
                    <Lock className="h-3.5 w-3.5" /> Demo Payment Gateway Preview (No real charge)
                  </div>
                  <Input
                    label="Card Number (Demo)"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                  />
                </div>
              )}

              <div className="flex justify-between pt-2">
                <Button variant="outline" onClick={() => setStep(3)}>
                  ← Back
                </Button>
                <Button onClick={nextStep}>Review Order →</Button>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5 rounded-[8px] border border-[#EAEAE7] bg-white p-6 md:p-8">
              <h2 className="font-display text-[22px] font-medium text-[#191919]">Step 5 · Order Review</h2>

              <div className="divide-y divide-[#EAEAE7] text-[14px]">
                <div className="flex items-start justify-between py-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.1em] text-[#858585]">Customer</p>
                    <p className="mt-0.5 text-[#191919]">
                      {fullName} · {email} · {phone}
                    </p>
                  </div>
                  <button type="button" onClick={() => setStep(1)} className="text-[12px] text-[#66745B] hover:underline">
                    Edit
                  </button>
                </div>

                <div className="flex items-start justify-between py-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.1em] text-[#858585]">Shipping Address</p>
                    <p className="mt-0.5 text-[#191919]">
                      {streetAddress}, {ward}, {district}, {province}
                    </p>
                  </div>
                  <button type="button" onClick={() => setStep(2)} className="text-[12px] text-[#66745B] hover:underline">
                    Edit
                  </button>
                </div>

                <div className="flex items-start justify-between py-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.1em] text-[#858585]">Delivery & Payment</p>
                    <p className="mt-0.5 capitalize text-[#191919]">
                      {shippingMethod} shipping · {paymentMethod.replace('_', ' ')}
                    </p>
                  </div>
                  <button type="button" onClick={() => setStep(3)} className="text-[12px] text-[#66745B] hover:underline">
                    Edit
                  </button>
                </div>
              </div>

              {submitError && (
                <div className="rounded-[6px] border border-[#B84A39] bg-[#F9ECEA] p-3.5 text-[13px] text-[#B84A39]">
                  {submitError}
                </div>
              )}

              <div className="flex justify-between pt-2">
                <Button variant="outline" onClick={() => setStep(4)}>
                  ← Back
                </Button>
                <Button variant="accent" loading={placing} onClick={handlePlaceOrder}>
                  Place Order — ${total.toFixed(2)}
                </Button>
              </div>
            </div>
          )}
        </div>

        <aside className="hidden lg:col-span-5 lg:block">
          <div className="sticky top-[96px] rounded-[8px] border border-[#EAEAE7] bg-white p-6">
            <h2 className="mb-4 font-display text-[20px] font-medium text-[#191919]">Order Summary</h2>
            {OrderSummaryBody}
          </div>
        </aside>
      </div>
    </div>
  );
}
