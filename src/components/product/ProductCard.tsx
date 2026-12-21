import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import type { Product } from '../../types/store.ts';
import { Badge } from '../ui/Badge.tsx';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { isWishlisted, toggleWishlist, setQuickViewProduct } = useStore();
  const [activeColorIdx, setActiveColorIdx] = useState(0);
  const activeColor = product.colorways[activeColorIdx] ?? product.colorways[0];
  const saved = isWishlisted(product.id);

  return (
    <article className="group flex flex-col gap-3">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[8px] bg-[#F3F3F0]">
        <Link to={`/product/${product.slug}`} className="block h-full w-full">
          <img
            src={activeColor.images[0]}
            alt={`${product.name} — ${activeColor.name}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
          />
        </Link>

        {product.badge && (
          <div className="pointer-events-none absolute left-3 top-3">
            <Badge tone={product.badge === 'BEST SELLER' ? 'accent' : 'neutral'}>{product.badge}</Badge>
          </div>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product.id, product.name)}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={saved}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#191919] shadow-sm transition-transform duration-200 hover:scale-105"
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-[#66745B] text-[#66745B]' : 'stroke-[1.6]'}`} />
        </button>

        <div className="pointer-events-none absolute inset-x-3 bottom-3 opacity-0 translate-y-1.5 transition-all duration-200 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            className="w-full rounded-[4px] bg-white/95 py-2.5 text-[12px] font-medium tracking-[0.04em] text-[#191919] shadow-[0_4px_16px_rgba(25,25,25,0.08)] backdrop-blur-sm transition-colors hover:bg-white"
          >
            Quick View
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-[#858585]">
            {product.category}
          </span>
          <span className="tabular-nums text-[14px] font-semibold text-[#191919]">${product.price}</span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="text-[15px] font-semibold text-[#191919] transition-colors hover:text-[#66745B]"
        >
          {product.name} — {activeColor.name}
        </Link>

        <div className="flex items-center gap-1.5 pt-0.5">
          {product.colorways.map((cw, idx) => (
            <button
              key={cw.name}
              type="button"
              onClick={() => setActiveColorIdx(idx)}
              aria-label={`Preview ${product.name} in ${cw.name}`}
              className={`flex h-5 w-5 items-center justify-center rounded-full border transition-all ${
                idx === activeColorIdx ? 'border-[#191919]' : 'border-transparent hover:border-[#EAEAE7]'
              }`}
            >
              <span className="h-3.5 w-3.5 rounded-full border border-[#EAEAE7]" style={{ backgroundColor: cw.hex }} />
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}
