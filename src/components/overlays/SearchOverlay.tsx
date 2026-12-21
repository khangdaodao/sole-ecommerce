import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { api } from '../../lib/api.ts';
import type { Product } from '../../types/store.ts';

const TRENDING_TERMS = ['Stride 01', 'Atelier Low', 'Pure Chalk', 'Trail', 'Obsidian'];

export function SearchOverlay() {
  const { isSearchOpen, setIsSearchOpen } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loadedQuery, setLoadedQuery] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const loading = isSearchOpen && loadedQuery !== query;

  useEffect(() => {
    if (isSearchOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const res = await api.listProducts({ q: query, limit: 4 });
        if (active) {
          setResults(res.items);
          setLoadedQuery(query);
        }
      } catch {
        if (active) setLoadedQuery(query);
      }
    }, 160);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isSearchOpen, setIsSearchOpen]);

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Search SOLE Catalog">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#191919]/30 backdrop-blur-[2px]"
            onClick={() => setIsSearchOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 border-b border-[#EAEAE7] bg-white px-5 py-7 shadow-[0_16px_48px_rgba(25,25,25,0.12)] md:px-10"
          >
            <div className="mx-auto max-w-[1320px] space-y-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setIsSearchOpen(false);
                  navigate(`/shop?q=${encodeURIComponent(query)}`);
                }}
                className="flex items-center gap-3"
              >
                <div className="flex flex-1 items-center gap-3 rounded-[4px] border border-[#66745B] bg-[#FAFAF8] px-4 py-3">
                  <Search className="h-4 w-4 text-[#858585]" />
                  <input
                    ref={inputRef}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search sneakers, silhouettes, colorways..."
                    className="w-full bg-transparent text-[15px] text-[#191919] placeholder:text-[#858585] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  aria-label="Close search overlay"
                  className="rounded-full p-2 text-[#858585] hover:bg-[#F3F3F0] hover:text-[#191919]"
                >
                  <X className="h-5 w-5" />
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <span className="uppercase tracking-[0.1em] text-[#858585]">Trending:</span>
                {TRENDING_TERMS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-full border border-[#EAEAE7] bg-[#FAFAF8] px-3 py-1 text-[#191919] transition-colors hover:border-[#191919]"
                  >
                    {term}
                  </button>
                ))}
              </div>

              {loading ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-20 rounded-[8px] skeleton-shimmer" />
                  ))}
                </div>
              ) : results.length === 0 ? (
                <p className="py-4 text-[14px] text-[#858585]">No silhouettes matched &ldquo;{query}&rdquo;.</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {results.map((item) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.slug}`}
                      onClick={() => setIsSearchOpen(false)}
                      className="flex items-center gap-3.5 rounded-[8px] border border-[#EAEAE7] bg-[#FAFAF8] p-3 transition-colors hover:border-[#191919]"
                    >
                      <img
                        src={item.colorways[0].images[0]}
                        alt={item.name}
                        className="h-16 w-16 rounded-[4px] bg-[#F3F3F0] object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-[#191919]">{item.name}</p>
                        <p className="text-[12px] text-[#858585]">{item.category}</p>
                        <p className="tabular-nums text-[13px] font-medium text-[#191919]">${item.price}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
