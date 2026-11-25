import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertCircle, BellRing, CheckCircle2, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface ToastState {
  id: number;
  message: string;
  type: ToastType;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
}

interface DialogContextValue {
  showToast: (message: string, type?: ToastType) => void;
  showConfirm: (options: ConfirmOptions) => void;
}

const DialogContext = createContext<DialogContextValue | null>(null);

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    const id = Date.now();
    setToast({ id, message, type });
    timerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  const showConfirm = useCallback((options: ConfirmOptions) => {
    setConfirmState(options);
  }, []);

  const handleConfirm = async () => {
    const fn = confirmState?.onConfirm;
    setConfirmState(null);
    if (fn) {
      await fn();
    }
  };

  return (
    <DialogContext.Provider value={{ showToast, showConfirm }}>
      {children}

      {/* Non-blocking Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-32px)] max-w-[420px] pointer-events-auto"
        >
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border backdrop-blur-md text-sm font-medium transition-all ${
              toast.type === 'success'
                ? "bg-[#1B4332]/95 text-white border-[#D4A853]/45 [html[data-theme='golden']_&]:bg-[#1A160C]/98 [html[data-theme='golden']_&]:text-[#FFF7DF] [html[data-theme='golden']_&]:border-[#F5C451]"
                : toast.type === 'error'
                  ? 'bg-[#7A2222]/95 text-white border-red-300/35'
                  : "bg-[#232838]/95 text-white border-[#D4A853]/35 [html[data-theme='golden']_&]:bg-[#1A160C]/98 [html[data-theme='golden']_&]:text-[#FFF7DF] [html[data-theme='golden']_&]:border-[#F5C451]"
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2
                size={18}
                strokeWidth={2.2}
                className="text-[#D4A853] [html[data-theme='golden']_&]:text-[#FFD166] shrink-0"
              />
            ) : toast.type === 'error' ? (
              <AlertCircle size={18} strokeWidth={2.2} className="text-red-300 shrink-0" />
            ) : (
              <BellRing
                size={18}
                strokeWidth={2.2}
                className="text-[#D4A853] [html[data-theme='golden']_&]:text-[#FFD166] shrink-0"
              />
            )}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="w-8 h-8 rounded-xl flex items-center justify-center opacity-80 hover:opacity-100 hover:bg-white/10 transition-all cursor-pointer shrink-0"
              aria-label="Close notification"
            >
              <X size={16} strokeWidth={2.1} />
            </button>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {confirmState && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-[360px] rounded-2xl border shadow-2xl p-5 bg-[#FFFFFF] dark:bg-[#232838] text-[#173B2D] dark:text-white border-[#D9E1DC] dark:border-[#353B4E] [html[data-theme='golden']_&]:bg-[#1A160C] [html[data-theme='golden']_&]:text-[#FFF7DF] [html[data-theme='golden']_&]:border-[#D4A853]"
          >
            <h3 className="text-lg font-bold mb-2">{confirmState.title}</h3>
            <p className="text-sm opacity-85 leading-relaxed mb-5">{confirmState.message}</p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold border border-[#D9E1DC] dark:border-[#353B4E] [html[data-theme='golden']_&]:border-[#D4A853]/60 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                {confirmState.cancelText || 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirm()}
                className={`px-4 py-2 rounded-xl text-sm font-bold text-white transition-opacity hover:opacity-90 cursor-pointer ${
                  confirmState.destructive
                    ? 'bg-[#C84F4F]'
                    : 'bg-[#1B4332] [html[data-theme="golden"]_&]:bg-[#F5C451] [html[data-theme="golden"]_&]:text-[#0B0A07]'
                }`}
              >
                {confirmState.confirmText || 'تأكيد'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DialogContext.Provider>
  );
}

export function useDialog(): DialogContextValue {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error('useDialog must be used inside DialogProvider');
  }
  return ctx;
}
