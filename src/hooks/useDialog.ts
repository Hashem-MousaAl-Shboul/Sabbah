import { createContext, useContext } from 'react';

export type ToastType = 'success' | 'error' | 'info';

export type ConfirmIcon = 'logout' | 'warning' | 'reset' | 'delete';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  icon?: ConfirmIcon;
  onConfirm: () => void | Promise<void>;
}

export interface DialogContextValue {
  showToast: (message: string, type?: ToastType) => void;
  showConfirm: (options: ConfirmOptions) => void;
}

export const DialogContext = createContext<DialogContextValue | null>(null);

export function useDialog(): DialogContextValue {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error('useDialog must be used inside DialogProvider');
  }
  return ctx;
}
