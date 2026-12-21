import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Check, Info, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';

export function ToastContainer() {
  const { toasts, dismissToast, isCartOpen } = useStore();

  return (
    <div
      className={`pointer-events-none fixed bottom-5 z-[70] flex flex-col gap-2.5 transition-all ${
        isCartOpen ? 'left-5' : 'right-5'
      }`}
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const isError = toast.tone === 'error';
          const isInfo = toast.tone === 'info';
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className={`pointer-events-auto flex items-center gap-3 rounded-[8px] border px-4 py-3 text-[13px] shadow-[0_16px_48px_rgba(25,25,25,0.12)] ${
                isError
                  ? 'border-[#B84A39] bg-[#F9ECEA] text-[#B84A39]'
                  : isInfo
                    ? 'border-[#222222] bg-[#222222] text-white'
                    : 'border-[#66745B] bg-white text-[#4A6B4E]'
              }`}
            >
              {isError ? (
                <AlertCircle className="h-4 w-4 shrink-0" />
              ) : isInfo ? (
                <Info className="h-4 w-4 shrink-0" />
              ) : (
                <Check className="h-4 w-4 shrink-0 text-[#66745B]" />
              )}
              <span>{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="ml-1 rounded p-0.5 opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
