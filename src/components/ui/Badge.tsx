import type { ReactNode } from 'react';

interface BadgeProps {
  tone?: 'neutral' | 'accent' | 'dark' | 'success' | 'warning' | 'error';
  children: ReactNode;
  className?: string;
}

const TONE_MAP: Record<NonNullable<BadgeProps['tone']>, string> = {
  neutral: 'bg-[#F3F3F0] text-[#191919]',
  accent: 'bg-[#EEF1EB] text-[#66745B]',
  dark: 'bg-[#222222] text-white',
  success: 'bg-[#EDF3EE] text-[#4A6B4E]',
  warning: 'bg-[#F9F2E7] text-[#B5813B]',
  error: 'bg-[#F9ECEA] text-[#B84A39]',
};

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-[2px] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.1em] ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
