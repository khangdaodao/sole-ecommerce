import { forwardRef, useId, type InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helper?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, helper, error, className = '', id, ...rest },
  ref
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const descId = `${inputId}-desc`;

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-[12px] font-medium tracking-[0.03em] text-[#191919]">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error || helper ? descId : undefined}
        className={`w-full rounded-[4px] border px-3.5 py-2.5 text-[14px] text-[#191919] placeholder:text-[#858585] transition-colors duration-200 focus:outline-none ${
          error
            ? 'border-[#B84A39] bg-[#F9ECEA] focus:border-[#B84A39]'
            : 'border-[#EAEAE7] bg-white hover:border-[#191919]/40 focus:border-[#66745B]'
        } disabled:cursor-not-allowed disabled:bg-[#F3F3F0] disabled:text-[#858585] ${className}`}
        {...rest}
      />
      {(error || helper) && (
        <p id={descId} className={`text-[12px] ${error ? 'text-[#B84A39]' : 'text-[#858585]'}`}>
          {error || helper}
        </p>
      )}
    </div>
  );
});
