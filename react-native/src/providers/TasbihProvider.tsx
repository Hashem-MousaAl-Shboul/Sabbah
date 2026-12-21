import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_DHIKR_LIST } from '@/constants/dhikr';
import {
  TasbihContext,
  type AppSettings,
  type DailyStats,
  type TasbihContextValue,
} from '@/hooks/useTasbihStore';
import type { Dhikr } from '@/types';
import { storage } from '@/utils/storage';
import { DEFAULT_TAP_SOUND_ID, soundService } from '@/utils/soundService';
import { hapticService } from '@/utils/hapticService';
import { getLocalDateKey, scheduleDailyReminders } from '@/utils/notificationService';
import { DEFAULT_TASBIH_CHARACTER_ID } from '@/constants/tasbihCharacters';
import {
  captureRollbackSnapshot,
  listRollbackSnapshots,
  loadJsonWithRollback,
  popLatestRollbackSnapshot,
  sanitizeDailyStats,
  sanitizeDhikrList,
  sanitizeSettingsPartial,
  type SnapshotReason,
} from '@/utils/rollback';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  followSystemTheme: false,
  colorTheme: 'gold',
  backgroundTheme: 'default',
  tasbihCharacterId: DEFAULT_TASBIH_CHARACTER_ID,
  language: 'ar',
  sound: true,
  tapSoundId: DEFAULT_TAP_SOUND_ID,
  vibration: true,
  vibrationIntensity: 'medium',
  hapticPerCountEnabled: true,
  hapticCountInterval: 1,
  notifications: true,
  morningReminderTime: '06:00',
  eveningReminderTime: '18:00',
  dailyTasbihReminderEnabled: false,
  dailyTasbihReminderTime: '21:00',
  autoReset: false,
  fontSize: 'medium',
  animationsEnabled: true,
  showTransliteration: true,
  showTranslation: true,
  ttsSpeed: 1.0,
  dailyGoal: 100,
  exitDhikrEnabled: true,
  exitDhikrPhraseId: 'rotate',
  biometricLockEnabled: false,
};

const KEYS = {
  DHIKR_LIST: 'tasbih_dhikr_list',
  ACTIVE_INDEX: 'tasbih_active_index',
  SETTINGS: 'tasbih_settings',
  STATS: 'tasbih_daily_stats',
};

function loadInitialActiveIndex(): number {
  const raw = storage.getItem(KEYS.ACTIVE_INDEX);
  if (!raw) return 0;
  try {
    const idx = JSON.parse(raw) as number;
    return Number.isFinite(idx) && idx >= 0 ? Math.floor(idx) : 0;
  } catch {
    return 0;
  }
}

export function TasbihProvider({ children }: { children: React.ReactNode }) {
  const [dhikrList, setDhikrList] = useState<Dhikr[]>(() => {
    const { value } = loadJsonWithRollback(
      KEYS.DHIKR_LIST,
      sanitizeDhikrList,
      (snap) => sanitizeDhikrList(snap.dhikrList),
      DEFAULT_DHIKR_LIST
    );
    return value;
  });

  const [activeDhikrIndex, setActiveDhikrIndex] = useState<number>(() => loadInitialActiveIndex());

  const [settings, setSettings] = useState<AppSettings>(() => {
    const { value } = loadJsonWithRollback(
      KEYS.SETTINGS,
      (raw) => (raw && typeof raw === 'object' ? sanitizeSettingsPartial(raw) : null),
      (snap) => snap.settings,
      {}
    );
    return { ...DEFAULT_SETTINGS, ...value };
  });

  const [stats, setStats] = useState<DailyStats[]>(() => {
    const { value } = loadJsonWithRollback(
      KEYS.STATS,
      sanitizeDailyStats,
      (snap) => sanitizeDailyStats(snap.stats),
      []
    );
    return value;
  });

  const [hasRollbackSnapshot, setHasRollbackSnapshot] = useState<boolean>(
    () => listRollbackSnapshots().length > 0
  );

  useEffect(() => {
    void soundService.initialize();
  }, []);

  useEffect(() => {
    storage.setItem(KEYS.DHIKR_LIST, JSON.stringify(dhikrList));
  }, [dhikrList]);

  useEffect(() => {
    storage.setItem(KEYS.ACTIVE_INDEX, JSON.stringify(activeDhikrIndex));
  }, [activeDhikrIndex]);

  useEffect(() => {
    storage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
    soundService.setTapSound(settings.tapSoundId || DEFAULT_TAP_SOUND_ID);
    hapticService.setIntensity(settings.vibrationIntensity || 'medium');

    void scheduleDailyReminders({
      enabled: settings.notifications,
      morningTime: settings.morningReminderTime,
      eveningTime: settings.eveningReminderTime,
      dailyTasbihEnabled: settings.dailyTasbihReminderEnabled,
      dailyTasbihTime: settings.dailyTasbihReminderTime,
      title: 'سبّح',
      morningBody: 'حان وقت أذكار الصباح والتسبيح',
      eveningBody: 'حان وقت أذكار المساء والاستغفار',
    }).catch(() => {});
  }, [settings]);

  useEffect(() => {
    storage.setItem(KEYS.STATS, JSON.stringify(stats));
  }, [stats]);

  const safeIndex = Math.min(activeDhikrIndex, Math.max(0, dhikrList.length - 1));
  const activeDhikr = dhikrList[safeIndex] ?? null;

  const incrementDhikr = useCallback((): { completed: boolean; newCount: number } => {
    if (!activeDhikr) return { completed: false, newCount: 0 };

    const nextCount = activeDhikr.count + 1;
    const effectiveCount =
      settings.autoReset && nextCount > activeDhikr.targetCount ? 1 : nextCount;
    const hitTarget = nextCount === activeDhikr.targetCount;
    const interval = Math.max(1, settings.hapticCountInterval || 1);
    const hitMilestone = !hitTarget && effectiveCount > 0 && effectiveCount % 33 === 0;
    const completed = nextCount >= activeDhikr.targetCount;

    if (settings.vibration) {
      if (hitTarget) hapticService.trigger('complete');
      else if (settings.hapticPerCountEnabled && effectiveCount % interval === 0) {
        hapticService.trigger(hitMilestone ? 'milestone' : 'tap');
      }
    }

    if (settings.sound) {
      if (hitTarget) soundService.playCompletionSync();
      else if (hitMilestone) soundService.playMilestoneSync();
      else soundService.playClickSync();
    }

    setDhikrList((prev) =>
      prev.map((item, idx) => (idx === safeIndex ? { ...item, count: effectiveCount } : item))
    );

    const today = getLocalDateKey(new Date());
    setStats((prev) => {
      const existing = prev.find((s) => s.date === today);
      const updated = existing
        ? prev.map((s) =>
            s.date === today
              ? {
                  ...s,
                  count: s.count + 1,
                  dhikrCompleted: s.dhikrCompleted + (hitTarget ? 1 : 0),
                }
              : s
          )
        : [...prev, { date: today, count: 1, dhikrCompleted: hitTarget ? 1 : 0 }];
      return updated.slice(-90);
    });

    return { completed, newCount: nextCount };
  }, [activeDhikr, safeIndex, settings]);

  const decrementDhikr = useCallback(() => {
    if (!activeDhikr || activeDhikr.count <= 0) return;
    if (settings.vibration) hapticService.trigger('undo');
    setDhikrList((prev) =>
      prev.map((item, idx) =>
        idx === safeIndex ? { ...item, count: Math.max(0, item.count - 1) } : item
      )
    );
  }, [activeDhikr, safeIndex, settings.vibration]);

  const resetCurrentDhikr = useCallback(() => {
    if (!activeDhikr) return;
    if (settings.vibration && activeDhikr.count > 0) hapticService.trigger('reset');
    setDhikrList((prev) =>
      prev.map((item, idx) => (idx === safeIndex ? { ...item, count: 0 } : item))
    );
  }, [activeDhikr, safeIndex, settings.vibration]);

  const setActiveDhikr = useCallback(
    (index: number) => {
      if (settings.vibration && index !== activeDhikrIndex) {
        hapticService.trigger('select');
      }
      setActiveDhikrIndex(Math.max(0, index));
    },
    [settings.vibration, activeDhikrIndex]
  );

  const addCustomDhikr = useCallback(
    (dhikr: Omit<Dhikr, 'id' | 'count'>) => {
      if (settings.vibration) hapticService.trigger('complete');
      const created: Dhikr = { ...dhikr, id: `custom-${Date.now()}`, count: 0 };
      setDhikrList((prev) => {
        const next = [...prev, created];
        setActiveDhikrIndex(next.length - 1);
        return next;
      });
    },
    [settings.vibration]
  );

  const saveDhikrPreset = useCallback(
    (
      dhikr: Omit<Dhikr, 'id' | 'count'>,
      activate = false
    ): { dhikr: Dhikr; index: number; alreadyExists: boolean } => {
      const normalized = dhikr.arabicText.trim();
      const safeTarget = Math.max(1, Math.round(dhikr.targetCount || 33));
      const existingIdx = dhikrList.findIndex(
        (item) => item.arabicText.trim() === normalized && item.targetCount === safeTarget
      );
      if (existingIdx !== -1) {
        if (activate) setActiveDhikrIndex(existingIdx);
        return { dhikr: dhikrList[existingIdx], index: existingIdx, alreadyExists: true };
      }
      const created: Dhikr = {
        ...dhikr,
        arabicText: normalized,
        targetCount: safeTarget,
        id: `custom-${Date.now()}`,
        count: 0,
      };
      const nextIndex = dhikrList.length;
      setDhikrList((prev) => [...prev, created]);
      if (activate) setActiveDhikrIndex(nextIndex);
      return { dhikr: created, index: nextIndex, alreadyExists: false };
    },
    [dhikrList]
  );

  const deleteCustomDhikr = useCallback(
    (id: string) => {
      captureRollbackSnapshot({
        reason: 'pre_delete_dhikr',
        dhikrList,
        activeDhikrIndex,
        settings,
        stats,
      });
      setHasRollbackSnapshot(true);
      setDhikrList((prev) => {
        const filtered = prev.filter((item) => item.id !== id);
        return filtered.length > 0 ? filtered : DEFAULT_DHIKR_LIST;
      });
      setActiveDhikrIndex(0);
    },
    [dhikrList, activeDhikrIndex, settings, stats]
  );

  const updateDhikrTarget = useCallback(
    (id: string, targetCount: number, resetCount = false) => {
      const safeTarget = Math.max(1, Math.round(targetCount));
      setDhikrList((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, targetCount: safeTarget, ...(resetCount ? { count: 0 } : {}) }
            : item
        )
      );
    },
    []
  );

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const resetSettings = useCallback(() => {
    captureRollbackSnapshot({
      reason: 'pre_reset_settings',
      dhikrList,
      activeDhikrIndex,
      settings,
      stats,
    });
    setHasRollbackSnapshot(true);
    setSettings(DEFAULT_SETTINGS);
  }, [dhikrList, activeDhikrIndex, settings, stats]);

  const resetAllData = useCallback(() => {
    captureRollbackSnapshot({
      reason: 'pre_reset_all',
      dhikrList,
      activeDhikrIndex,
      settings,
      stats,
    });
    setHasRollbackSnapshot(true);
    setDhikrList(DEFAULT_DHIKR_LIST);
    setActiveDhikrIndex(0);
    setSettings(DEFAULT_SETTINGS);
    setStats([]);
    storage.removeItem(KEYS.DHIKR_LIST);
    storage.removeItem(KEYS.ACTIVE_INDEX);
    storage.removeItem(KEYS.SETTINGS);
    storage.removeItem(KEYS.STATS);
  }, [dhikrList, activeDhikrIndex, settings, stats]);

  const rollbackLastSnapshot = useCallback((): SnapshotReason | null => {
    const snap = popLatestRollbackSnapshot();
    setHasRollbackSnapshot(listRollbackSnapshots().length > 0);
    if (!snap) return null;
    setDhikrList(snap.dhikrList);
    setActiveDhikrIndex(snap.activeDhikrIndex);
    setSettings((prev) => ({ ...prev, ...snap.settings }));
    setStats(snap.stats);
    return snap.reason;
  }, []);

  const exportBackupJson = useCallback((): string => {
    return JSON.stringify(
      {
        app: 'Sabbah',
        version: 2,
        exportedAt: new Date().toISOString(),
        dhikrList,
        activeDhikrIndex: safeIndex,
        settings,
        stats,
      },
      null,
      2
    );
  }, [dhikrList, safeIndex, settings, stats]);

  const importBackupJson = useCallback(
    (rawJson: string): { imported: boolean; snapshotId: string } => {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      const validDhikr = sanitizeDhikrList(parsed.dhikrList);
      const validStats = sanitizeDailyStats(parsed.stats);
      const validSettings = sanitizeSettingsPartial(parsed.settings);
      if (!validDhikr && !validStats && Object.keys(validSettings).length === 0) {
        throw new Error('INVALID_BACKUP_PAYLOAD');
      }

      const snap = captureRollbackSnapshot({
        reason: 'pre_import',
        dhikrList,
        activeDhikrIndex,
        settings,
        stats,
      });
      setHasRollbackSnapshot(true);

      if (validDhikr) {
        setDhikrList(validDhikr);
        const rawIdx =
          typeof parsed.activeDhikrIndex === 'number' && Number.isFinite(parsed.activeDhikrIndex)
            ? Math.max(0, Math.min(validDhikr.length - 1, Math.floor(parsed.activeDhikrIndex)))
            : 0;
        setActiveDhikrIndex(rawIdx);
      }
      if (Object.keys(validSettings).length > 0) {
        setSettings((prev) => ({ ...prev, ...validSettings }));
      }
      if (validStats) {
        setStats(validStats);
      }

      return { imported: true, snapshotId: snap.id };
    },
    [dhikrList, activeDhikrIndex, settings, stats]
  );

  const getTodayStats = useCallback((): DailyStats => {
    const today = getLocalDateKey(new Date());
    return stats.find((s) => s.date === today) || { date: today, count: 0, dhikrCompleted: 0 };
  }, [stats]);

  const getTotalCount = useCallback((): number => {
    const fromStats = stats.reduce((sum, s) => sum + s.count, 0);
    const fromCurrent = dhikrList.reduce((sum, d) => sum + d.count, 0);
    return Math.max(fromStats, fromCurrent);
  }, [stats, dhikrList]);

  const getStreak = useCallback((): number => {
    if (stats.length === 0) return 0;
    const activeDates = new Set(stats.filter((s) => s.count > 0).map((s) => s.date));
    let streak = 0;
    const cursor = new Date();
    if (!activeDates.has(getLocalDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (activeDates.has(getLocalDateKey(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }, [stats]);

  const value = useMemo<TasbihContextValue>(
    () => ({
      dhikrList,
      activeDhikrIndex: safeIndex,
      activeDhikr,
      currentCount: activeDhikr?.count ?? 0,
      settings,
      stats,
      hasRollbackSnapshot,
      incrementDhikr,
      decrementDhikr,
      resetCurrentDhikr,
      setActiveDhikr,
      addCustomDhikr,
      saveDhikrPreset,
      deleteCustomDhikr,
      updateDhikrTarget,
      updateSettings,
      resetSettings,
      resetAllData,
      rollbackLastSnapshot,
      exportBackupJson,
      importBackupJson,
      getTodayStats,
      getTotalCount,
      getStreak,
    }),
    [
      dhikrList,
      safeIndex,
      activeDhikr,
      settings,
      stats,
      hasRollbackSnapshot,
      incrementDhikr,
      decrementDhikr,
      resetCurrentDhikr,
      setActiveDhikr,
      addCustomDhikr,
      saveDhikrPreset,
      deleteCustomDhikr,
      updateDhikrTarget,
      updateSettings,
      resetSettings,
      resetAllData,
      rollbackLastSnapshot,
      exportBackupJson,
      importBackupJson,
      getTodayStats,
      getTotalCount,
      getStreak,
    ]
  );

  return <TasbihContext.Provider value={value}>{children}</TasbihContext.Provider>;
}
