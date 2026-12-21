import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Package, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { api } from '../lib/api.ts';
import type { OrderRecord } from '../types/store.ts';
import { Badge } from '../components/ui/Badge.tsx';
import { Button } from '../components/ui/Button.tsx';
import { SeoHead } from '../components/ui/SeoHead.tsx';

export function OrderTrackingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { orders } = useStore();
  const queryCode = searchParams.get('order') || orders[0]?.orderNumber || 'SL-2026-8492';

  const [lookup, setLookup] = useState(queryCode);
  const [remoteResult, setRemoteResult] = useState<{ code: string; order: OrderRecord | null; error: string }>({
    code: '',
    order: null,
    error: '',
  });

  const cleanCode = queryCode.replace(/^#/, '').toUpperCase();
  const loading = remoteResult.code !== cleanCode;
  const order = remoteResult.code === cleanCode ? remoteResult.order : null;
  const error = remoteResult.code === cleanCode ? remoteResult.error : '';

  useEffect(() => {
    setLookup(queryCode);
  }, [queryCode]);

  useEffect(() => {
    let active = true;
    // Always fetch live status from Supabase via Express API so Admin updates show immediately
    api
      .trackOrder(queryCode)
      .then((res) => {
        if (active) setRemoteResult({ code: cleanCode, order: res.order, error: '' });
      })
      .catch((err) => {
        if (active) {
          setRemoteResult({
            code: cleanCode,
            order: null,
            error: err instanceof Error ? err.message : 'Order not found.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [queryCode, cleanCode]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (!lookup.trim()) return;
    setSearchParams({ order: lookup.replace(/^#/, '').trim() });
  };

  return (
    <div className="mx-auto max-w-[1160px] px-5 py-10 md:px-10 md:py-14">
      <SeoHead title="Order Tracking" description="Track your SOLE footwear order in real time." />

      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#66745B]">Live Order Tracking</p>
          <h1 className="mt-1 font-display text-[30px] font-semibold text-[#191919] md:text-[38px]">
            Track Shipment
          </h1>
        </div>

        <form onSubmit={handleSearch} className="flex w-full max-w-[400px] gap-2">
          <input
            type="text"
            value={lookup}
            onChange={(e) => setLookup(e.target.value)}
            placeholder="e.g. SL-2026-8492"
            aria-label="Order reference number"
            className="flex-1 rounded-[4px] border border-[#EAEAE7] bg-white px-3.5 py-2.5 text-[14px] focus:border-[#66745B] focus:outline-none"
          />
          <Button type="submit" size="sm">
            Lookup
          </Button>
        </form>
      </div>

      {loading ? (
        <div className="h-64 rounded-[8px] skeleton-shimmer" />
      ) : error || !order ? (
        <div className="rounded-[8px] border border-[#B84A39] bg-[#F9ECEA] p-6 text-[14px] text-[#B84A39]">
          {error || 'Order not found.'}
        </div>
      ) : (
        <div className="space-y-8">
          <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-6 md:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[22px] font-medium text-[#191919]">
                  Order #{order.orderNumber}
                </h2>
                <p className="text-[13px] text-[#858585]">Estimated arrival: {order.estimatedDelivery}</p>
              </div>
              <Badge
                tone={
                  order.status === 'delivered'
                    ? 'success'
                    : order.status === 'cancelled'
                      ? 'error'
                      : 'accent'
                }
              >
                {order.status}
              </Badge>
            </div>

            <div className={`grid grid-cols-1 gap-3 ${order.timeline.length > 5 ? 'md:grid-cols-6' : 'md:grid-cols-5'}`}>
              {order.timeline.map((step) => {
                const isCancelled = step.stage === 'cancelled';
                return (
                  <div
                    key={step.stage}
                    className={`rounded-[8px] border p-4 ${
                      isCancelled
                        ? 'border-[#B84A39] bg-[#F9ECEA]'
                        : step.active
                          ? 'border-[#66745B] bg-[#EEF1EB]'
                          : step.completed
                            ? 'border-[#EAEAE7] bg-[#FAFAF8]'
                            : 'border-[#EAEAE7] bg-[#F3F3F0]/60 opacity-65'
                    }`}
                  >
                    <div className="mb-2.5 flex items-center justify-between">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full ${
                          isCancelled
                            ? 'bg-[#B84A39] text-white'
                            : step.active
                              ? 'bg-[#66745B] text-white'
                              : step.completed
                                ? 'bg-[#4A6B4E] text-white'
                                : 'bg-[#EAEAE7] text-[#858585]'
                        }`}
                      >
                        {isCancelled ? (
                          <X className="h-3.5 w-3.5" />
                        ) : step.completed ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Package className="h-3 w-3" />
                        )}
                      </span>
                      <span className="text-[11px] text-[#858585]">{step.timestamp}</span>
                    </div>
                    <p className="text-[14px] font-semibold text-[#191919]">{step.title}</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-[#858585]">{step.description}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-6">
              <h3 className="mb-4 font-display text-[18px] font-medium text-[#191919]">Items in Shipment</h3>
              <div className="space-y-3">
                {order.items.map((it) => (
                  <div key={it.id} className="flex items-center gap-3">
                    <img src={it.image} alt={it.name} className="h-14 w-14 rounded-[4px] bg-[#F3F3F0] object-cover" />
                    <div className="flex-1">
                      <p className="text-[14px] font-semibold text-[#191919]">{it.name}</p>
                      <p className="text-[12px] text-[#858585]">
                        {it.colorName} · {it.size} · Qty {it.quantity}
                      </p>
                    </div>
                    <span className="tabular-nums text-[14px] font-medium">${(it.price * it.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-6">
              <h3 className="mb-4 font-display text-[18px] font-medium text-[#191919]">Destination</h3>
              <p className="text-[14px] font-medium text-[#191919]">{order.customer.fullName}</p>
              <p className="mt-1 text-[13px] text-[#858585]">
                {order.shippingAddress.streetAddress}, {order.shippingAddress.ward}, {order.shippingAddress.district},{' '}
                {order.shippingAddress.province}
              </p>
              <p className="mt-1 text-[13px] text-[#858585]">{order.customer.phone}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
