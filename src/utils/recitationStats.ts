import { getLocalDateKey } from '@/utils/notificationService';
import { storage } from '@/utils/storage';

export const RECITATION_STATS_KEY = 'recitation_daily_stats_v1';
const MAX_DAYS_RETAINED = 90;

export interface DailyRecitationRecord {
  date: string;
  versesRead: number;
  listeningSeconds: number;
  verseKeys: string[];
}

export interface RecitationChartPoint {
  date: string;
  label: string;
  fullDateLabel: string;
  versesRead: number;
  listeningSeconds: number;
  listeningMinutes: number;
}

export interface RecitationSummary {
  totalVerses: number;
  totalListeningSeconds: number;
  activeDays: number;
  avgVersesPerDay: number;
  avgListeningSecondsPerDay: number;
  peakVersesDay: RecitationChartPoint | null;
  peakListeningDay: RecitationChartPoint | null;
}

const listeners = new Set<() => void>();
let cachedRecords: DailyRecitationRecord[] | null = null;

function notify(): void {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // Ignore subscriber errors
    }
  });
}

function getCutoffDateKey(referenceDate: Date = new Date()): string {
  const cutoff = new Date(referenceDate);
  cutoff.setDate(cutoff.getDate() - (MAX_DAYS_RETAINED - 1));
  return getLocalDateKey(cutoff);
}

function sanitizeRecord(raw: unknown): DailyRecitationRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
    return null;
  }

  const verseKeys = Array.isArray(item.verseKeys)
    ? Array.from(
        new Set(
          item.verseKeys.filter(
            (k): k is string => typeof k === 'string' && /^\d+:\d+$/.test(k)
          )
        )
      )
    : [];

  const rawVerses =
    typeof item.versesRead === 'number' && Number.isFinite(item.versesRead)
      ? Math.max(0, Math.floor(item.versesRead))
      : 0;

  const rawSeconds =
    typeof item.listeningSeconds === 'number' && Number.isFinite(item.listeningSeconds)
      ? Math.max(0, Math.round(item.listeningSeconds * 100) / 100)
      : 0;

  return {
    date: item.date,
    versesRead: Math.max(rawVerses, verseKeys.length),
    listeningSeconds: rawSeconds,
    verseKeys,
  };
}

function loadRecords(): DailyRecitationRecord[] {
  if (cachedRecords !== null) {
    return cachedRecords;
  }

  const raw = storage.getItem(RECITATION_STATS_KEY);
  if (!raw) {
    cachedRecords = [];
    return cachedRecords;
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    const list = Array.isArray(parsed) ? parsed : [];
    const cutoff = getCutoffDateKey();
    cachedRecords = list
      .map(sanitizeRecord)
      .filter((r): r is DailyRecitationRecord => r !== null && r.date >= cutoff)
      .sort((a, b) => a.date.localeCompare(b.date));
    return cachedRecords;
  } catch {
    cachedRecords = [];
    return cachedRecords;
  }
}

function persistRecords(records: DailyRecitationRecord[]): void {
  const cutoff = getCutoffDateKey();
  const pruned = records
    .filter((r) => r.date >= cutoff && (r.versesRead > 0 || r.listeningSeconds > 0))
    .sort((a, b) => a.date.localeCompare(b.date));
  cachedRecords = pruned;
  storage.setItem(RECITATION_STATS_KEY, JSON.stringify(pruned));
  notify();
}

function ensureTodayRecord(
  records: DailyRecitationRecord[],
  dateKey: string
): { next: DailyRecitationRecord[]; record: DailyRecitationRecord } {
  const next = records.map((r) => ({ ...r, verseKeys: [...r.verseKeys] }));
  let record = next.find((r) => r.date === dateKey);
  if (!record) {
    record = {
      date: dateKey,
      versesRead: 0,
      listeningSeconds: 0,
      verseKeys: [],
    };
    next.push(record);
  }
  return { next, record };
}

export function getRecitationRecords(): DailyRecitationRecord[] {
  return loadRecords();
}

export function recordVersesRead(ayahKeys: string[], date: Date = new Date()): void {
  const validKeys = Array.from(
    new Set(ayahKeys.filter((k) => /^\d+:\d+$/.test(k)))
  );
  if (validKeys.length === 0) return;

  const dateKey = getLocalDateKey(date);
  const { next, record } = ensureTodayRecord(loadRecords(), dateKey);
  const existing = new Set(record.verseKeys);
  let addedCount = 0;

  for (const key of validKeys) {
    if (!existing.has(key)) {
      existing.add(key);
      record.verseKeys.push(key);
      addedCount += 1;
    }
  }

  if (addedCount === 0) return;

  record.versesRead = Math.max(record.versesRead + addedCount, record.verseKeys.length);
  persistRecords(next);
}

export function recordListeningSeconds(seconds: number, date: Date = new Date()): void {
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  const clamped = Math.min(seconds, 600);
  const dateKey = getLocalDateKey(date);
  const { next, record } = ensureTodayRecord(loadRecords(), dateKey);
  record.listeningSeconds = Math.round((record.listeningSeconds + clamped) * 100) / 100;
  persistRecords(next);
}

export function resetRecitationStats(): void {
  cachedRecords = [];
  storage.removeItem(RECITATION_STATS_KEY);
  notify();
}

export function subscribeRecitationStats(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function formatListeningDuration(seconds: number, isArabic: boolean): string {
  const total = Math.max(0, Math.round(seconds));
  if (total === 0) return isArabic ? '0 د' : '0m';
  if (total < 60) return isArabic ? `${total} ث` : `${total}s`;

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  if (hours > 0) {
    if (minutes === 0) return isArabic ? `${hours} س` : `${hours}h`;
    return isArabic ? `${hours} س ${minutes} د` : `${hours}h ${String(minutes).padStart(2, '0')}m`;
  }

  if (secs === 0) return isArabic ? `${minutes} د` : `${minutes}m`;
  return isArabic ? `${minutes} د ${secs} ث` : `${minutes}m ${secs}s`;
}

export function formatShortMinutes(minutes: number, isArabic: boolean): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return isArabic ? '0' : '0';
  const rounded = minutes >= 10 ? Math.round(minutes) : Math.round(minutes * 10) / 10;
  return `${rounded}`;
}

export function buildRecitationSeries(
  days: number,
  locale: string,
  records: DailyRecitationRecord[]
): RecitationChartPoint[] {
  const safeDays = Math.max(1, Math.min(MAX_DAYS_RETAINED, Math.floor(days)));
  const byDate = new Map(records.map((r) => [r.date, r]));
  const today = new Date();

  return Array.from({ length: safeDays }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (safeDays - 1 - i));
    const dateKey = getLocalDateKey(d);
    const found = byDate.get(dateKey);
    const listeningSeconds = Math.round(found?.listeningSeconds ?? 0);
    const listeningMinutes = Math.round((listeningSeconds / 60) * 100) / 100;

    return {
      date: dateKey,
      label:
        safeDays <= 7
          ? d.toLocaleDateString(locale, { weekday: 'short' })
          : d.toLocaleDateString(locale, { month: 'numeric', day: 'numeric' }),
      fullDateLabel: d.toLocaleDateString(locale, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }),
      versesRead: found?.versesRead ?? 0,
      listeningSeconds,
      listeningMinutes,
    };
  });
}

export function summarizeRecitationSeries(points: RecitationChartPoint[]): RecitationSummary {
  const totalVerses = points.reduce((sum, p) => sum + p.versesRead, 0);
  const totalListeningSeconds = points.reduce((sum, p) => sum + p.listeningSeconds, 0);
  const activeDays = points.filter((p) => p.versesRead > 0 || p.listeningSeconds > 0).length;
  const count = Math.max(1, points.length);

  let peakVersesDay: RecitationChartPoint | null = null;
  let peakListeningDay: RecitationChartPoint | null = null;

  for (const p of points) {
    if (p.versesRead > 0 && (!peakVersesDay || p.versesRead > peakVersesDay.versesRead)) {
      peakVersesDay = p;
    }
    if (
      p.listeningSeconds > 0 &&
      (!peakListeningDay || p.listeningSeconds > peakListeningDay.listeningSeconds)
    ) {
      peakListeningDay = p;
    }
  }

  return {
    totalVerses,
    totalListeningSeconds,
    activeDays,
    avgVersesPerDay: Math.round((totalVerses / count) * 10) / 10,
    avgListeningSecondsPerDay: Math.round(totalListeningSeconds / count),
    peakVersesDay,
    peakListeningDay,
  };
}
