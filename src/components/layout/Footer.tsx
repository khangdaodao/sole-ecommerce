import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';

const FOOTER_GROUPS = [
  {
    title: 'Company',
    links: [
      { label: 'About Us', to: '/about' },
      { label: 'Contact Us', to: '/contact' },
      { label: 'Collections', to: '/shop' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'FAQ', to: '/faq' },
      { label: 'Size Guide', to: '/size-guide' },
      { label: 'Order Tracking', to: '/track' },
    ],
  },
  {
    title: 'Policies',
    links: [
      { label: 'Shipping Policy', to: '/shipping-policy' },
      { label: 'Return Policy', to: '/return-policy' },
      { label: 'Privacy Policy', to: '/privacy-policy' },
    ],
  },
  {
    title: 'Social',
    links: [
      { label: 'Instagram', to: '/about' },
      { label: 'Journal', to: '/about' },
      { label: 'YouTube', to: '/about' },
    ],
  },
];

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <footer className="bg-[#222222] text-white">
      <div className="mx-auto max-w-[1320px] px-5 py-12 md:px-10 md:py-16">
        <div className="flex flex-col justify-between gap-10 lg:flex-row">
          <div className="max-w-[300px] space-y-3">
            <Link to="/" className="font-display text-[22px] font-semibold tracking-[0.22em] text-white">
              SOLE
            </Link>
            <p className="text-[13px] leading-relaxed text-[#858585]">
              Architectural footwear engineered for quiet, everyday movement. Designed with natural materials and balanced geometry.
            </p>
          </div>

          {/* Desktop columns */}
          <div className="hidden gap-12 sm:grid sm:grid-cols-4">
            {FOOTER_GROUPS.map((group) => (
              <div key={group.title} className="space-y-3">
                <h3 className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#858585]">{group.title}</h3>
                <ul className="space-y-2.5">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        to={link.to}
                        className="text-[13px] text-white/90 transition-colors hover:text-[#9DAE8E]"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Mobile accordion */}
          <div className="divide-y divide-white/10 border-t border-white/10 sm:hidden">
            {FOOTER_GROUPS.map((group, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={group.title} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between text-left text-[12px] font-medium uppercase tracking-[0.1em] text-[#858585]"
                  >
                    {group.title}
                    <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <ul className="mt-3 space-y-2 pb-1">
                      {group.links.map((link) => (
                        <li key={link.label}>
                          <Link to={link.to} className="text-[13px] text-white/90">
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-[12px] text-[#858585] sm:flex-row sm:items-center">
          <p>© {CURRENT_YEAR} SOLE Footwear Studio. All rights reserved.</p>
          <p>USD ($) · Minimalist Sneaker E-Commerce</p>
        </div>
      </div>
    </footer>
  );
}
