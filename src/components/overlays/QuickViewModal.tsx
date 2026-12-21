import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { US_SIZES } from '../../data/catalog.ts';
import { useStore } from '../../context/StoreContext.tsx';
import type { Product } from '../../types/store.ts';
import { Badge } from '../ui/Badge.tsx';
import { Button } from '../ui/Button.tsx';
import { Modal } from '../ui/Modal.tsx';

function QuickViewContent({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const { addToCart } = useStore();
  const [colorIdx, setColorIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('US 9');
  const navigate = useNavigate();
  const activeColor = product.colorways[colorIdx] ?? product.colorways[0];

  return (
    <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
      <div className="aspect-square overflow-hidden rounded-[8px] bg-[#F3F3F0]">
        <img
          src={activeColor.images[0]}
          alt={`${product.name} — ${activeColor.name}`}
          className="h-full w-full object-cover"
        />
      </div>
      <div className="flex flex-col justify-between gap-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#66745B]">
              {product.collectionLine} · {product.category}
            </span>
            {product.inStock ? <Badge tone="success">In Stock</Badge> : <Badge tone="error">Sold Out</Badge>}
          </div>
          <h2 className="font-display text-[26px] font-medium leading-tight text-[#191919]">{product.name}</h2>
          <p className="tabular-nums text-[18px] font-semibold text-[#191919]">${product.price}.00</p>
          <p className="text-[14px] leading-relaxed text-[#858585]">{product.description}</p>

          <div className="space-y-2 pt-1">
            <p className="text-[12px] font-medium text-[#191919]">Colorway: {activeColor.name}</p>
            <div className="flex items-center gap-2.5">
              {product.colorways.map((cw, idx) => (
                <button
                  key={cw.name}
                  type="button"
                  onClick={() => setColorIdx(idx)}
                  aria-label={`Select color ${cw.name}`}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border transition-all ${
                    idx === colorIdx ? 'border-[#191919] ring-1 ring-[#191919]' : 'border-[#EAEAE7]'
                  }`}
                >
                  <span className="h-5 w-5 rounded-full border border-[#EAEAE7]" style={{ backgroundColor: cw.hex }} />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <p className="text-[12px] font-medium text-[#191919]">Select Size (US)</p>
            <div className="grid grid-cols-4 gap-2">
              {US_SIZES.slice(0, 8).map((sz) => {
                const stock = activeColor.sizeStock[sz] ?? 0;
                const active = selectedSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    disabled={stock === 0}
                    onClick={() => setSelectedSize(sz)}
                    className={`rounded-[4px] border py-2 text-[12px] font-medium tabular-nums transition-colors ${
                      active
                        ? 'border-[#191919] bg-[#222222] text-white'
                        : 'border-[#EAEAE7] bg-white text-[#191919] hover:border-[#191919]'
                    } disabled:cursor-not-allowed disabled:bg-[#F3F3F0] disabled:text-[#858585]/50`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <Button
            fullWidth
            disabled={!product.inStock || (activeColor.sizeStock[selectedSize] ?? 0) === 0}
            onClick={() => {
              addToCart(product, activeColor.name, selectedSize, 1);
              onClose();
            }}
          >
            Add to Bag — ${product.price}
          </Button>
          <Button
            variant="outline"
            fullWidth
            onClick={() => {
              const slug = product.slug;
              onClose();
              navigate(`/product/${slug}`);
            }}
          >
            View Full Details →
          </Button>
        </div>
      </div>
    </div>
  );
}

export function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct } = useStore();
  return (
    <Modal open={Boolean(quickViewProduct)} onClose={() => setQuickViewProduct(null)} maxWidthClass="max-w-3xl">
      {quickViewProduct && (
        <QuickViewContent key={quickViewProduct.id} product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
      )}
    </Modal>
  );
}
