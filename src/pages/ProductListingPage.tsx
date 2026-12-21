import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { SlidersHorizontal, X } from 'lucide-react';
import { US_SIZES } from '../data/catalog.ts';
import { api } from '../lib/api.ts';
import type { Product, SortOption } from '../types/store.ts';
import { ProductCard } from '../components/product/ProductCard.tsx';
import { Button } from '../components/ui/Button.tsx';
import { SeoHead } from '../components/ui/SeoHead.tsx';
import { ProductCardSkeleton } from '../components/ui/Skeleton.tsx';

const CATEGORIES = ['All', 'Running', 'Lifestyle', 'Casual', 'Trail'];
const GENDERS = ['All', 'Men', 'Women', 'Unisex'];
const LINES = ['All', 'SOLE Run', 'SOLE Studio', 'SOLE Heritage', 'SOLE Trail'];
const COLORS = [
  { label: 'Olive', hex: '#66745B' },
  { label: 'Chalk', hex: '#F3F2EE' },
  { label: 'Sand', hex: '#D8CFC0' },
  { label: 'Obsidian', hex: '#222222' },
];
const SORT_LABELS: Record<SortOption, string> = {
  featured: 'Featured',
  newest: 'Newest',
  'price-asc': 'Price: Low to High',
  'price-desc': 'Price: High to Low',
  'best-selling': 'Best Selling',
};

export function ProductListingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadedKey, setLoadedKey] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const category = searchParams.get('category') || 'All';
  const gender = searchParams.get('gender') || 'All';
  const line = searchParams.get('line') || 'All';
  const size = searchParams.get('size') || '';
  const color = searchParams.get('color') || '';
  const maxPrice = Number(searchParams.get('maxPrice') || 260);
  const inStockOnly = searchParams.get('inStock') === 'true';
  const sort = (searchParams.get('sort') as SortOption) || 'featured';
  const page = Number(searchParams.get('page') || 1);
  const tag = searchParams.get('tag') || '';
  const q = searchParams.get('q') || '';
  const queryKey = searchParams.toString();
  const loading = loadedKey !== queryKey;

  const updateParam = useCallback(
    (key: string, value: string | undefined) => {
      const next = new URLSearchParams(searchParams);
      if (!value || value === 'All') next.delete(key);
      else next.set(key, value);
      if (key !== 'page') next.delete('page');
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const clearFilters = () => setSearchParams({});

  useEffect(() => {
    let active = true;
    api
      .listProducts({
        category,
        gender,
        line,
        size: size || undefined,
        color: color || undefined,
        maxPrice: maxPrice < 260 ? maxPrice : undefined,
        inStock: inStockOnly,
        sort,
        page,
        limit: 6,
        tag: tag || undefined,
        q: q || undefined,
      })
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setLoadedKey(queryKey);
      })
      .catch(() => {
        if (active) setLoadedKey(queryKey);
      });
    return () => {
      active = false;
    };
  }, [category, gender, line, size, color, maxPrice, inStockOnly, sort, page, tag, q, queryKey]);

  const activeTags = useMemo(() => {
    const list: Array<{ key: string; label: string }> = [];
    if (category !== 'All') list.push({ key: 'category', label: `Category: ${category}` });
    if (gender !== 'All') list.push({ key: 'gender', label: `Gender: ${gender}` });
    if (line !== 'All') list.push({ key: 'line', label: `Line: ${line}` });
    if (size) list.push({ key: 'size', label: `Size: ${size}` });
    if (color) list.push({ key: 'color', label: `Color: ${color}` });
    if (maxPrice < 260) list.push({ key: 'maxPrice', label: `Max $${maxPrice}` });
    if (inStockOnly) list.push({ key: 'inStock', label: 'In Stock Only' });
    if (tag) list.push({ key: 'tag', label: tag.replace('-', ' ') });
    if (q) list.push({ key: 'q', label: `Search: "${q}"` });
    return list;
  }, [category, gender, line, size, color, maxPrice, inStockOnly, tag, q]);

  const FilterPanel = (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2.5 text-[13px] font-semibold text-[#191919]">Category</h3>
        <div className="space-y-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => updateParam('category', c)}
              className={`flex w-full items-center gap-2.5 text-left text-[13px] ${
                category === c ? 'font-medium text-[#191919]' : 'text-[#858585] hover:text-[#191919]'
              }`}
            >
              <span
                className={`h-3.5 w-3.5 rounded-[3px] border ${
                  category === c ? 'border-[#66745B] bg-[#66745B]' : 'border-[#EAEAE7] bg-white'
                }`}
              />
              {c}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2.5 text-[13px] font-semibold text-[#191919]">Gender</h3>
        <div className="flex flex-wrap gap-2">
          {GENDERS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => updateParam('gender', g)}
              className={`rounded-[4px] border px-3 py-1.5 text-[12px] ${
                gender === g
                  ? 'border-[#191919] bg-[#222222] text-white'
                  : 'border-[#EAEAE7] bg-white text-[#191919] hover:border-[#191919]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2.5 text-[13px] font-semibold text-[#191919]">SOLE Collection Line</h3>
        <div className="space-y-2">
          {LINES.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => updateParam('line', l)}
              className={`flex w-full items-center gap-2.5 text-left text-[13px] ${
                line === l ? 'font-medium text-[#191919]' : 'text-[#858585] hover:text-[#191919]'
              }`}
            >
              <span
                className={`h-3.5 w-3.5 rounded-[3px] border ${
                  line === l ? 'border-[#66745B] bg-[#66745B]' : 'border-[#EAEAE7] bg-white'
                }`}
              />
              {l}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2.5 text-[13px] font-semibold text-[#191919]">Size (US)</h3>
        <div className="grid grid-cols-3 gap-2">
          {US_SIZES.slice(0, 9).map((sz) => {
            const active = size === sz;
            return (
              <button
                key={sz}
                type="button"
                onClick={() => updateParam('size', active ? undefined : sz)}
                className={`rounded-[4px] border py-1.5 text-[12px] tabular-nums ${
                  active
                    ? 'border-[#191919] bg-[#222222] text-white'
                    : 'border-[#EAEAE7] bg-white text-[#191919] hover:border-[#191919]'
                }`}
              >
                {sz.replace('US ', '')}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="mb-2.5 text-[13px] font-semibold text-[#191919]">Color</h3>
        <div className="flex items-center gap-2.5">
          {COLORS.map((c) => {
            const active = color === c.label;
            return (
              <button
                key={c.label}
                type="button"
                onClick={() => updateParam('color', active ? undefined : c.label)}
                aria-label={`Filter color ${c.label}`}
                title={c.label}
                className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                  active ? 'border-[#191919] ring-1 ring-[#191919]' : 'border-[#EAEAE7]'
                }`}
              >
                <span className="h-5 w-5 rounded-full border border-[#EAEAE7]" style={{ backgroundColor: c.hex }} />
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between text-[13px]">
          <span className="font-semibold text-[#191919]">Max Price</span>
          <span className="tabular-nums text-[#858585]">${maxPrice}</span>
        </div>
        <input
          type="range"
          min={140}
          max={260}
          step={5}
          value={maxPrice}
          onChange={(e) => updateParam('maxPrice', e.target.value === '260' ? undefined : e.target.value)}
          aria-label="Maximum price filter"
          className="w-full accent-[#66745B]"
        />
      </div>

      <div>
        <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#191919]">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : undefined)}
            className="h-4 w-4 accent-[#66745B]"
          />
          In Stock Only
        </label>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1320px] px-5 py-10 md:px-10 md:py-12">
      <SeoHead title="All Footwear Collection" description="Browse SOLE minimalist sneakers by category, size, color, and silhouette." />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4 text-[12px] text-[#858585]">
        <Link to="/" className="hover:text-[#191919]">
          Home
        </Link>
        <span className="mx-2">/</span>
        <span className="text-[#191919]">All Sneakers</span>
      </nav>

      {/* Title & Sort */}
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#EAEAE7] pb-6 sm:flex-row sm:items-end">
        <div className="flex items-baseline gap-3">
          <h1 className="font-display text-[30px] font-semibold tracking-[-0.02em] text-[#191919] md:text-[40px]">
            All Footwear
          </h1>
          <span className="tabular-nums text-[14px] text-[#858585]">({total} styles)</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex items-center gap-2 rounded-[4px] border border-[#EAEAE7] bg-white px-4 py-2.5 text-[13px] font-medium text-[#191919] lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters {activeTags.length > 0 ? `(${activeTags.length})` : ''}
          </button>

          <select
            aria-label="Sort sneakers"
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="rounded-[4px] border border-[#EAEAE7] bg-white px-3.5 py-2.5 text-[13px] text-[#191919] focus:border-[#66745B] focus:outline-none"
          >
            {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
              <option key={key} value={key}>
                Sort: {SORT_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Active filter tags */}
      {activeTags.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {activeTags.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => updateParam(t.key, undefined)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EAEAE7] bg-white px-3 py-1 text-[12px] text-[#191919] hover:border-[#191919]"
            >
              {t.label}
              <X className="h-3 w-3 text-[#858585]" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearFilters}
            className="ml-1 text-[12px] font-medium text-[#66745B] hover:underline"
          >
            Clear Filters
          </button>
        </div>
      )}

      <div className="flex gap-10">
        {/* Desktop Sidebar */}
        <aside className="hidden w-[260px] shrink-0 lg:block">
          <div className="sticky top-[96px] rounded-[8px] border border-[#EAEAE7] bg-white p-5">
            {FilterPanel}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="flex-1">
          {loading ? (
            <div className="grid grid-cols-2 gap-4 md:gap-6 xl:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 rounded-[8px] border border-[#EAEAE7] bg-white px-6 py-20 text-center">
              <h2 className="font-display text-[22px] font-medium text-[#191919]">
                No sneakers match your current filters.
              </h2>
              <p className="max-w-md text-[14px] text-[#858585]">
                Try removing one or more size, colorway, or price constraints to reveal available silhouettes.
              </p>
              <Button onClick={clearFilters}>Clear All Filters</Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 md:gap-6 xl:grid-cols-3">
                {items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pNum) => (
                    <button
                      key={pNum}
                      type="button"
                      onClick={() => updateParam('page', String(pNum))}
                      className={`h-10 w-10 rounded-[4px] border text-[13px] font-medium tabular-nums transition-colors ${
                        pNum === page
                          ? 'border-[#191919] bg-[#222222] text-white'
                          : 'border-[#EAEAE7] bg-white text-[#191919] hover:border-[#191919]'
                      }`}
                    >
                      {pNum}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile / Tablet Filter Drawer */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filter Footwear">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-[#191919]/35"
              onClick={() => setMobileFiltersOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex h-full w-[320px] max-w-[85vw] flex-col bg-white p-6 shadow-xl"
            >
              <div className="mb-5 flex items-center justify-between border-b border-[#EAEAE7] pb-4">
                <h2 className="font-display text-[18px] font-semibold text-[#191919]">Filter Footwear</h2>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="rounded-full p-1.5 hover:bg-[#F3F3F0]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto pr-1">{FilterPanel}</div>
              <div className="mt-4 flex gap-3 border-t border-[#EAEAE7] pt-4">
                <Button variant="outline" fullWidth onClick={clearFilters}>
                  Reset
                </Button>
                <Button fullWidth onClick={() => setMobileFiltersOpen(false)}>
                  Apply ({total})
                </Button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
