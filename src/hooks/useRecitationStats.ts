import { useEffect, useState } from 'react';
import {
  getRecitationRecords,
  subscribeRecitationStats,
  type DailyRecitationRecord,
} from '@/utils/recitationStats';

export function useRecitationStats(): DailyRecitationRecord[] {
  const [records, setRecords] = useState<DailyRecitationRecord[]>(() =>
    getRecitationRecords()
  );

  useEffect(() => {
    const sync = () => {
      setRecords([...getRecitationRecords()]);
    };
    const unsubscribe = subscribeRecitationStats(sync);
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key === 'recitation_daily_stats_v1') {
        sync();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      unsubscribe();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return records;
}
