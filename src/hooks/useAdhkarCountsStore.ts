import { createContext, useContext } from 'react';

export interface AdhkarCountsContextValue {
  counts: Record<string, number>;
  getCount: (id: string) => number;
  incrementAdhkarCount: (id: string) => number;
  decrementAdhkarCount: (id: string) => number;
  resetAdhkarCount: (id: string) => void;
  resetAllAdhkarCounts: () => void;
}

export const AdhkarCountsContext = createContext<AdhkarCountsContextValue | null>(null);

export function useAdhkarCountsStore(): AdhkarCountsContextValue {
  const ctx = useContext(AdhkarCountsContext);
  if (!ctx) {
    throw new Error('useAdhkarCountsStore must be used inside AdhkarCountsProvider');
  }
  return ctx;
}
