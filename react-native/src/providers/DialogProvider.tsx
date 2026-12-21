import React, { createContext, useCallback, useContext, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

interface DialogContextValue {
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  showConfirm: (opts: {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    destructive?: boolean;
    onConfirm: () => void;
  }) => void;
}

const DialogContext = createContext<DialogContextValue | null>(null);

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      setToast({ message, type });
      setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 2800);
    },
    []
  );

  const showConfirm = useCallback(
    (opts: {
      title: string;
      message: string;
      confirmText?: string;
      cancelText?: string;
      destructive?: boolean;
      onConfirm: () => void;
    }) => {
      Alert.alert(opts.title, opts.message, [
        { text: opts.cancelText || 'إلغاء', style: 'cancel' },
        {
          text: opts.confirmText || 'تأكيد',
          style: opts.destructive ? 'destructive' : 'default',
          onPress: opts.onConfirm,
        },
      ]);
    },
    []
  );

  return (
    <DialogContext.Provider value={{ showToast, showConfirm }}>
      <View style={styles.root}>
        {children}
        {toast && (
          <View
            pointerEvents="none"
            style={[
              styles.toast,
              toast.type === 'error'
                ? styles.toastError
                : toast.type === 'success'
                  ? styles.toastSuccess
                  : styles.toastInfo,
            ]}
          >
            <Text style={styles.toastText}>{toast.message}</Text>
          </View>
        )}
      </View>
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error('useDialog must be used inside DialogProvider');
  return ctx;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  toast: {
    position: 'absolute',
    top: 56,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    maxWidth: '88%',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  toastSuccess: { backgroundColor: '#1B5E46' },
  toastError: { backgroundColor: '#A93226' },
  toastInfo: { backgroundColor: '#1E293B' },
  toastText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600', textAlign: 'center' },
});
