import { DEFAULT_DHIKR_LIST } from '@/constants/dhikr';
import type { DailyStats, AppSettings } from '@/hooks/useTasbihStore';
import type { Dhikr } from '@/types';
import { storage } from '@/utils/storage';
import { recordEvent } from '@/utils/observability';
import { isValidTasbihSoundId } from '@/utils/soundService';
import { isValidTasbihCharacterId } from '@/constants/tasbihCharacters';
import { isValidExitDhikrPhraseId } from '@/utils/exitDhikrService';

export const ROLLBACK_SNAPSHOTS_KEY = 'sabbah_rollback_snapshots_v1';
export const MAX_ROLLBACK_SNAPSHOTS = 5;

export type SnapshotReason =
  | 'pre_import'
  | 'pre_reset_settings'
  | 'pre_reset_all'
  | 'pre_delete_dhikr'
  | 'auto_checkpoint'
  | 'manual';

export interface AppStateSnapshot {
  id: string;
  version: number;
  createdAt: number;
  reason: SnapshotReason;
  dhikrList: Dhikr[];
  activeDhikrIndex: number;
  settings: Partial<AppSettings>;
  stats: DailyStats[];
}

const VALID_THEMES = new Set(['light', 'dark', 'golden']);
const VALID_COLOR_THEMES = new Set(['gold', 'blue', 'green', 'purple', 'teal', 'rose']);
const VALID_HAPTIC_INTENSITIES = new Set(['light', 'medium', 'strong']);
const VALID_FONT_SIZES = new Set(['small', 'medium', 'large']);
const DATE_KEY_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function sanitizeDhikrList(raw: unknown): Dhikr[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const cleaned: Dhikr[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<Dhikr>;
    if (
      typeof candidate.id !== 'string' ||
      candidate.id.trim().length === 0 ||
      typeof candidate.arabicText !== 'string' ||
      candidate.arabicText.trim().length === 0
    ) {
      continue;
    }
    const targetCount =
      typeof candidate.targetCount === 'number' && Number.isFinite(candidate.targetCount)
        ? Math.max(1, Math.min(100_000, Math.round(candidate.targetCount)))
        : 33;
    const count =
      typeof candidate.count === 'number' && Number.isFinite(candidate.count)
        ? Math.max(0, Math.min(100_000, Math.round(candidate.count)))
        : 0;
    const safeColor =
      typeof candidate.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(candidate.color)
        ? (candidate.color as Dhikr['color'])
        : '#D4A853';
    cleaned.push({
      id: candidate.id.slice(0, 80),
      arabicText: candidate.arabicText.slice(0, 500),
      transliteration:
        typeof candidate.transliteration === 'string'
          ? candidate.transliteration.slice(0, 300)
          : '',
      translation:
        typeof candidate.translation === 'string'
          ? candidate.translation.slice(0, 300)
          : '',
      category:
        typeof candidate.category === 'string' && candidate.category.trim().length > 0
          ? candidate.category.slice(0, 60)
          : 'custom',
      targetCount,
      count,
      color: safeColor,
    });
  }
  return cleaned.length > 0 ? cleaned : null;
}

export function sanitizeDailyStats(raw: unknown): DailyStats[] | null {
  if (!Array.isArray(raw)) return null;
  const byDate = new Map<string, DailyStats>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Partial<DailyStats>;
    if (typeof s.date !== 'string' || !DATE_KEY_RE.test(s.date)) continue;
    const count =
      typeof s.count === 'number' && Number.isFinite(s.count)
        ? Math.max(0, Math.min(500_000, Math.round(s.count)))
        : 0;
    const dhikrCompleted =
      typeof s.dhikrCompleted === 'number' && Number.isFinite(s.dhikrCompleted)
        ? Math.max(0, Math.min(10_000, Math.round(s.dhikrCompleted)))
        : 0;
    const prev = byDate.get(s.date);
    if (prev) {
      byDate.set(s.date, {
        date: s.date,
        count: Math.max(prev.count, count),
        dhikrCompleted: Math.max(prev.dhikrCompleted, dhikrCompleted),
      });
    } else {
      byDate.set(s.date, { date: s.date, count, dhikrCompleted });
    }
  }
  return Array.from(byDate.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-90);
}

export function sanitizeSettingsPartial(raw: unknown): Partial<AppSettings> {
  if (!raw || typeof raw !== 'object') return {};
  const src = raw as Record<string, unknown>;
  const out: Partial<AppSettings> = {};

  if (typeof src.theme === 'string' && VALID_THEMES.has(src.theme)) {
    out.theme = src.theme as AppSettings['theme'];
  }
  if (typeof src.followSystemTheme === 'boolean') {
    out.followSystemTheme = src.followSystemTheme;
  }
  if (typeof src.colorTheme === 'string' && VALID_COLOR_THEMES.has(src.colorTheme)) {
    out.colorTheme = src.colorTheme as AppSettings['colorTheme'];
  }
  if (typeof src.backgroundTheme === 'string' && src.backgroundTheme.length <= 64) {
    out.backgroundTheme = src.backgroundTheme as AppSettings['backgroundTheme'];
  }
  if (isValidTasbihCharacterId(src.tasbihCharacterId)) {
    out.tasbihCharacterId = src.tasbihCharacterId;
  }
  if (typeof src.language === 'string' && src.language.length >= 2 && src.language.length <= 10) {
    out.language = src.language;
  }
  if (typeof src.sound === 'boolean') out.sound = src.sound;
  if (isValidTasbihSoundId(src.tapSoundId)) out.tapSoundId = src.tapSoundId;
  if (typeof src.vibration === 'boolean') out.vibration = src.vibration;
  if (
    typeof src.vibrationIntensity === 'string' &&
    VALID_HAPTIC_INTENSITIES.has(src.vibrationIntensity)
  ) {
    out.vibrationIntensity = src.vibrationIntensity as AppSettings['vibrationIntensity'];
  }
  if (typeof src.hapticPerCountEnabled === 'boolean') {
    out.hapticPerCountEnabled = src.hapticPerCountEnabled;
  }
  if (typeof src.hapticCountInterval === 'number' && Number.isFinite(src.hapticCountInterval)) {
    out.hapticCountInterval = Math.max(1, Math.min(1000, Math.round(src.hapticCountInterval)));
  }
  if (typeof src.notifications === 'boolean') out.notifications = src.notifications;
  if (typeof src.morningReminderTime === 'string' && /^\d{2}:\d{2}$/.test(src.morningReminderTime)) {
    out.morningReminderTime = src.morningReminderTime;
  }
  if (typeof src.eveningReminderTime === 'string' && /^\d{2}:\d{2}$/.test(src.eveningReminderTime)) {
    out.eveningReminderTime = src.eveningReminderTime;
  }
  if (typeof src.dailyTasbihReminderEnabled === 'boolean') {
    out.dailyTasbihReminderEnabled = src.dailyTasbihReminderEnabled;
  }
  if (
    typeof src.dailyTasbihReminderTime === 'string' &&
    /^\d{2}:\d{2}$/.test(src.dailyTasbihReminderTime)
  ) {
    out.dailyTasbihReminderTime = src.dailyTasbihReminderTime;
  }
  if (typeof src.autoReset === 'boolean') out.autoReset = src.autoReset;
  if (typeof src.fontSize === 'string' && VALID_FONT_SIZES.has(src.fontSize)) {
    out.fontSize = src.fontSize as AppSettings['fontSize'];
  }
  if (typeof src.animationsEnabled === 'boolean') out.animationsEnabled = src.animationsEnabled;
  if (typeof src.showTransliteration === 'boolean') {
    out.showTransliteration = src.showTransliteration;
  }
  if (typeof src.showTranslation === 'boolean') out.showTranslation = src.showTranslation;
  if (typeof src.ttsSpeed === 'number' && Number.isFinite(src.ttsSpeed)) {
    out.ttsSpeed = Math.max(0.5, Math.min(2.0, src.ttsSpeed));
  }
  if (typeof src.dailyGoal === 'number' && Number.isFinite(src.dailyGoal)) {
    out.dailyGoal = Math.max(1, Math.min(100_000, Math.round(src.dailyGoal)));
  }
  if (typeof src.exitDhikrEnabled === 'boolean') {
    out.exitDhikrEnabled = src.exitDhikrEnabled;
  }
  if (isValidExitDhikrPhraseId(src.exitDhikrPhraseId)) {
    out.exitDhikrPhraseId = src.exitDhikrPhraseId;
  }

  return out;
}

export function listRollbackSnapshots(): AppStateSnapshot[] {
  const raw = storage.getItem(ROLLBACK_SNAPSHOTS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (s): s is AppStateSnapshot =>
        Boolean(s) &&
        typeof s === 'object' &&
        typeof s.id === 'string' &&
        typeof s.createdAt === 'number' &&
        Array.isArray(s.dhikrList)
    );
  } catch {
    return [];
  }
}

export function getLatestRollbackSnapshot(): AppStateSnapshot | null {
  const list = listRollbackSnapshots();
  return list.length > 0 ? list[0] : null;
}

export function captureRollbackSnapshot(params: {
  reason: SnapshotReason;
  dhikrList: Dhikr[];
  activeDhikrIndex: number;
  settings: Partial<AppSettings>;
  stats: DailyStats[];
}): AppStateSnapshot {
  const cleanDhikr = sanitizeDhikrList(params.dhikrList) ?? DEFAULT_DHIKR_LIST;
  const cleanStats = sanitizeDailyStats(params.stats) ?? [];
  const cleanSettings = sanitizeSettingsPartial(params.settings);

  const snapshot: AppStateSnapshot = {
    id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    version: 1,
    createdAt: Date.now(),
    reason: params.reason,
    dhikrList: cleanDhikr,
    activeDhikrIndex: Math.max(0, Math.min(cleanDhikr.length - 1, params.activeDhikrIndex)),
    settings: cleanSettings,
    stats: cleanStats,
  };

  const existing = listRollbackSnapshots();
  const next = [snapshot, ...existing].slice(0, MAX_ROLLBACK_SNAPSHOTS);
  storage.setItem(ROLLBACK_SNAPSHOTS_KEY, JSON.stringify(next));

  recordEvent({
    level: 'info',
    category: 'rollback',
    name: 'snapshot_captured',
    metadata: {
      reason: params.reason,
      dhikrCount: cleanDhikr.length,
      statsDays: cleanStats.length,
    },
  });

  return snapshot;
}

export function popLatestRollbackSnapshot(): AppStateSnapshot | null {
  const existing = listRollbackSnapshots();
  if (existing.length === 0) return null;
  const [latest, ...rest] = existing;
  storage.setItem(ROLLBACK_SNAPSHOTS_KEY, JSON.stringify(rest));

  recordEvent({
    level: 'warn',
    category: 'rollback',
    name: 'snapshot_restored',
    metadata: {
      reason: latest.reason,
      snapshotAgeMs: Math.max(0, Date.now() - latest.createdAt),
    },
  });

  return latest;
}

export function loadJsonWithRollback<T>(
  key: string,
  validate: (raw: unknown) => T | null,
  snapshotFallbackSelector: (snap: AppStateSnapshot) => T | null,
  defaultFallback: T
): { value: T; rolledBack: boolean } {
  const raw = storage.getItem(key);
  if (raw !== null) {
    try {
      const parsed = JSON.parse(raw);
      const valid = validate(parsed);
      if (valid !== null) {
        return { value: valid, rolledBack: false };
      }
    } catch {
      // Corrupted JSON -> fall through to rollback snapshot
    }
    const latest = getLatestRollbackSnapshot();
    if (latest) {
      const recovered = snapshotFallbackSelector(latest);
      if (recovered !== null) {
        recordEvent({
          level: 'warn',
          category: 'rollback',
          name: 'corrupted_storage_auto_rollback',
          metadata: { key },
        });
        return { value: recovered, rolledBack: true };
      }
    }
  }
  return { value: defaultFallback, rolledBack: false };
}
