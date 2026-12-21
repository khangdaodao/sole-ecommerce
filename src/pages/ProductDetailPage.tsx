import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Heart, Minus, Plus, RefreshCw, Star, Truck } from 'lucide-react';
import { CATALOG_PRODUCTS, US_SIZES } from '../data/catalog.ts';
import { useStore } from '../context/StoreContext.tsx';
import { api } from '../lib/api.ts';
import type { Product } from '../types/store.ts';
import { ProductCard } from '../components/product/ProductCard.tsx';
import { ProductGallery } from '../components/product/ProductGallery.tsx';
import { Badge } from '../components/ui/Badge.tsx';
import { Button } from '../components/ui/Button.tsx';
import { SeoHead } from '../components/ui/SeoHead.tsx';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const {
    addToCart,
    isWishlisted,
    toggleWishlist,
    setIsSizeGuideOpen,
    recentlyViewedIds,
    markViewed,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loadedSlug, setLoadedSlug] = useState('');
  const [colorIdx, setColorIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('US 9');
  const [qty, setQty] = useState(1);
  const loading = Boolean(slug) && loadedSlug !== slug;

  useEffect(() => {
    if (!slug) return;
    let active = true;

    api
      .getProduct(slug)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setRelated(res.related);
        setColorIdx(0);
        setQty(1);
        setLoadedSlug(slug);
        markViewed(res.product.id);
      })
      .catch(() => {
        if (active) {
          setProduct(null);
          setLoadedSlug(slug);
        }
      });
    return () => {
      active = false;
    };
  }, [slug, markViewed]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1320px] px-5 py-12 md:px-10">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
          <div className="aspect-square rounded-[8px] skeleton-shimmer" />
          <div className="space-y-4">
            <div className="h-5 w-32 rounded skeleton-shimmer" />
            <div className="h-10 w-72 rounded skeleton-shimmer" />
            <div className="h-24 w-full rounded skeleton-shimmer" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-[600px] px-5 py-24 text-center">
        <h1 className="font-display text-[32px] font-semibold">Silhouette Not Found</h1>
        <p className="mt-2 text-[14px] text-[#858585]">This sneaker may have moved or sold out.</p>
        <Link to="/shop" className="mt-6 inline-block">
          <Button>Browse All Footwear</Button>
        </Link>
      </div>
    );
  }

  const activeColor = product.colorways[colorIdx] ?? product.colorways[0];
  const saved = isWishlisted(product.id);
  const selectedStock = activeColor.sizeStock[selectedSize] ?? 0;
  const recentlyViewed = recentlyViewedIds
    .filter((id) => id !== product.id)
    .map((id) => CATALOG_PRODUCTS.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  return (
    <div className="pb-20 md:pb-0">
      <SeoHead title={`${product.name} — ${activeColor.name}`} description={product.description} />

      <div className="mx-auto max-w-[1320px] px-5 py-8 md:px-10 md:py-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 text-[12px] text-[#858585]">
          <Link to="/" className="hover:text-[#191919]">
            Home
          </Link>
          <span className="mx-2">/</span>
          <Link to={`/shop?category=${product.category}`} className="hover:text-[#191919]">
            {product.category}
          </Link>
          <span className="mx-2">/</span>
          <span className="text-[#191919]">{product.name}</span>
        </nav>

        {/* Two-column Product Hero */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <ProductGallery images={activeColor.images} productName={product.name} />
          </div>

          <div className="flex flex-col gap-6 lg:col-span-5">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#66745B]">
                  {product.collectionLine} · {product.category}
                </span>
                <Badge tone={product.inStock ? 'success' : 'error'}>
                  {product.inStock ? 'In Stock' : 'Sold Out'}
                </Badge>
              </div>

              <h1 className="font-display text-[32px] font-semibold leading-[1.15] tracking-[-0.02em] text-[#191919] md:text-[40px]">
                {product.name} — {activeColor.name}
              </h1>

              <div className="flex items-center gap-5">
                <span className="tabular-nums font-display text-[24px] font-medium text-[#191919]">
                  ${product.price}.00
                </span>
                <span className="inline-flex items-center gap-1.5 text-[13px] text-[#858585]">
                  <Star className="h-4 w-4 fill-[#191919] text-[#191919]" />
                  {product.rating} ({product.reviewCount} reviews)
                </span>
              </div>

              <p className="pt-1 text-[15px] leading-relaxed text-[#858585]">{product.description}</p>
            </div>

            {/* Colorway Selector */}
            <div className="space-y-2.5">
              <p className="text-[13px] font-semibold text-[#191919]">
                Colorway: <span className="font-normal text-[#858585]">{activeColor.name}</span>
              </p>
              <div className="flex items-center gap-2.5">
                {product.colorways.map((cw, idx) => (
                  <button
                    key={cw.name}
                    type="button"
                    onClick={() => setColorIdx(idx)}
                    aria-label={`Select color ${cw.name}`}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border transition-all ${
                      idx === colorIdx ? 'border-[#191919] ring-1 ring-[#191919]' : 'border-[#EAEAE7] hover:border-[#858585]'
                    }`}
                  >
                    <span className="h-6 w-6 rounded-full border border-[#EAEAE7]" style={{ backgroundColor: cw.hex }} />
                  </button>
                ))}
              </div>
            </div>

            {/* Size Selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[#191919]">Select Size (US)</span>
                <button
                  type="button"
                  onClick={() => setIsSizeGuideOpen(true)}
                  className="text-[12px] font-medium text-[#66745B] hover:underline"
                >
                  Size Guide →
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {US_SIZES.map((sz) => {
                  const stock = activeColor.sizeStock[sz] ?? 0;
                  const active = selectedSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      disabled={stock === 0}
                      onClick={() => setSelectedSize(sz)}
                      aria-pressed={active}
                      className={`rounded-[4px] border py-2.5 text-[12px] font-medium tabular-nums transition-colors ${
                        active
                          ? 'border-[#191919] bg-[#222222] text-white'
                          : 'border-[#EAEAE7] bg-white text-[#191919] hover:border-[#191919]'
                      } disabled:cursor-not-allowed disabled:bg-[#F3F3F0] disabled:text-[#858585]/45 disabled:line-through`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
              {selectedStock > 0 && selectedStock <= 3 && (
                <p className="text-[12px] font-medium text-[#B5813B]">Only {selectedStock} pairs left in {selectedSize}</p>
              )}
            </div>

            {/* Quantity, Add to Cart & Wishlist */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="inline-flex h-[48px] items-center rounded-[4px] border border-[#EAEAE7] bg-white px-2">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-2 text-[#191919] hover:text-[#66745B]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="tabular-nums w-8 text-center text-[14px] font-medium">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(10, q + 1))}
                  aria-label="Increase quantity"
                  className="p-2 text-[#191919] hover:text-[#66745B]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <Button
                className="flex-1"
                disabled={!product.inStock || selectedStock === 0}
                onClick={() => addToCart(product, activeColor.name, selectedSize, qty)}
              >
                {selectedStock === 0 ? 'Out of Stock' : `Add to Bag — $${product.price * qty}`}
              </Button>

              <Button
                variant="outline"
                aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
                onClick={() => toggleWishlist(product.id, product.name)}
              >
                <Heart className={`h-4 w-4 ${saved ? 'fill-[#66745B] text-[#66745B]' : ''}`} />
                <span className="hidden sm:inline">{saved ? 'Saved' : 'Wishlist'}</span>
              </Button>
            </div>

            {/* Shipping & Return Notes */}
            <div className="space-y-3 rounded-[8px] border border-[#EAEAE7] bg-white p-4 text-[13px] text-[#191919]">
              <div className="flex items-start gap-3">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#66745B]" />
                <p>Complimentary standard delivery on orders over $150 (3–5 business days).</p>
              </div>
              <div className="flex items-start gap-3">
                <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-[#66745B]" />
                <p>30-day unworn return & complimentary size exchange guarantee.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Details, Specs & Customer Reviews */}
        <div className="mt-16 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-6 md:p-8">
            <h2 className="mb-4 font-display text-[22px] font-medium text-[#191919]">Details & Specifications</h2>
            <ul className="mb-6 list-disc space-y-2 pl-5 text-[14px] text-[#858585]">
              {product.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
            <dl className="divide-y divide-[#EAEAE7] border-t border-[#EAEAE7] text-[13px]">
              {[
                ['Upper Material', product.specs.upper],
                ['Midsole', product.specs.midsole],
                ['Outsole', product.specs.outsole],
                ['Weight', product.specs.weight],
                ['Drop', product.specs.drop],
                ['Origin', product.specs.origin],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3">
                  <dt className="text-[#858585]">{k}</dt>
                  <dd className="text-right font-medium text-[#191919]">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-6 md:p-8">
            <h2 className="mb-4 font-display text-[22px] font-medium text-[#191919]">
              Customer Reviews ({product.rating} ★)
            </h2>
            {product.reviews.length === 0 ? (
              <p className="text-[14px] text-[#858585]">
                Verified customer reviews for {product.name} are arriving soon.
              </p>
            ) : (
              <div className="space-y-4">
                {product.reviews.map((rev) => (
                  <div key={rev.id} className="rounded-[6px] bg-[#F3F3F0] p-4">
                    <div className="mb-1.5 flex items-center justify-between text-[12px]">
                      <span className="font-medium text-[#66745B]">
                        {rev.author} · Verified · {rev.sizePurchased}
                      </span>
                      <span className="text-[#858585]">{rev.date}</span>
                    </div>
                    <p className="text-[14px] leading-relaxed text-[#191919]">&ldquo;{rev.comment}&rdquo;</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-16">
            <h2 className="mb-6 font-display text-[26px] font-medium text-[#191919]">Related Products</h2>
            <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}

        {/* Recently Viewed */}
        {recentlyViewed.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-6 font-display text-[22px] font-medium text-[#191919]">Recently Viewed</h2>
            <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
              {recentlyViewed.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-[#EAEAE7] bg-white/95 px-5 py-3 backdrop-blur-md lg:hidden">
        <div>
          <p className="text-[13px] font-semibold text-[#191919]">{product.name}</p>
          <p className="tabular-nums text-[12px] text-[#858585]">
            {selectedSize} · ${product.price}
          </p>
        </div>
        <Button
          size="sm"
          disabled={!product.inStock || selectedStock === 0}
          onClick={() => addToCart(product, activeColor.name, selectedSize, qty)}
        >
          Add to Bag
        </Button>
      </div>
    </div>
  );
}
