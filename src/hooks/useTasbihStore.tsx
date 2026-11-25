import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DEFAULT_DHIKR_LIST } from '@/constants/dhikr';
import { Dhikr } from '@/types';
import { storage } from '@/utils/storage';
import { soundService } from '@/utils/soundService';
import { hapticService, type HapticIntensity } from '@/utils/hapticService';
import { getLocalDateKey } from '@/utils/notificationService';
import type { BackgroundThemeKey } from '@/theme/ThemeProvider';

export interface DailyStats {
  date: string;
  count: number;
  dhikrCompleted: number;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'golden';
  colorTheme: 'gold' | 'blue' | 'green' | 'purple' | 'teal' | 'rose';
  backgroundTheme: BackgroundThemeKey;
  customBackgroundUri?: string;
  language: string;
  sound: boolean;
  vibration: boolean;
  vibrationIntensity: HapticIntensity;
  hapticPerCountEnabled: boolean;
  hapticCountInterval: number;
  notifications: boolean;
  morningReminderTime: string;
  eveningReminderTime: string;
  dailyTasbihReminderEnabled: boolean;
  dailyTasbihReminderTime: string;
  autoReset: boolean;
  fontSize: 'small' | 'medium' | 'large';
  animationsEnabled: boolean;
  showTransliteration: boolean;
  showTranslation: boolean;
  ttsSpeed: number;
  dailyGoal: number;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  colorTheme: 'gold',
  backgroundTheme: 'default',
  customBackgroundUri: undefined,
  language: 'ar',
  sound: true,
  vibration: true,
  vibrationIntensity: 'medium',
  hapticPerCountEnabled: true,
  hapticCountInterval: 1,
  notifications: true,
  morningReminderTime: '06:00',
  eveningReminderTime: '18:00',
  dailyTasbihReminderEnabled: true,
  dailyTasbihReminderTime: '21:00',
  autoReset: false,
  fontSize: 'medium',
  animationsEnabled: true,
  showTransliteration: true,
  showTranslation: true,
  ttsSpeed: 1.0,
  dailyGoal: 100,
};

const KEYS = {
  DHIKR_LIST: 'tasbih_dhikr_list',
  ACTIVE_INDEX: 'tasbih_active_index',
  SETTINGS: 'tasbih_settings',
  STATS: 'tasbih_daily_stats',
};

function getTodayDateString(): string {
  return getLocalDateKey(new Date());
}

function loadJson<T>(key: string, fallback: T): T {
  const raw = storage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface TasbihContextValue {
  dhikrList: Dhikr[];
  activeDhikrIndex: number;
  activeDhikr: Dhikr | null;
  currentCount: number;
  settings: AppSettings;
  stats: DailyStats[];
  isLoaded: boolean;
  incrementDhikr: () => { completed: boolean; newCount: number };
  decrementDhikr: () => void;
  resetCurrentDhikr: () => void;
  resetAllCounters: () => void;
  setActiveDhikr: (index: number) => void;
  addCustomDhikr: (dhikr: Omit<Dhikr, 'id' | 'count'>) => void;
  deleteCustomDhikr: (id: string) => void;
  updateDhikrTarget: (id: string, targetCount: number, resetCount?: boolean) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  resetSettings: () => void;
  resetAllStats: () => void;
  resetAllData: () => void;
  importBackupData: (data: {
    settings?: Partial<AppSettings>;
    dhikrList?: Dhikr[];
    stats?: DailyStats[];
  }) => void;
  getTodayStats: () => DailyStats;
  getTotalCount: () => number;
  getStreak: () => number;
}

const TasbihContext = createContext<TasbihContextValue | null>(null);

export function TasbihProvider({ children }: { children: React.ReactNode }) {
  const [dhikrList, setDhikrList] = useState<Dhikr[]>(() =>
    loadJson<Dhikr[]>(KEYS.DHIKR_LIST, DEFAULT_DHIKR_LIST)
  );
  const [activeDhikrIndex, setActiveDhikrIndex] = useState<number>(() => {
    const idx = loadJson<number>(KEYS.ACTIVE_INDEX, 0);
    return Number.isFinite(idx) && idx >= 0 ? idx : 0;
  });
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJson<Partial<AppSettings>>(KEYS.SETTINGS, {}),
  }));
  const [stats, setStats] = useState<DailyStats[]>(() =>
    loadJson<DailyStats[]>(KEYS.STATS, [])
  );

  const dhikrListRef = useRef(dhikrList);
  dhikrListRef.current = dhikrList;
  const statsRef = useRef(stats);
  statsRef.current = stats;

  useEffect(() => {
    soundService.initialize();
  }, []);

  useEffect(() => {
    const flush = () => storage.setItem(KEYS.DHIKR_LIST, JSON.stringify(dhikrListRef.current));
    const timer = window.setTimeout(flush, 220);
    return () => {
      window.clearTimeout(timer);
      flush();
    };
  }, [dhikrList]);

  useEffect(() => {
    storage.setItem(KEYS.ACTIVE_INDEX, JSON.stringify(activeDhikrIndex));
  }, [activeDhikrIndex]);

  useEffect(() => {
    storage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
    hapticService.setIntensity(settings.vibrationIntensity || 'medium');
    if (!settings.vibration) {
      hapticService.cancel();
    }
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle(
        'dark',
        settings.theme === 'dark' || settings.theme === 'golden'
      );
      document.documentElement.setAttribute('data-theme', settings.theme);
    }
  }, [settings]);

  useEffect(() => {
    const flush = () => storage.setItem(KEYS.STATS, JSON.stringify(statsRef.current));
    const timer = window.setTimeout(flush, 250);
    return () => {
      window.clearTimeout(timer);
      flush();
    };
  }, [stats]);

  useEffect(() => {
    const flushAll = () => {
      storage.setItem(KEYS.DHIKR_LIST, JSON.stringify(dhikrListRef.current));
      storage.setItem(KEYS.STATS, JSON.stringify(statsRef.current));
    };
    window.addEventListener('pagehide', flushAll);
    return () => window.removeEventListener('pagehide', flushAll);
  }, []);

  const safeIndex = Math.min(activeDhikrIndex, Math.max(0, dhikrList.length - 1));
  const activeDhikr = dhikrList[safeIndex] ?? null;

  const incrementDhikr = useCallback((): { completed: boolean; newCount: number } => {
    if (!activeDhikr) return { completed: false, newCount: 0 };

    const nextCount = activeDhikr.count + 1;
    const effectiveCount =
      settings.autoReset && nextCount > activeDhikr.targetCount ? 1 : nextCount;
    const hitTarget = nextCount === activeDhikr.targetCount;
    const hitMilestone = !hitTarget && effectiveCount > 0 && effectiveCount % 33 === 0;
    const completed = nextCount >= activeDhikr.targetCount;

    const perCountEnabled = settings.hapticPerCountEnabled ?? true;
    const interval = Math.max(1, Math.min(1000, Math.round(settings.hapticCountInterval || 1)));

    if (settings.vibration) {
      if (hitTarget) {
        hapticService.trigger('complete');
      } else if (perCountEnabled) {
        if (interval === 1) {
          hapticService.trigger(hitMilestone ? 'milestone' : 'tap');
        } else if (effectiveCount % interval === 0 || hitMilestone) {
          hapticService.trigger('milestone');
        }
      }
    }
    if (settings.sound) {
      if (hitTarget) {
        soundService.playCompletionSync();
      } else {
        soundService.playClickSync();
      }
    }

    setDhikrList((prev) =>
      prev.map((item, idx) =>
        idx === safeIndex
          ? {
              ...item,
              count: effectiveCount,
            }
          : item
      )
    );

    const today = getTodayDateString();
    setStats((prev) => {
      const existing = prev.find((s) => s.date === today);
      let updated: DailyStats[];
      if (existing) {
        updated = prev.map((s) =>
          s.date === today
            ? {
                ...s,
                count: s.count + 1,
                dhikrCompleted: s.dhikrCompleted + (hitTarget ? 1 : 0),
              }
            : s
        );
      } else {
        updated = [
          ...prev,
          { date: today, count: 1, dhikrCompleted: hitTarget ? 1 : 0 },
        ];
      }
      return updated.slice(-30);
    });

    return { completed, newCount: nextCount };
  }, [
    activeDhikr,
    safeIndex,
    settings.vibration,
    settings.hapticPerCountEnabled,
    settings.hapticCountInterval,
    settings.sound,
    settings.autoReset,
  ]);

  const decrementDhikr = useCallback(() => {
    if (!activeDhikr || activeDhikr.count <= 0) return;
    if (settings.vibration) {
      hapticService.trigger('undo');
    }
    setDhikrList((prev) =>
      prev.map((item, idx) =>
        idx === safeIndex ? { ...item, count: Math.max(0, item.count - 1) } : item
      )
    );
  }, [activeDhikr, safeIndex, settings.vibration]);

  const resetCurrentDhikr = useCallback(() => {
    if (!activeDhikr) return;
    if (settings.vibration && activeDhikr.count > 0) {
      hapticService.trigger('reset');
    }
    setDhikrList((prev) =>
      prev.map((item, idx) => (idx === safeIndex ? { ...item, count: 0 } : item))
    );
  }, [activeDhikr, safeIndex, settings.vibration]);

  const resetAllCounters = useCallback(() => {
    if (settings.vibration) {
      hapticService.trigger('reset');
    }
    setDhikrList((prev) => prev.map((item) => ({ ...item, count: 0 })));
  }, [settings.vibration]);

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
      if (settings.vibration) {
        hapticService.trigger('complete');
      }
      const created: Dhikr = {
        ...dhikr,
        id: `custom-${Date.now()}`,
        count: 0,
      };
      setDhikrList((prev) => {
        const next = [...prev, created];
        setActiveDhikrIndex(next.length - 1);
        return next;
      });
    },
    [settings.vibration]
  );

  const deleteCustomDhikr = useCallback(
    (id: string) => {
      if (settings.vibration) {
        hapticService.trigger('undo');
      }
      setDhikrList((prev) => {
        const filtered = prev.filter((item) => item.id !== id);
        if (filtered.length === 0) return DEFAULT_DHIKR_LIST;
        return filtered;
      });
      setActiveDhikrIndex(0);
    },
    [settings.vibration]
  );

  const updateDhikrTarget = useCallback(
    (id: string, targetCount: number, resetCount = false) => {
      const safeTarget = Math.max(1, Math.min(100000, Math.round(targetCount)));
      if (settings.vibration) {
        hapticService.trigger('select');
      }
      setDhikrList((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                targetCount: safeTarget,
                ...(resetCount ? { count: 0 } : {}),
              }
            : item
        )
      );
    },
    [settings.vibration]
  );

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const resetAllStats = useCallback(() => {
    setStats([]);
  }, []);

  const resetAllData = useCallback(() => {
    setDhikrList(DEFAULT_DHIKR_LIST);
    setActiveDhikrIndex(0);
    setSettings(DEFAULT_SETTINGS);
    setStats([]);
    storage.removeItem(KEYS.DHIKR_LIST);
    storage.removeItem(KEYS.ACTIVE_INDEX);
    storage.removeItem(KEYS.SETTINGS);
    storage.removeItem(KEYS.STATS);
  }, []);

  const importBackupData = useCallback(
    (data: {
      settings?: Partial<AppSettings>;
      dhikrList?: Dhikr[];
      stats?: DailyStats[];
    }) => {
      if (Array.isArray(data.dhikrList) && data.dhikrList.length > 0) {
        const sanitized = data.dhikrList.filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            typeof item.arabicText === 'string' &&
            typeof item.targetCount === 'number'
        );
        if (sanitized.length > 0) {
          setDhikrList(sanitized);
          setActiveDhikrIndex(0);
        }
      }
      if (data.settings && typeof data.settings === 'object') {
        setSettings((prev) => ({
          ...prev,
          ...data.settings,
        }));
      }
      if (Array.isArray(data.stats)) {
        const validStats = data.stats.filter(
          (s) => s && typeof s.date === 'string' && typeof s.count === 'number'
        );
        setStats(validStats);
      }
    },
    []
  );

  const getTodayStats = useCallback((): DailyStats => {
    const today = getTodayDateString();
    return (
      stats.find((s) => s.date === today) || {
        date: today,
        count: 0,
        dhikrCompleted: 0,
      }
    );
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

    // Check today first, otherwise allow starting from yesterday if user hasn't tapped today yet
    const todayStr = getLocalDateKey(cursor);
    if (!activeDates.has(todayStr)) {
      cursor.setDate(cursor.getDate() - 1);
    }

    while (true) {
      const dateStr = getLocalDateKey(cursor);
      if (activeDates.has(dateStr)) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }, [stats]);

  const contextValue = useMemo<TasbihContextValue>(
    () => ({
      dhikrList,
      activeDhikrIndex: safeIndex,
      activeDhikr,
      currentCount: activeDhikr?.count ?? 0,
      settings,
      stats,
      isLoaded: true,
      incrementDhikr,
      decrementDhikr,
      resetCurrentDhikr,
      resetAllCounters,
      setActiveDhikr,
      addCustomDhikr,
      deleteCustomDhikr,
      updateDhikrTarget,
      updateSettings,
      resetSettings,
      resetAllStats,
      resetAllData,
      importBackupData,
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
      incrementDhikr,
      decrementDhikr,
      resetCurrentDhikr,
      resetAllCounters,
      setActiveDhikr,
      addCustomDhikr,
      deleteCustomDhikr,
      updateDhikrTarget,
      updateSettings,
      resetSettings,
      resetAllStats,
      resetAllData,
      importBackupData,
      getTodayStats,
      getTotalCount,
      getStreak,
    ]
  );

  return (
    <TasbihContext.Provider value={contextValue}>{children}</TasbihContext.Provider>
  );
}

export function useTasbihStore(): TasbihContextValue {
  const ctx = useContext(TasbihContext);
  if (!ctx) {
    throw new Error('useTasbihStore must be used inside TasbihProvider');
  }
  return ctx;
}
