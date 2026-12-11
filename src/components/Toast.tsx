import { Check, AlertCircle, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto z-50 flex flex-col gap-2.5 md:w-96 pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const isError = toast.type === 'error';
          const isSuccess = toast.type === 'success';
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto flex items-center gap-3 px-4 py-3.5 rounded-2xl shadow-lg border text-sm font-medium ${
                isError
                  ? 'bg-[#FFF5F5] border-[#D9383A]/30 text-[#9B1C1E]'
                  : isSuccess
                  ? 'bg-[#1B4332] border-[#1B4332] text-[#FDFBF7]'
                  : 'bg-white border-[#E7DFD1] text-[#1C2520]'
              }`}
            >
              <span className="shrink-0" aria-hidden="true">
                {isError ? (
                  <AlertCircle className="w-4 h-4 text-[#D9383A]" />
                ) : isSuccess ? (
                  <Check className="w-4 h-4 text-[#D4AF37]" />
                ) : (
                  <Info className="w-4 h-4 text-[#1B4332]" />
                )}
              </span>
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Chiudi notifica"
                className={`min-h-[36px] min-w-[36px] -mr-2 flex items-center justify-center rounded-xl transition-colors ${
                  isSuccess
                    ? 'text-[#FDFBF7]/75 hover:text-[#FDFBF7]'
                    : 'text-[#5A645E] hover:text-[#1C2520]'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
