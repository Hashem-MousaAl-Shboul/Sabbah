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
    return subscribeRecitationStats(sync);
  }, []);

  return records;
}
