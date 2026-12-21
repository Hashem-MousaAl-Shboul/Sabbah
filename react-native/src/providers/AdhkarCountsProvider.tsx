import React, { createContext, useCallback, useContext, useState } from 'react';
import { storage } from '@/utils/storage';

interface AdhkarCountsContextValue {
  counts: Record<string, number>;
  incrementAdhkar: (id: string, target?: number) => void;
  decrementAdhkar: (id: string) => void;
  resetAdhkar: (id: string) => void;
  resetAllAdhkarCounts: () => void;
}

const AdhkarCountsContext = createContext<AdhkarCountsContextValue | null>(null);
const KEY = 'adhkar_counts_v1';

export function AdhkarCountsProvider({ children }: { children: React.ReactNode }) {
  const [counts, setCounts] = useState<Record<string, number>>(() => {
    try {
      const raw = storage.getItem(KEY);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  const persist = (next: Record<string, number>) => {
    setCounts(next);
    storage.setItem(KEY, JSON.stringify(next));
  };

  const incrementAdhkar = useCallback(
    (id: string, target = 1) => {
      const curr = counts[id] ?? 0;
      const nextVal = curr >= target ? target : curr + 1;
      persist({ ...counts, [id]: nextVal });
    },
    [counts]
  );

  const decrementAdhkar = useCallback(
    (id: string) => {
      const curr = counts[id] ?? 0;
      if (curr <= 0) return;
      persist({ ...counts, [id]: curr - 1 });
    },
    [counts]
  );

  const resetAdhkar = useCallback(
    (id: string) => {
      const next = { ...counts };
      delete next[id];
      persist(next);
    },
    [counts]
  );

  const resetAllAdhkarCounts = useCallback(() => {
    persist({});
  }, []);

  return (
    <AdhkarCountsContext.Provider
      value={{ counts, incrementAdhkar, decrementAdhkar, resetAdhkar, resetAllAdhkarCounts }}
    >
      {children}
    </AdhkarCountsContext.Provider>
  );
}

export function useAdhkarCountsStore() {
  const ctx = useContext(AdhkarCountsContext);
  if (!ctx) throw new Error('useAdhkarCountsStore must be used inside AdhkarCountsProvider');
  return ctx;
}
