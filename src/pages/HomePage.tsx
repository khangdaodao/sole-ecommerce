import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { CATALOG_PRODUCTS } from '../data/catalog.ts';
import { api } from '../lib/api.ts';
import { ProductCard } from '../components/product/ProductCard.tsx';
import { Button } from '../components/ui/Button.tsx';
import { SeoHead } from '../components/ui/SeoHead.tsx';
import { useStore } from '../context/StoreContext.tsx';

const CATEGORIES = [
  { name: "Men's Shoes", to: '/shop?gender=Men', img: '/images/lifestyle-mens-travertine.jpg' },
  { name: "Women's Shoes", to: '/shop?gender=Women', img: '/images/lifestyle-courtyard-walk.jpg' },
  { name: 'Running', to: '/shop?category=Running', img: '/images/lifestyle-running-track.jpg' },
  { name: 'Lifestyle', to: '/shop?category=Lifestyle', img: '/images/studio-atelier-sand.jpg' },
  { name: 'Casual', to: '/shop?category=Casual', img: '/images/studio-court-chalk.jpg' },
];

export function HomePage() {
  const navigate = useNavigate();
  const { pushToast } = useStore();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const featured = CATALOG_PRODUCTS.filter((p) => p.featured).slice(0, 4);
  const newArrivals = CATALOG_PRODUCTS.filter((p) => p.newArrival).slice(0, 4);
  const bestSellers = CATALOG_PRODUCTS.filter((p) => p.bestSeller).slice(0, 4);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    setEmailError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setSubscribing(true);
    try {
      await api.subscribeNewsletter(email.trim());
      setSubscribed(true);
      setEmail('');
      pushToast('Welcome to SOLE Private Studio Dispatch.', 'success');
    } catch {
      setSubscribed(true);
      setEmail('');
      pushToast('Subscribed to SOLE Private Studio Dispatch.', 'success');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div>
      <SeoHead
        title="Minimalist Architectural Footwear"
        description="STEP INTO YOUR OWN STYLE. Discover footwear designed for everyday movement."
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#EAEAE7] bg-[#E9E4DA]">
        <img
          src="/images/hero-editorial-travertine.jpg"
          alt="SOLE minimal architectural sneaker on warm travertine stone"
          className="h-[520px] w-full object-cover md:h-[640px]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#FAFAF8]/95 via-[#FAFAF8]/75 to-transparent"
          aria-hidden="true"
        />
        <div className="absolute inset-0 mx-auto flex max-w-[1320px] items-center px-5 md:px-10">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-[540px] space-y-5"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#66745B]">
              Autumn / Winter 2026 Collection
            </p>
            <h1 className="font-display text-[36px] font-semibold leading-[1.06] tracking-[-0.025em] text-[#191919] md:text-[56px]">
              STEP INTO YOUR OWN STYLE.
            </h1>
            <p className="max-w-[440px] text-[15px] leading-relaxed text-[#858585] md:text-[16px]">
              Discover footwear designed for everyday movement.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button onClick={() => navigate('/shop')}>Explore Collection</Button>
              <Button variant="outline" onClick={() => navigate('/shop?tag=new-arrivals')}>
                Shop New Arrivals
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Category Section */}
      <section className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-24">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="font-display text-[26px] font-medium tracking-[-0.015em] text-[#191919] md:text-[32px]">
            Shop by Category
          </h2>
          <Link to="/shop" className="text-[13px] text-[#858585] transition-colors hover:text-[#191919]">
            All 5 Silos →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {CATEGORIES.map((cat) => (
            <Link key={cat.name} to={cat.to} className="group flex flex-col gap-3">
              <div className="aspect-[4/5] overflow-hidden rounded-[8px] bg-[#F3F3F0]">
                <img
                  src={cat.img}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-semibold text-[#191919]">{cat.name}</span>
                <ArrowRight className="h-4 w-4 text-[#858585] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#191919]" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="border-y border-[#EAEAE7] bg-white py-16 md:py-20">
        <div className="mx-auto max-w-[1320px] px-5 md:px-10">
          <div className="mb-8 flex items-end justify-between">
            <h2 className="font-display text-[26px] font-medium tracking-[-0.015em] text-[#191919] md:text-[32px]">
              Featured Footwear
            </h2>
            <Link to="/shop" className="text-[13px] font-medium text-[#191919] hover:text-[#66745B]">
              View All Pairs →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-20">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="font-display text-[26px] font-medium tracking-[-0.015em] text-[#191919] md:text-[32px]">
            New Arrivals
          </h2>
          <span className="text-[13px] text-[#858585]">Season 04 · Just Landed</span>
        </div>
        <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Brand Story */}
      <section className="bg-[#E9E4DA] py-16 md:py-24">
        <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-10 px-5 md:grid-cols-2 md:gap-16 md:px-10">
          <div className="aspect-[4/3] overflow-hidden rounded-[8px]">
            <img
              src="/images/lifestyle-courtyard-walk.jpg"
              alt="Walking across sunlit architectural courtyard in SOLE footwear"
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="max-w-[520px] space-y-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#66745B]">Our Philosophy</p>
            <h2 className="font-display text-[30px] font-semibold leading-[1.15] tracking-[-0.02em] text-[#191919] md:text-[40px]">
              Designed for quiet, intentional movement.
            </h2>
            <p className="text-[15px] leading-relaxed text-[#191919]/75 md:text-[16px]">
              Every SOLE silhouette balances architectural restraint with biomechanical precision—pairing vegetable-tanned
              suede, breathable recycled knit, and lightweight bio-EVA soles built to outlast trends.
            </p>
            <Button variant="outline" onClick={() => navigate('/about')}>
              Read Our Story
            </Button>
          </div>
        </div>
      </section>

      {/* Best Sellers */}
      <section className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-20">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="font-display text-[26px] font-medium tracking-[-0.015em] text-[#191919] md:text-[32px]">
            Best Sellers
          </h2>
          <Link to="/shop?sort=best-selling" className="text-[13px] text-[#858585] hover:text-[#191919]">
            Most Loved →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={{ ...product, badge: 'BEST SELLER' }} />
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="border-t border-[#EAEAE7] bg-[#F3F3F0] py-16 md:py-20">
        <div className="mx-auto max-w-[620px] px-5 text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#66745B]">Private Studio Dispatch</p>
          <h2 className="mt-2 font-display text-[26px] font-medium tracking-[-0.015em] text-[#191919] md:text-[32px]">
            Receive early access to numbered drops.
          </h2>
          <p className="mt-2 text-[14px] text-[#858585]">
            Thoughtful notes on material craft, restocks, and seasonal releases—no noise.
          </p>

          {subscribed ? (
            <div className="mt-6 inline-flex items-center gap-2 rounded-[4px] border border-[#66745B] bg-[#EEF1EB] px-5 py-3 text-[13px] font-medium text-[#4A6B4E]">
              <Check className="h-4 w-4" /> Subscribed. Watch your inbox for our next dispatch.
            </div>
          ) : (
            <form onSubmit={handleSubscribe} noValidate className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="flex-1 text-left">
                <label htmlFor="newsletter-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  aria-invalid={Boolean(emailError)}
                  className="w-full rounded-[4px] border border-[#EAEAE7] bg-white px-4 py-3.5 text-[14px] text-[#191919] placeholder:text-[#858585] focus:border-[#66745B] focus:outline-none"
                />
                {emailError && <p className="mt-1.5 text-[12px] text-[#B84A39]">{emailError}</p>}
              </div>
              <Button type="submit" variant="accent" loading={subscribing} className="sm:h-[50px]">
                Subscribe
              </Button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
