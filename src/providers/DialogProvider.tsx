import React, { useCallback, useRef, useState } from 'react';
import { AlertCircle, BellRing, CheckCircle2, LogOut, RotateCcw, Trash2, X } from 'lucide-react';
import {
  DialogContext,
  type ConfirmOptions,
  type ToastType,
} from '@/hooks/useDialog';

interface ToastState {
  id: number;
  message: string;
  type: ToastType;
}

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
            <div className="flex items-center gap-3 mb-2.5">
              {(confirmState.icon || confirmState.destructive) && (
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                    confirmState.destructive
                      ? 'bg-[#C84F4F]/12 border-[#C84F4F]/30 text-[#C84F4F] dark:text-red-300'
                      : "bg-[#1B4332]/8 border-[#1B4332]/15 text-[#1B4332] dark:bg-white/8 dark:border-white/15 dark:text-[#D4A853] [html[data-theme='golden']_&]:bg-[#F5C451]/15 [html[data-theme='golden']_&]:border-[#F5C451]/35 [html[data-theme='golden']_&]:text-[#F5C451]"
                  }`}
                  aria-hidden="true"
                >
                  {confirmState.icon === 'logout' ? (
                    <LogOut size={18} strokeWidth={2.2} />
                  ) : confirmState.icon === 'reset' ? (
                    <RotateCcw size={18} strokeWidth={2.2} />
                  ) : confirmState.icon === 'delete' ? (
                    <Trash2 size={18} strokeWidth={2.2} />
                  ) : (
                    <AlertCircle size={18} strokeWidth={2.2} />
                  )}
                </div>
              )}
              <h3 className="text-lg font-bold leading-snug">{confirmState.title}</h3>
            </div>
            <p className="text-sm opacity-85 leading-relaxed mb-5">{confirmState.message}</p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl text-sm font-semibold border border-[#D9E1DC] dark:border-[#353B4E] [html[data-theme='golden']_&]:border-[#D4A853]/60 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                {confirmState.cancelText || 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirm()}
                className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-bold text-white transition-opacity hover:opacity-90 cursor-pointer ${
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
