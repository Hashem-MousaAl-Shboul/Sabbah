import { createContext, useContext } from 'react';
import type { Dhikr } from '@/types';
import type { TasbihSoundId } from '@/utils/soundService';
import type { HapticIntensity } from '@/utils/hapticService';
import type { BackgroundThemeKey } from '@/theme/themeTokens';
import type { TasbihCharacterId } from '@/constants/tasbihCharacters';
import type { ExitDhikrPhraseId } from '@/utils/exitDhikrService';
import type { SnapshotReason } from '@/utils/rollback';

export interface DailyStats {
  date: string;
  count: number;
  dhikrCompleted: number;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'golden';
  followSystemTheme?: boolean;
  colorTheme: 'gold' | 'blue' | 'green' | 'purple' | 'teal' | 'rose';
  backgroundTheme: BackgroundThemeKey;
  customBackgroundUri?: string;
  tasbihCharacterId?: TasbihCharacterId;
  language: string;
  sound: boolean;
  tapSoundId: TasbihSoundId;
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
  exitDhikrEnabled?: boolean;
  exitDhikrPhraseId?: ExitDhikrPhraseId;
  biometricLockEnabled?: boolean;
}

export interface TasbihContextValue {
  dhikrList: Dhikr[];
  activeDhikrIndex: number;
  activeDhikr: Dhikr | null;
  currentCount: number;
  settings: AppSettings;
  stats: DailyStats[];
  hasRollbackSnapshot: boolean;
  incrementDhikr: () => { completed: boolean; newCount: number };
  decrementDhikr: () => void;
  resetCurrentDhikr: () => void;
  setActiveDhikr: (index: number) => void;
  addCustomDhikr: (dhikr: Omit<Dhikr, 'id' | 'count'>) => void;
  saveDhikrPreset: (
    dhikr: Omit<Dhikr, 'id' | 'count'>,
    activate?: boolean
  ) => { dhikr: Dhikr; index: number; alreadyExists: boolean };
  deleteCustomDhikr: (id: string) => void;
  updateDhikrTarget: (id: string, targetCount: number, resetCount?: boolean) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  resetSettings: () => void;
  resetAllData: () => void;
  rollbackLastSnapshot: () => SnapshotReason | null;
  exportBackupJson: () => string;
  importBackupJson: (rawJson: string) => { imported: boolean; snapshotId: string };
  getTodayStats: () => DailyStats;
  getTotalCount: () => number;
  getStreak: () => number;
}

export const TasbihContext = createContext<TasbihContextValue | null>(null);

export function useTasbihStore(): TasbihContextValue {
  const ctx = useContext(TasbihContext);
  if (!ctx) {
    throw new Error('useTasbihStore must be used inside TasbihProvider');
  }
  return ctx;
}
