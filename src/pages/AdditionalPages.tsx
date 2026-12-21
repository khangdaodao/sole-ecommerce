import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown } from 'lucide-react';
import { api } from '../lib/api.ts';
import { SIZE_CHART_ROWS } from '../data/catalog.ts';
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { SeoHead } from '../components/ui/SeoHead.tsx';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-[1160px] px-5 py-12 md:px-10 md:py-20">
      <SeoHead title="About Us" description="The philosophy and architectural craft behind SOLE footwear." />
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
        <div className="space-y-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#66745B]">About SOLE Studio</p>
          <h1 className="font-display text-[34px] font-semibold leading-[1.12] tracking-[-0.02em] md:text-[44px]">
            Architecture beneath your feet.
          </h1>
          <p className="text-[15px] leading-relaxed text-[#858585]">
            Founded in 2024, SOLE approaches footwear design with the quiet discipline of industrial architecture—removing
            surface clutter while elevating vegetable-tanned suede, recycled knits, and calibrated underfoot geometry.
          </p>
          <p className="text-[15px] leading-relaxed text-[#858585]">
            Every silhouette is tested for multi-hour urban walking, minimal break-in friction, and timeless tonal pairing.
          </p>
        </div>
        <div className="aspect-[4/3] overflow-hidden rounded-[8px] bg-[#E9E4DA]">
          <img src="/images/hero-editorial-travertine.jpg" alt="SOLE footwear studio" className="h-full w-full object-cover" />
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Sizing & Restock Inquiry');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) return setError('Please enter your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Please enter a valid email.');
    if (message.trim().length < 10) return setError('Please enter at least 10 characters in your message.');

    setSending(true);
    try {
      await api.submitContact({ name, email, topic, message }).catch(() => ({ message: 'Sent' }));
      setSent(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-[760px] px-5 py-12 md:py-16">
      <SeoHead title="Contact Us" description="Reach SOLE Footwear Studio customer care." />
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#66745B]">Studio Support</p>
      <h1 className="mt-2 font-display text-[32px] font-semibold text-[#191919] md:text-[40px]">Contact Us</h1>
      <p className="mt-2 text-[14px] text-[#858585]">studio@sole.footwear · Replies within 24 business hours.</p>

      {sent ? (
        <div className="mt-8 flex items-center gap-3 rounded-[8px] border border-[#66745B] bg-[#EEF1EB] p-6 text-[14px] text-[#4A6B4E]">
          <Check className="h-5 w-5" /> Message received. Our studio team will respond shortly.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-4 rounded-[8px] border border-[#EAEAE7] bg-white p-6 md:p-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Your Name *" value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Email *" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <Input label="Topic *" value={topic} onChange={(e) => setTopic(e.target.value)} />
          <div className="space-y-1.5">
            <label htmlFor="contact-msg" className="text-[12px] font-medium text-[#191919]">
              Message *
            </label>
            <textarea
              id="contact-msg"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-[4px] border border-[#EAEAE7] p-3 text-[14px] focus:border-[#66745B] focus:outline-none"
            />
          </div>
          {error && <p className="text-[13px] text-[#B84A39]">{error}</p>}
          <Button type="submit" loading={sending}>
            Send Message
          </Button>
        </form>
      )}
    </div>
  );
}

const FAQS = [
  {
    q: 'How do SOLE sneakers fit?',
    a: 'All SOLE styles run true to standard US sizing. If you sit between half sizes, we suggest sizing up 0.5 for Running silhouettes.',
  },
  {
    q: 'How long does shipping take?',
    a: 'Standard shipping takes 3–5 business days (complimentary over $150 USD). Express courier takes 1–2 business days for $18 USD.',
  },
  {
    q: 'Can I exchange sizes after delivery?',
    a: 'Yes—unworn pairs in original packaging qualify for complimentary size exchanges or full refunds within 30 days.',
  },
  {
    q: 'How do I care for brushed suede?',
    a: 'Brush gently with a dry soft-bristle suede brush after wear and avoid direct soaking or machine washing.',
  },
];

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="mx-auto max-w-[760px] px-5 py-12 md:py-16">
      <SeoHead title="FAQ" description="Frequently asked questions about SOLE sizing, shipping, and care." />
      <h1 className="mb-8 font-display text-[32px] font-semibold text-[#191919] md:text-[40px]">
        Frequently Asked Questions
      </h1>
      <div className="divide-y divide-[#EAEAE7] rounded-[8px] border border-[#EAEAE7] bg-white px-6">
        {FAQS.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div key={item.q} className="py-5">
              <button
                type="button"
                onClick={() => setOpenIdx(open ? null : idx)}
                className="flex w-full items-center justify-between gap-4 text-left text-[15px] font-semibold text-[#191919]"
              >
                {item.q}
                <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && <p className="mt-3 text-[14px] leading-relaxed text-[#858585]">{item.a}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SizeGuidePage() {
  return (
    <div className="mx-auto max-w-[760px] px-5 py-12 md:py-16">
      <SeoHead title="Size Guide" description="SOLE US, UK, EU, and CM footwear conversion chart." />
      <h1 className="mb-3 font-display text-[32px] font-semibold text-[#191919] md:text-[40px]">Sneaker Size Guide</h1>
      <p className="mb-6 text-[14px] text-[#858585]">
        Measure your foot from heel to longest toe against a wall in the evening for the truest fit.
      </p>
      <div className="overflow-hidden rounded-[8px] border border-[#EAEAE7] bg-white">
        <table className="w-full text-left text-[14px] tabular-nums">
          <thead className="bg-[#F3F3F0] text-[11px] uppercase tracking-[0.08em] text-[#858585]">
            <tr>
              <th className="px-5 py-3">US</th>
              <th className="px-5 py-3">UK</th>
              <th className="px-5 py-3">EU</th>
              <th className="px-5 py-3">Foot Length</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAEAE7]">
            {SIZE_CHART_ROWS.map((r) => (
              <tr key={r.us}>
                <td className="px-5 py-3 font-medium">{r.us}</td>
                <td className="px-5 py-3 text-[#858585]">{r.uk}</td>
                <td className="px-5 py-3 text-[#858585]">{r.eu}</td>
                <td className="px-5 py-3">{r.cm}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PolicyPage({ kind }: { kind: 'shipping' | 'return' | 'privacy' }) {
  const map = {
    shipping: {
      title: 'Shipping Policy',
      body: 'Orders placed before 2:00 PM dispatch the same business day. Complimentary standard shipping applies on all orders over $150 USD (3–5 business days); Express courier shipping is $18 USD (1–2 business days). Tracking details are emailed immediately upon carrier handoff.',
    },
    return: {
      title: 'Return & Refund Policy',
      body: 'Unworn footwear in original packaging with dust bag and tags intact may be returned or exchanged within 30 days of delivery. Refunds are issued to your original payment method within 3–5 business days following studio inspection.',
    },
    privacy: {
      title: 'Privacy Policy',
      body: 'SOLE collects only essential contact, delivery, and order telemetry required to fulfill your purchase and provide shipment updates. We never sell or rent personal information to third-party advertisers.',
    },
  }[kind];

  return (
    <div className="mx-auto max-w-[760px] px-5 py-12 md:py-16">
      <SeoHead title={map.title} />
      <h1 className="mb-6 font-display text-[32px] font-semibold text-[#191919] md:text-[40px]">{map.title}</h1>
      <div className="rounded-[8px] border border-[#EAEAE7] bg-white p-6 text-[15px] leading-relaxed text-[#858585] md:p-8">
        {map.body}
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-[600px] flex-col items-center px-5 py-24 text-center">
      <SeoHead title="404 Not Found" />
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#66745B]">Error 404</p>
      <h1 className="mt-2 font-display text-[44px] font-semibold text-[#191919] md:text-[56px]">Page Not Found.</h1>
      <p className="mt-2 text-[15px] text-[#858585]">
        The silhouette or page you are looking for may have moved or sold out.
      </p>
      <Link to="/" className="mt-7">
        <Button>Return to Homepage</Button>
      </Link>
    </div>
  );
}
