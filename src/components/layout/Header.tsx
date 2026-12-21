import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Men', to: '/shop?gender=Men' },
  { label: 'Women', to: '/shop?gender=Women' },
  { label: 'Collections', to: '/shop' },
  { label: 'New Arrivals', to: '/shop?tag=new-arrivals' },
];

export function Header() {
  const { cartCount, wishlistIds, setIsCartOpen, setIsSearchOpen, user } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b border-[#EAEAE7] transition-all duration-200 ${
          scrolled ? 'bg-white/95 backdrop-blur-md shadow-[0_4px_16px_rgba(25,25,25,0.05)]' : 'bg-[#FAFAF8]/95 backdrop-blur-sm'
        }`}
      >
        <div className="mx-auto flex h-[60px] md:h-[72px] max-w-[1320px] items-center justify-between px-5 md:px-10">
          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="rounded-[4px] p-1.5 text-[#191919] hover:bg-[#F3F3F0] lg:hidden"
          >
            <Menu className="h-5 w-5 stroke-[1.6]" />
          </button>

          {/* Logo */}
          <Link
            to="/"
            className="font-display text-[20px] md:text-[22px] font-semibold tracking-[0.22em] text-[#191919] transition-opacity hover:opacity-75"
          >
            SOLE
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Main navigation" className="hidden items-center gap-8 lg:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-[13px] tracking-[0.02em] transition-colors duration-150 ${
                    isActive ? 'font-medium text-[#191919]' : 'text-[#858585] hover:text-[#191919]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {user?.role === 'admin' && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-[0.08em] transition-colors ${
                    isActive
                      ? 'border-[#191919] bg-[#191919] text-white'
                      : 'border-[#66745B]/50 bg-[#EEF1EB] text-[#4A6B4E] hover:border-[#66745B]'
                  }`
                }
              >
                Admin
              </NavLink>
            )}
          </nav>

          {/* Right Icon Actions */}
          <div className="flex items-center gap-3 md:gap-5">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Open search"
              className="rounded-full p-1.5 text-[#191919] transition-colors hover:bg-[#F3F3F0]"
            >
              <Search className="h-[19px] w-[19px] stroke-[1.6]" />
            </button>

            <Link
              to="/account?tab=wishlist"
              aria-label={`Wishlist (${wishlistIds.length} items)`}
              className="relative hidden rounded-full p-1.5 text-[#191919] transition-colors hover:bg-[#F3F3F0] sm:inline-flex"
            >
              <Heart className="h-[19px] w-[19px] stroke-[1.6]" />
              {wishlistIds.length > 0 && (
                <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-[#66745B]" aria-hidden="true" />
              )}
            </Link>

            <Link
              to={user ? '/account' : '/auth'}
              aria-label={user ? 'User account' : 'Sign in'}
              className="hidden rounded-full p-1.5 text-[#191919] transition-colors hover:bg-[#F3F3F0] sm:inline-flex"
            >
              <User className="h-[19px] w-[19px] stroke-[1.6]" />
            </Link>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={`Open shopping bag (${cartCount} items)`}
              className="inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-[#191919] transition-colors hover:bg-[#F3F3F0]"
            >
              <ShoppingBag className="h-[19px] w-[19px] stroke-[1.6]" />
              <span className="tabular-nums text-[12px] font-medium">({cartCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-[#191919]/35"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex h-full w-[310px] max-w-[85vw] flex-col justify-between bg-[#FAFAF8] p-6 shadow-xl"
            >
              <div>
                <div className="mb-8 flex items-center justify-between border-b border-[#EAEAE7] pb-4">
                  <span className="font-display text-[18px] font-semibold tracking-[0.22em]">SOLE</span>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close mobile menu"
                    className="rounded-full p-1.5 hover:bg-[#F3F3F0]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="flex flex-col gap-4">
                  {NAV_ITEMS.map((item) => (
                    <Link
                      key={item.label}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className="border-b border-[#EAEAE7]/70 pb-3 text-[16px] font-medium text-[#191919]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
              </div>
              <div className="flex flex-col gap-3 border-t border-[#EAEAE7] pt-5 text-[14px]">
                <Link
                  to="/account?tab=wishlist"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 text-[#191919]"
                >
                  <Heart className="h-4 w-4" /> Wishlist ({wishlistIds.length})
                </Link>
                <Link
                  to={user ? '/account' : '/auth'}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 text-[#191919]"
                >
                  <User className="h-4 w-4" /> {user ? user.fullName : 'Sign In / Register'}
                </Link>
                <Link
                  to="/track"
                  onClick={() => setMobileOpen(false)}
                  className="text-[13px] text-[#66745B]"
                >
                  Track an Order →
                </Link>
                {user?.role === 'admin' && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-[4px] bg-[#191919] px-3 py-2 text-center text-[12px] font-medium uppercase tracking-[0.08em] text-white"
                  >
                    Admin Dashboard
                  </Link>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
