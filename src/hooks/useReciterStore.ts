import { createContext, useContext } from 'react';
import type { ReciterId } from '@/utils/ttsService';

export interface ReciterContextValue {
  selectedReciter: ReciterId;
  setReciter: (reciter: ReciterId) => void;
  availableReciters: { id: ReciterId; name: string }[];
}

export const ReciterContext = createContext<ReciterContextValue | null>(null);

export function useReciterStore(): ReciterContextValue {
  const ctx = useContext(ReciterContext);
  if (!ctx) {
    throw new Error('useReciterStore must be used inside ReciterProvider');
  }
  return ctx;
}
