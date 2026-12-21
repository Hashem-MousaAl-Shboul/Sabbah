import { createContext, useContext } from 'react';
import type {
  AsrSchoolId,
  CalculationMethodId,
  HighLatitudeRule,
  ObligatoryPrayerKey,
  PrayerKey,
} from '@/constants/adhan';
import type { CityPreset } from '@/hooks/useQibla';
import type { MuezzinId } from '@/utils/adhanAudioService';
import type { ComputedDayTimings, SunnahMilestones } from '@/utils/prayerTimesCalculator';
import type { Coordinates } from '@/utils/qiblaUtils';

export interface AdhanSettings {
  calculationMethod: CalculationMethodId;
  asrSchool: AsrSchoolId;
  highLatitudeRule: HighLatitudeRule;
  timeFormat: '12h' | '24h';
  muezzinId: MuezzinId;
  fajrMuezzinId: MuezzinId;
  useSeparateFajrAdhan: boolean;
  favoriteMuezzins: MuezzinId[];
  volume: number;
  autoPlayAdhan: boolean;
  notificationsEnabled: boolean;
  preAdhanOffsetMin: 0 | 5 | 10 | 15;
  enabledPrayers: Record<PrayerKey, boolean>;
  prayerOffsets: Record<PrayerKey, number>;
}

export type AdhanDayTimings = ComputedDayTimings;

export interface NextPrayerInfo {
  key: PrayerKey;
  time24: string;
  isTomorrow: boolean;
  remainingSeconds: number;
  formattedCountdown: string;
  progressPercent: number;
}

export interface AdhanContextValue {
  settings: AdhanSettings;
  location: Coordinates;
  selectedPresetId: string | null;
  cityNameAr: string | null;
  cityNameEn: string | null;
  isLoadingLocation: boolean;
  todayTimings: AdhanDayTimings | null;
  tomorrowTimings: AdhanDayTimings | null;
  tomorrowFajr: string | null;
  weekTimings: AdhanDayTimings[];
  sunnahMilestones: SunnahMilestones | null;
  loadingTimings: boolean;
  timingsError: boolean;
  isUsingOfflineCalc: boolean;
  nextPrayer: NextPrayerInfo | null;
  completedPrayersToday: Record<ObligatoryPrayerKey, boolean>;
  completedPrayerCount: number;
  isAdhanPlaying: boolean;
  isAdhanPaused: boolean;
  isAdhanLoading: boolean;
  playingMuezzinId: MuezzinId | null;
  adhanCurrentTime: number;
  adhanDuration: number;
  usedFallbackChime: boolean;
  updateSettings: (partial: Partial<AdhanSettings>) => void;
  updatePrayerOffset: (key: PrayerKey, deltaOrValue: number, mode?: 'delta' | 'set') => void;
  resetPrayerOffsets: () => void;
  togglePrayerAlert: (key: PrayerKey) => void;
  togglePrayerCompleted: (key: ObligatoryPrayerKey) => void;
  toggleFavoriteMuezzin: (id: MuezzinId) => void;
  selectCityPreset: (preset: CityPreset) => void;
  setCustomCoordinates: (coords: Coordinates, label?: string) => boolean;
  requestLocation: () => void;
  refreshTimings: () => void;
  testAdhanAlert: () => Promise<void>;
  playMuezzin: (muezzinId?: MuezzinId) => Promise<void>;
  toggleMuezzinPlayback: (muezzinId?: MuezzinId) => Promise<void>;
  pauseAdhan: () => void;
  resumeAdhan: () => Promise<void>;
  seekAdhan: (seconds: number) => void;
  stopAdhan: () => void;
}

export const AdhanContext = createContext<AdhanContextValue | null>(null);

export function useAdhanStore(): AdhanContextValue {
  const ctx = useContext(AdhanContext);
  if (!ctx) {
    throw new Error('useAdhanStore must be used inside AdhanProvider');
  }
  return ctx;
}
