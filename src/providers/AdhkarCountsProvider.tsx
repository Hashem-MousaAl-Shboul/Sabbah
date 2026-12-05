import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdhkarCountsContext,
  type AdhkarCountsContextValue,
} from '@/hooks/useAdhkarCountsStore';
import { storage } from '@/utils/storage';
import { getLocalDateKey } from '@/utils/notificationService';

const ADHKAR_COUNTS_KEY = 'adhkar_counts_data';

interface AdhkarCountsStorage {
  date: string;
  counts: Record<string, number>;
}

function getTodayDateString(): string {
  return getLocalDateKey(new Date());
}

function loadTodayCounts(): Record<string, number> {
  const raw = storage.getItem(ADHKAR_COUNTS_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as AdhkarCountsStorage;
    if (parsed.date === getTodayDateString() && parsed.counts) {
      return parsed.counts;
    }
    return {};
  } catch {
    return {};
  }
}

export function AdhkarCountsProvider({ children }: { children: React.ReactNode }) {
  const [counts, setCounts] = useState<Record<string, number>>(() => loadTodayCounts());
  const countsRef = useRef(counts);
  countsRef.current = counts;

  useEffect(() => {
    const persist = () => {
      const payload: AdhkarCountsStorage = {
        date: getTodayDateString(),
        counts: countsRef.current,
      };
      storage.setItem(ADHKAR_COUNTS_KEY, JSON.stringify(payload));
    };

    const timer = window.setTimeout(persist, 180);
    return () => {
      window.clearTimeout(timer);
      persist();
    };
  }, [counts]);

  const getCount = useCallback((id: string) => counts[id] || 0, [counts]);

  const incrementAdhkarCount = useCallback((id: string): number => {
    const next = (countsRef.current[id] || 0) + 1;
    setCounts((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    return next;
  }, []);

  const decrementAdhkarCount = useCallback((id: string): number => {
    const next = Math.max(0, (countsRef.current[id] || 0) - 1);
    setCounts((prev) => ({ ...prev, [id]: Math.max(0, (prev[id] || 0) - 1) }));
    return next;
  }, []);

  const resetAdhkarCount = useCallback((id: string) => {
    setCounts((prev) => ({ ...prev, [id]: 0 }));
  }, []);

  const resetAllAdhkarCounts = useCallback(() => {
    setCounts({});
  }, []);

  const value = useMemo<AdhkarCountsContextValue>(
    () => ({
      counts,
      getCount,
      incrementAdhkarCount,
      decrementAdhkarCount,
      resetAdhkarCount,
      resetAllAdhkarCounts,
    }),
    [
      counts,
      getCount,
      incrementAdhkarCount,
      decrementAdhkarCount,
      resetAdhkarCount,
      resetAllAdhkarCounts,
    ]
  );

  return (
    <AdhkarCountsContext.Provider value={value}>{children}</AdhkarCountsContext.Provider>
  );
}
