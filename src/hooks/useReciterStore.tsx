import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { RECITER_NAMES, ttsService, type ReciterId } from '@/utils/ttsService';
import { storage } from '@/utils/storage';

const RECITER_STORAGE_KEY = 'selected_reciter';

interface ReciterContextValue {
  selectedReciter: ReciterId;
  setReciter: (reciter: ReciterId) => void;
  availableReciters: { id: ReciterId; name: string }[];
}

const ReciterContext = createContext<ReciterContextValue | null>(null);

export function ReciterProvider({ children }: { children: React.ReactNode }) {
  const [selectedReciter, setSelectedReciter] = useState<ReciterId>(() => {
    const saved = storage.getItem(RECITER_STORAGE_KEY);
    if (saved && saved in RECITER_NAMES) {
      ttsService.setReciter(saved as ReciterId);
      return saved as ReciterId;
    }
    return 'alafasy';
  });

  useEffect(() => {
    ttsService.setReciter(selectedReciter);
    storage.setItem(RECITER_STORAGE_KEY, selectedReciter);
  }, [selectedReciter]);

  const setReciter = useCallback((reciter: ReciterId) => {
    setSelectedReciter(reciter);
  }, []);

  return (
    <ReciterContext.Provider
      value={{
        selectedReciter,
        setReciter,
        availableReciters: ttsService.getAvailableReciters(),
      }}
    >
      {children}
    </ReciterContext.Provider>
  );
}

export function useReciterStore(): ReciterContextValue {
  const ctx = useContext(ReciterContext);
  if (!ctx) {
    throw new Error('useReciterStore must be used inside ReciterProvider');
  }
  return ctx;
}
