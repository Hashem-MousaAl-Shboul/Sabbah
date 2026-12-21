import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_PRAYER_OFFSETS,
  HIGH_LATITUDE_OPTIONS,
  OBLIGATORY_PRAYERS,
  PRAYER_META,
  PRAYER_ORDER,
  applyOffsetToHHMM,
  formatCountdownHMS,
  parseHHMMToMinutes,
  type AsrSchoolId,
  type CalculationMethodId,
  type HighLatitudeRule,
  type ObligatoryPrayerKey,
  type PrayerKey,
} from '@/constants/adhan';
import { QIBLA_CITY_PRESETS, type CityPreset } from '@/hooks/useQibla';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useDialog } from '@/hooks/useDialog';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import {
  AdhanContext,
  type AdhanDayTimings,
  type AdhanSettings,
  type NextPrayerInfo,
} from '@/hooks/useAdhanStore';
import {
  adhanAudioService,
  type AdhanAudioSnapshot,
  type MuezzinId,
} from '@/utils/adhanAudioService';
import { hapticService } from '@/utils/hapticService';
import {
  getLocalDateKey,
  registerNotificationServiceWorker,
  sendAppNotification,
} from '@/utils/notificationService';
import {
  computeLocalPrayerTimings,
  computeSunnahMilestones,
  getNowInTimezone,
  resolveTimezoneOffsetHours,
  type SunnahMilestones,
} from '@/utils/prayerTimesCalculator';
import { isValidCoordinates, type Coordinates } from '@/utils/qiblaUtils';
import {
  SABBAH_LOCATION_EVENT,
  readSharedLocation,
  writeSharedLocation,
  type SharedLocationPayload,
} from '@/utils/locationSync';
import { storage } from '@/utils/storage';

const ADHAN_SETTINGS_KEY = 'adhan_settings_v1';
const TIMINGS_CACHE_KEY = 'adhan_timings_cache_v1';
const FIRED_ALERTS_KEY = 'adhan_fired_alerts_v1';
const COMPLETED_PRAYERS_KEY = 'adhan_completed_prayers_v1';

const DEFAULT_ADHAN_SETTINGS: AdhanSettings = {
  calculationMethod: 4,
  asrSchool: 0,
  highLatitudeRule: 'angle-based',
  timeFormat: '12h',
  muezzinId: 'makkah',
  fajrMuezzinId: 'fajr_makkah',
  useSeparateFajrAdhan: false,
  favoriteMuezzins: ['makkah', 'madinah', 'alafasy'],
  volume: 0.85,
  autoPlayAdhan: true,
  notificationsEnabled: true,
  preAdhanOffsetMin: 0,
  enabledPrayers: {
    fajr: true,
    sunrise: false,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  },
  prayerOffsets: { ...DEFAULT_PRAYER_OFFSETS },
};

interface SavedLocationPayload {
  coords: Coordinates;
  presetId?: string | null;
  cityNameAr?: string | null;
  cityNameEn?: string | null;
  source?: string;
}

const EMPTY_COMPLETED_PRAYERS: Record<ObligatoryPrayerKey, boolean> = {
  fajr: false,
  dhuhr: false,
  asr: false,
  maghrib: false,
  isha: false,
};

function loadAdhanSettings(): AdhanSettings {
  const raw = storage.getItem(ADHAN_SETTINGS_KEY);
  if (!raw) return DEFAULT_ADHAN_SETTINGS;
  try {
    const parsed = JSON.parse(raw) as Partial<AdhanSettings>;
    return {
      ...DEFAULT_ADHAN_SETTINGS,
      ...parsed,
      favoriteMuezzins: Array.isArray(parsed.favoriteMuezzins)
        ? parsed.favoriteMuezzins
        : DEFAULT_ADHAN_SETTINGS.favoriteMuezzins,
      enabledPrayers: {
        ...DEFAULT_ADHAN_SETTINGS.enabledPrayers,
        ...(parsed.enabledPrayers ?? {}),
      },
      prayerOffsets: {
        ...DEFAULT_PRAYER_OFFSETS,
        ...(parsed.prayerOffsets ?? {}),
      },
    };
  } catch {
    return DEFAULT_ADHAN_SETTINGS;
  }
}

function loadCompletedPrayers(dateKey: string): Record<ObligatoryPrayerKey, boolean> {
  const raw = storage.getItem(COMPLETED_PRAYERS_KEY);
  if (!raw) return { ...EMPTY_COMPLETED_PRAYERS };
  try {
    const parsed = JSON.parse(raw) as Record<string, Record<ObligatoryPrayerKey, boolean>>;
    return {
      ...EMPTY_COMPLETED_PRAYERS,
      ...(parsed[dateKey] ?? {}),
    };
  } catch {
    return { ...EMPTY_COMPLETED_PRAYERS };
  }
}

function saveCompletedPrayers(
  dateKey: string,
  map: Record<ObligatoryPrayerKey, boolean>
): void {
  try {
    const raw = storage.getItem(COMPLETED_PRAYERS_KEY);
    const prev = raw
      ? (JSON.parse(raw) as Record<string, Record<ObligatoryPrayerKey, boolean>>)
      : {};
    const keys = Object.keys(prev).slice(-6);
    const next: typeof prev = {};
    for (const k of keys) next[k] = prev[k];
    next[dateKey] = map;
    storage.setItem(COMPLETED_PRAYERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

function loadSavedLocation(): SavedLocationPayload {
  const existing = readSharedLocation();
  if (existing) {
    return existing;
  }
  const fallbackPreset = QIBLA_CITY_PRESETS[0];
  return {
    coords: fallbackPreset.coords,
    presetId: fallbackPreset.id,
    cityNameAr: fallbackPreset.nameAr,
    cityNameEn: fallbackPreset.nameEn,
    source: 'default',
  };
}

function buildCacheKey(
  dateKey: string,
  coords: Coordinates,
  method: CalculationMethodId,
  school: AsrSchoolId,
  highLat: HighLatitudeRule
): string {
  return `${dateKey}_${coords.latitude.toFixed(3)}_${coords.longitude.toFixed(3)}_${method}_${school}_${highLat}`;
}

function loadCachedTimings(cacheKey: string): {
  today: AdhanDayTimings;
  tomorrow: AdhanDayTimings | null;
} | null {
  const raw = storage.getItem(TIMINGS_CACHE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<
      string,
      { today: AdhanDayTimings; tomorrow?: AdhanDayTimings | null; tomorrowFajr?: string | null }
    >;
    const hit = parsed[cacheKey];
    if (!hit) return null;
    return {
      today: hit.today,
      tomorrow: hit.tomorrow ?? null,
    };
  } catch {
    return null;
  }
}

function saveCachedTimings(
  cacheKey: string,
  value: { today: AdhanDayTimings; tomorrow: AdhanDayTimings | null }
): void {
  try {
    const raw = storage.getItem(TIMINGS_CACHE_KEY);
    const prev = raw
      ? (JSON.parse(raw) as Record<
          string,
          { today: AdhanDayTimings; tomorrow: AdhanDayTimings | null }
        >)
      : {};
    const keys = Object.keys(prev);
    const trimmed: typeof prev = {};
    for (const k of keys.slice(-4)) {
      trimmed[k] = prev[k];
    }
    trimmed[cacheKey] = value;
    storage.setItem(TIMINGS_CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

function hasFiredAlert(alertKey: string): boolean {
  const raw = storage.getItem(FIRED_ALERTS_KEY);
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw) as string[];
    return parsed.includes(alertKey);
  } catch {
    return false;
  }
}

function markFiredAlert(alertKey: string): void {
  try {
    const raw = storage.getItem(FIRED_ALERTS_KEY);
    const prev = raw ? (JSON.parse(raw) as string[]) : [];
    const next = [...prev.slice(-24), alertKey];
    storage.setItem(FIRED_ALERTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

function applyPrayerOffsetsToDay(
  day: AdhanDayTimings,
  offsets: Record<PrayerKey, number>
): AdhanDayTimings {
  return {
    ...day,
    timings: {
      fajr: applyOffsetToHHMM(day.timings.fajr, offsets.fajr || 0),
      sunrise: applyOffsetToHHMM(day.timings.sunrise, offsets.sunrise || 0),
      dhuhr: applyOffsetToHHMM(day.timings.dhuhr, offsets.dhuhr || 0),
      asr: applyOffsetToHHMM(day.timings.asr, offsets.asr || 0),
      maghrib: applyOffsetToHHMM(day.timings.maghrib, offsets.maghrib || 0),
      isha: applyOffsetToHHMM(day.timings.isha, offsets.isha || 0),
    },
  };
}

async function fetchDayFromAladhan(
  date: Date,
  coords: Coordinates,
  method: CalculationMethodId,
  school: AsrSchoolId,
  highLatitudeRule: HighLatitudeRule
): Promise<AdhanDayTimings> {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const latMethod =
    HIGH_LATITUDE_OPTIONS.find((h) => h.id === highLatitudeRule)?.aladhanCode ?? 3;
  const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${coords.latitude}&longitude=${coords.longitude}&method=${method}&school=${school}&latitudeAdjustmentMethod=${latMethod}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Aladhan fetch error');

  const json = (await res.json()) as {
    data?: {
      timings?: Record<string, string>;
      date?: {
        readable?: string;
        hijri?: {
          day?: string;
          month?: { ar?: string; en?: string };
          year?: string;
        };
      };
      meta?: { timezone?: string };
    };
  };

  const t = json.data?.timings;
  if (!t) throw new Error('Missing timings payload');
  const stripTz = (val?: string) => (val ? val.split(' ')[0] : '--:--');
  const hijri = json.data?.date?.hijri;

  let dayNameAr = '';
  let dayNameEn = '';
  let gregorianShortAr = '';
  let gregorianShortEn = '';
  try {
    dayNameAr = new Intl.DateTimeFormat('ar', { weekday: 'short' }).format(date);
    dayNameEn = new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date);
    gregorianShortAr = new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'short' }).format(
      date
    );
    gregorianShortEn = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short' }).format(
      date
    );
  } catch {
    // Ignore Intl errors
  }

  return {
    dateKey: getLocalDateKey(date),
    timings: {
      fajr: stripTz(t.Fajr),
      sunrise: stripTz(t.Sunrise),
      dhuhr: stripTz(t.Dhuhr),
      asr: stripTz(t.Asr),
      maghrib: stripTz(t.Maghrib),
      isha: stripTz(t.Isha),
    },
    hijriDateAr: hijri
      ? `${hijri.day ?? ''} ${hijri.month?.ar ?? ''} ${hijri.year ?? ''} هـ`.trim()
      : undefined,
    hijriDateEn: hijri
      ? `${hijri.day ?? ''} ${hijri.month?.en ?? ''} ${hijri.year ?? ''} AH`.trim()
      : undefined,
    gregorianReadable: json.data?.date?.readable,
    gregorianShortAr,
    gregorianShortEn,
    dayNameAr,
    dayNameEn,
    timezone: json.data?.meta?.timezone,
    isOfflineCalculated: false,
  };
}

export function AdhanProvider({ children }: { children: React.ReactNode }) {
  const { currentLanguage, t } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const { showToast } = useDialog();
  const { settings: appSettings } = useTasbihStore();

  const [settings, setSettings] = useState<AdhanSettings>(loadAdhanSettings);
  const initialLoc = useMemo(() => loadSavedLocation(), []);
  const [location, setLocation] = useState<Coordinates>(initialLoc.coords);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(
    initialLoc.presetId ?? null
  );
  const [cityNameAr, setCityNameAr] = useState<string | null>(initialLoc.cityNameAr ?? null);
  const [cityNameEn, setCityNameEn] = useState<string | null>(initialLoc.cityNameEn ?? null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);

  const [rawTodayTimings, setRawTodayTimings] = useState<AdhanDayTimings | null>(null);
  const [rawTomorrowTimings, setRawTomorrowTimings] = useState<AdhanDayTimings | null>(null);
  const [loadingTimings, setLoadingTimings] = useState(false);
  const [timingsError, setTimingsError] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [todayDateKey, setTodayDateKey] = useState(() => getLocalDateKey(new Date()));
  const [completedPrayersToday, setCompletedPrayersToday] = useState<
    Record<ObligatoryPrayerKey, boolean>
  >(() => loadCompletedPrayers(getLocalDateKey(new Date())));

  const [audioSnap, setAudioSnap] = useState<AdhanAudioSnapshot>(() =>
    adhanAudioService.getSnapshot()
  );

  const lastDateKeyRef = useRef(todayDateKey);

  useEffect(() => {
    storage.setItem(ADHAN_SETTINGS_KEY, JSON.stringify(settings));
    adhanAudioService.setVolume(settings.volume);
  }, [settings]);

  useEffect(() => {
    return adhanAudioService.subscribe((snap) => {
      setAudioSnap(snap);
    });
  }, []);

  useEffect(() => {
    const handleLocationSync = (e: Event) => {
      const detail = (e as CustomEvent<{ payload: SharedLocationPayload; originId: string }>).detail;
      if (!detail || detail.originId === 'adhan' || !detail.payload) return;
      const p = detail.payload;
      setLocation(p.coords);
      setSelectedPresetId(p.presetId ?? null);
      setCityNameAr(p.cityNameAr ?? null);
      setCityNameEn(p.cityNameEn ?? null);
    };
    const handleSettingsReload = () => {
      setSettings(loadAdhanSettings());
    };
    window.addEventListener(SABBAH_LOCATION_EVENT, handleLocationSync);
    window.addEventListener('sabbah-adhan-settings-sync', handleSettingsReload);
    return () => {
      window.removeEventListener(SABBAH_LOCATION_EVENT, handleLocationSync);
      window.removeEventListener('sabbah-adhan-settings-sync', handleSettingsReload);
    };
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = new Date();
      setNowMs(now.getTime());
      const currentKey = getLocalDateKey(now);
      if (currentKey !== lastDateKeyRef.current) {
        lastDateKeyRef.current = currentKey;
        setTodayDateKey(currentKey);
        setCompletedPrayersToday(loadCompletedPrayers(currentKey));
        setRefreshTick((n) => n + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const todayDate = new Date();
    const tomorrowDate = new Date(todayDate.getTime() + 86_400_000);
    const todayKey = getLocalDateKey(todayDate);
    const cacheKey = buildCacheKey(
      todayKey,
      location,
      settings.calculationMethod,
      settings.asrSchool,
      settings.highLatitudeRule
    );

    const cached = loadCachedTimings(cacheKey);
    if (cached) {
      setRawTodayTimings(cached.today);
      setRawTomorrowTimings(cached.tomorrow);
      setTimingsError(false);
    } else {
      const approxToday = computeLocalPrayerTimings(
        todayDate,
        location,
        settings.calculationMethod,
        settings.asrSchool,
        settings.highLatitudeRule
      );
      const approxTomorrow = computeLocalPrayerTimings(
        tomorrowDate,
        location,
        settings.calculationMethod,
        settings.asrSchool,
        settings.highLatitudeRule
      );
      setRawTodayTimings(approxToday);
      setRawTomorrowTimings(approxTomorrow);
      setTimingsError(false);
    }

    const load = async () => {
      setLoadingTimings(true);
      try {
        const [todayRes, tomorrowRes] = await Promise.all([
          fetchDayFromAladhan(
            todayDate,
            location,
            settings.calculationMethod,
            settings.asrSchool,
            settings.highLatitudeRule
          ),
          fetchDayFromAladhan(
            tomorrowDate,
            location,
            settings.calculationMethod,
            settings.asrSchool,
            settings.highLatitudeRule
          ).catch(() => null),
        ]);
        if (cancelled) return;
        setRawTodayTimings(todayRes);
        setRawTomorrowTimings(tomorrowRes);
        setTimingsError(false);
        saveCachedTimings(cacheKey, {
          today: todayRes,
          tomorrow: tomorrowRes,
        });
      } catch {
        if (!cancelled) {
          setTimingsError(!cached);
        }
      } finally {
        if (!cancelled) {
          setLoadingTimings(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [
    location,
    settings.calculationMethod,
    settings.asrSchool,
    settings.highLatitudeRule,
    refreshTick,
  ]);

  const todayTimings = useMemo(
    () => (rawTodayTimings ? applyPrayerOffsetsToDay(rawTodayTimings, settings.prayerOffsets) : null),
    [rawTodayTimings, settings.prayerOffsets]
  );

  const tomorrowTimings = useMemo(() => {
    if (rawTomorrowTimings) {
      return applyPrayerOffsetsToDay(rawTomorrowTimings, settings.prayerOffsets);
    }
    const base = new Date(Date.now() + 86_400_000);
    const tzHours = resolveTimezoneOffsetHours(base, rawTodayTimings?.timezone);
    const localComputed = computeLocalPrayerTimings(
      base,
      location,
      settings.calculationMethod,
      settings.asrSchool,
      settings.highLatitudeRule,
      tzHours
    );
    return applyPrayerOffsetsToDay(localComputed, settings.prayerOffsets);
  }, [
    rawTomorrowTimings,
    rawTodayTimings?.timezone,
    location,
    settings.calculationMethod,
    settings.asrSchool,
    settings.highLatitudeRule,
    settings.prayerOffsets,
  ]);

  const tomorrowFajr = tomorrowTimings?.timings.fajr ?? todayTimings?.timings.fajr ?? null;

  const weekTimings = useMemo<AdhanDayTimings[]>(() => {
    const days: AdhanDayTimings[] = [];
    const baseNow = new Date();
    const tzHours = resolveTimezoneOffsetHours(baseNow, rawTodayTimings?.timezone);

    for (let i = 0; i < 7; i++) {
      if (i === 0 && todayTimings) {
        days.push(todayTimings);
        continue;
      }
      if (i === 1 && tomorrowTimings) {
        days.push(tomorrowTimings);
        continue;
      }
      const d = new Date(baseNow.getFullYear(), baseNow.getMonth(), baseNow.getDate() + i);
      const computed = computeLocalPrayerTimings(
        d,
        location,
        settings.calculationMethod,
        settings.asrSchool,
        settings.highLatitudeRule,
        tzHours
      );
      days.push(applyPrayerOffsetsToDay(computed, settings.prayerOffsets));
    }
    return days;
  }, [
    todayTimings,
    tomorrowTimings,
    rawTodayTimings?.timezone,
    location,
    settings.calculationMethod,
    settings.asrSchool,
    settings.highLatitudeRule,
    settings.prayerOffsets,
  ]);

  const sunnahMilestones = useMemo<SunnahMilestones | null>(() => {
    if (!todayTimings) return null;
    return computeSunnahMilestones(todayTimings.timings, tomorrowFajr);
  }, [todayTimings, tomorrowFajr]);

  const updateSettings = useCallback((partial: Partial<AdhanSettings>) => {
    setSettings((prev) => ({
      ...prev,
      ...partial,
      enabledPrayers: partial.enabledPrayers
        ? { ...prev.enabledPrayers, ...partial.enabledPrayers }
        : prev.enabledPrayers,
      prayerOffsets: partial.prayerOffsets
        ? { ...prev.prayerOffsets, ...partial.prayerOffsets }
        : prev.prayerOffsets,
    }));
  }, []);

  const updatePrayerOffset = useCallback(
    (key: PrayerKey, deltaOrValue: number, mode: 'delta' | 'set' = 'delta') => {
      if (appSettings.vibration) {
        hapticService.trigger('select');
      }
      setSettings((prev) => {
        const current = prev.prayerOffsets[key] || 0;
        const nextVal = mode === 'set' ? deltaOrValue : current + deltaOrValue;
        const clamped = Math.max(-15, Math.min(15, Math.round(nextVal)));
        return {
          ...prev,
          prayerOffsets: {
            ...prev.prayerOffsets,
            [key]: clamped,
          },
        };
      });
    },
    [appSettings.vibration]
  );

  const resetPrayerOffsets = useCallback(() => {
    if (appSettings.vibration) {
      hapticService.trigger('select');
    }
    setSettings((prev) => ({
      ...prev,
      prayerOffsets: { ...DEFAULT_PRAYER_OFFSETS },
    }));
  }, [appSettings.vibration]);

  const togglePrayerAlert = useCallback(
    (key: PrayerKey) => {
      if (appSettings.vibration) {
        hapticService.trigger('select');
      }
      setSettings((prev) => ({
        ...prev,
        enabledPrayers: {
          ...prev.enabledPrayers,
          [key]: !prev.enabledPrayers[key],
        },
      }));
    },
    [appSettings.vibration]
  );

  const togglePrayerCompleted = useCallback(
    (key: ObligatoryPrayerKey) => {
      if (appSettings.vibration) {
        hapticService.trigger('select');
      }
      setCompletedPrayersToday((prev) => {
        const next = {
          ...prev,
          [key]: !prev[key],
        };
        saveCompletedPrayers(todayDateKey, next);
        return next;
      });
    },
    [appSettings.vibration, todayDateKey]
  );

  const completedPrayerCount = useMemo(
    () => OBLIGATORY_PRAYERS.filter((k) => completedPrayersToday[k]).length,
    [completedPrayersToday]
  );

  const toggleFavoriteMuezzin = useCallback(
    (id: MuezzinId) => {
      if (appSettings.vibration) {
        hapticService.trigger('select');
      }
      setSettings((prev) => {
        const exists = prev.favoriteMuezzins.includes(id);
        return {
          ...prev,
          favoriteMuezzins: exists
            ? prev.favoriteMuezzins.filter((fav) => fav !== id)
            : [...prev.favoriteMuezzins, id],
        };
      });
    },
    [appSettings.vibration]
  );

  const selectCityPreset = useCallback(
    (preset: CityPreset) => {
      if (appSettings.vibration) {
        hapticService.trigger('select');
      }
      setLocation(preset.coords);
      setSelectedPresetId(preset.id);
      setCityNameAr(preset.nameAr);
      setCityNameEn(preset.nameEn);
      writeSharedLocation(
        {
          coords: preset.coords,
          presetId: preset.id,
          cityNameAr: preset.nameAr,
          cityNameEn: preset.nameEn,
          source: 'preset',
        },
        'adhan'
      );
    },
    [appSettings.vibration]
  );

  const setCustomCoordinates = useCallback(
    (coords: Coordinates, label?: string) => {
      if (!isValidCoordinates(coords)) return false;
      const normalized: Coordinates = {
        latitude: Number(coords.latitude.toFixed(6)),
        longitude: Number(coords.longitude.toFixed(6)),
      };
      const cleanLabel = label?.trim() || null;
      if (appSettings.vibration) {
        hapticService.trigger('select');
      }
      setLocation(normalized);
      setSelectedPresetId(null);
      setCityNameAr(cleanLabel);
      setCityNameEn(cleanLabel);
      writeSharedLocation(
        {
          coords: normalized,
          presetId: null,
          cityNameAr: cleanLabel,
          cityNameEn: cleanLabel,
          source: 'manual',
        },
        'adhan'
      );
      return true;
    },
    [appSettings.vibration]
  );

  const requestLocation = useCallback(() => {
    if (appSettings.vibration) {
      hapticService.trigger('select');
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast(
        isArabic ? 'تحديد الموقع غير مدعوم في هذا المتصفح' : 'Geolocation is not supported',
        'error'
      );
      return;
    }

    setIsLoadingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: Coordinates = {
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        };
        setLocation(coords);
        setSelectedPresetId(null);
        setCityNameAr(null);
        setCityNameEn(null);
        setIsLoadingLocation(false);
        writeSharedLocation(
          {
            coords,
            presetId: null,
            cityNameAr: null,
            cityNameEn: null,
            source: 'gps',
          },
          'adhan'
        );
        showToast(
          isArabic ? 'تم تحديث موقعك ومواقيت الأذان' : 'Location & prayer times updated',
          'success'
        );
      },
      () => {
        setIsLoadingLocation(false);
        showToast(
          isArabic
            ? 'تعذر تحديد موقعك تلقائياً، يمكنك اختيار مدينتك من القائمة'
            : 'Could not access GPS, please choose a city preset',
          'info'
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 120_000 }
    );
  }, [appSettings.vibration, isArabic, showToast]);

  const playMuezzin = useCallback(
    async (muezzinId?: MuezzinId) => {
      const targetId = muezzinId ?? settings.muezzinId;
      if (appSettings.vibration) {
        hapticService.trigger('select');
      }
      const res = await adhanAudioService.play(targetId, settings.volume);
      if (res === 'blocked') {
        showToast(
          isArabic ? 'يرجى الضغط مجدداً للسماح بتشغيل الصوت' : 'Tap again to allow audio playback',
          'info'
        );
      }
    },
    [settings.muezzinId, settings.volume, appSettings.vibration, isArabic, showToast]
  );

  const pauseAdhan = useCallback(() => {
    if (appSettings.vibration) {
      hapticService.trigger('select');
    }
    adhanAudioService.pause();
  }, [appSettings.vibration]);

  const resumeAdhan = useCallback(async () => {
    if (appSettings.vibration) {
      hapticService.trigger('select');
    }
    const ok = await adhanAudioService.resume();
    if (!ok) {
      await playMuezzin(audioSnap.activeMuezzinId ?? settings.muezzinId);
    }
  }, [appSettings.vibration, audioSnap.activeMuezzinId, playMuezzin, settings.muezzinId]);

  const toggleMuezzinPlayback = useCallback(
    async (muezzinId?: MuezzinId) => {
      const targetId = muezzinId ?? settings.muezzinId;
      if (audioSnap.activeMuezzinId === targetId) {
        if (audioSnap.isPlaying) {
          pauseAdhan();
          return;
        }
        if (audioSnap.isPaused) {
          await resumeAdhan();
          return;
        }
      }
      await playMuezzin(targetId);
    },
    [
      audioSnap.activeMuezzinId,
      audioSnap.isPaused,
      audioSnap.isPlaying,
      pauseAdhan,
      playMuezzin,
      resumeAdhan,
      settings.muezzinId,
    ]
  );

  const seekAdhan = useCallback((seconds: number) => {
    adhanAudioService.seek(seconds);
  }, []);

  const stopAdhan = useCallback(() => {
    if (appSettings.vibration) {
      hapticService.trigger('select');
    }
    adhanAudioService.stop();
  }, [appSettings.vibration]);

  const nextPrayer = useMemo<NextPrayerInfo | null>(() => {
    if (!todayTimings) return null;
    const cityClock = getNowInTimezone(nowMs, todayTimings.timezone);
    const nowSecOfDay =
      cityClock.hours * 3600 + cityClock.minutes * 60 + cityClock.seconds;

    const todayEvents: { key: PrayerKey; time24: string; sec: number }[] = [];
    for (const key of PRAYER_ORDER) {
      const time24 = todayTimings.timings[key];
      const mins = parseHHMMToMinutes(time24);
      if (mins !== null) {
        todayEvents.push({ key, time24, sec: mins * 60 });
      }
    }
    if (todayEvents.length === 0) return null;

    const upcomingIdx = todayEvents.findIndex((ev) => ev.sec > nowSecOfDay);
    if (upcomingIdx >= 0) {
      const target = todayEvents[upcomingIdx];
      const prevSec =
        upcomingIdx > 0
          ? todayEvents[upcomingIdx - 1].sec
          : Math.max(0, todayEvents[todayEvents.length - 1].sec - 86400);
      const totalSpan = Math.max(1, target.sec - prevSec);
      const elapsed = Math.max(0, nowSecOfDay - prevSec);
      const remainingSeconds = Math.max(0, target.sec - nowSecOfDay);
      return {
        key: target.key,
        time24: target.time24,
        isTomorrow: false,
        remainingSeconds,
        formattedCountdown: formatCountdownHMS(remainingSeconds),
        progressPercent: Math.min(100, Math.max(0, (elapsed / totalSpan) * 100)),
      };
    }

    const fajrStr = tomorrowFajr || todayTimings.timings.fajr;
    const fajrMins = parseHHMMToMinutes(fajrStr) ?? 300;
    const ishaSec = todayEvents[todayEvents.length - 1].sec;
    const tomorrowFajrSec = 86400 + fajrMins * 60;
    const remainingSeconds = Math.max(0, tomorrowFajrSec - nowSecOfDay);
    const totalSpan = Math.max(1, tomorrowFajrSec - ishaSec);
    const elapsed = Math.max(0, nowSecOfDay - ishaSec);

    return {
      key: 'fajr',
      time24: fajrStr,
      isTomorrow: true,
      remainingSeconds,
      formattedCountdown: formatCountdownHMS(remainingSeconds),
      progressPercent: Math.min(100, Math.max(0, (elapsed / totalSpan) * 100)),
    };
  }, [todayTimings, tomorrowFajr, nowMs]);

  const testAdhanAlert = useCallback(async () => {
    const nextMeta = nextPrayer ? PRAYER_META[nextPrayer.key] : PRAYER_META.fajr;
    const prayerName = isArabic ? nextMeta.nameAr : nextMeta.nameEn;
    const body = isArabic
      ? `تنبيه تجريبي: حان الآن موعد أذان ${prayerName}`
      : `Test alert: Time for ${prayerName} Adhan`;

    sendAppNotification({
      title: t('appName') || 'سبّح',
      body,
      tag: `adhan-test-${Date.now()}`,
    });
    showToast(body, 'success');
    if (appSettings.vibration) {
      hapticService.trigger('complete');
    }
    await playMuezzin(settings.muezzinId);
  }, [appSettings.vibration, isArabic, nextPrayer, playMuezzin, settings.muezzinId, showToast, t]);

  useEffect(() => {
    if (!settings.notificationsEnabled || !todayTimings) return;

    void registerNotificationServiceWorker();

    const cityClock = getNowInTimezone(nowMs, todayTimings.timezone);
    const currentSeconds =
      cityClock.hours * 3600 + cityClock.minutes * 60 + cityClock.seconds;
    const offsetSec = settings.preAdhanOffsetMin * 60;

    for (const key of PRAYER_ORDER) {
      if (!settings.enabledPrayers[key]) continue;
      const mins = parseHHMMToMinutes(todayTimings.timings[key]);
      if (mins === null) continue;

      const triggerSec = mins * 60 - offsetSec;
      if (triggerSec < 0) continue;
      if (currentSeconds >= triggerSec && currentSeconds < triggerSec + 180) {
        const alertId = `${cityClock.dateKey}_${key}_${settings.preAdhanOffsetMin}`;
        if (hasFiredAlert(alertId)) continue;

        markFiredAlert(alertId);
        const meta = PRAYER_META[key];
        const prayerName = isArabic ? meta.nameAr : meta.nameEn;
        const body =
          settings.preAdhanOffsetMin > 0
            ? isArabic
              ? `متبقي ${settings.preAdhanOffsetMin} دقائق على أذان ${prayerName}`
              : `${settings.preAdhanOffsetMin} minutes until ${prayerName}`
            : key === 'sunrise'
              ? isArabic
                ? 'حان الآن وقت الشروق'
                : 'Sunrise time has arrived'
              : isArabic
                ? `حان الآن موعد أذان ${prayerName}`
                : `It is now time for ${prayerName} Adhan`;

        sendAppNotification({
          title: t('appName') || 'سبّح',
          body,
          tag: `adhan-${alertId}`,
        });
        showToast(body, 'info');

        if (appSettings.vibration) {
          hapticService.trigger('complete');
        }

        if (settings.autoPlayAdhan && settings.preAdhanOffsetMin === 0 && key !== 'sunrise') {
          const targetMuezzin =
            key === 'fajr' && settings.useSeparateFajrAdhan
              ? settings.fajrMuezzinId
              : settings.muezzinId;
          void adhanAudioService.play(targetMuezzin, settings.volume);
        }
      }
    }
  }, [
    nowMs,
    todayTimings,
    settings.notificationsEnabled,
    settings.enabledPrayers,
    settings.preAdhanOffsetMin,
    settings.autoPlayAdhan,
    settings.muezzinId,
    settings.fajrMuezzinId,
    settings.useSeparateFajrAdhan,
    settings.volume,
    isArabic,
    showToast,
    appSettings.vibration,
    t,
  ]);

  // Arm exact timeout for the next upcoming prayer notification and refresh immediately on tab resume
  useEffect(() => {
    if (!settings.notificationsEnabled || !todayTimings) return;

    const cityClock = getNowInTimezone(Date.now(), todayTimings.timezone);
    const currentSeconds =
      cityClock.hours * 3600 + cityClock.minutes * 60 + cityClock.seconds;
    const offsetSec = settings.preAdhanOffsetMin * 60;

    let minWaitSec: number | null = null;
    for (const key of PRAYER_ORDER) {
      if (!settings.enabledPrayers[key]) continue;
      const mins = parseHHMMToMinutes(todayTimings.timings[key]);
      if (mins === null) continue;
      const triggerSec = mins * 60 - offsetSec;
      if (triggerSec > currentSeconds) {
        const diff = triggerSec - currentSeconds;
        if (minWaitSec === null || diff < minWaitSec) {
          minWaitSec = diff;
        }
      }
    }

    const exactTimer =
      minWaitSec !== null
        ? window.setTimeout(() => setNowMs(Date.now()), minWaitSec * 1000 + 80)
        : null;

    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        setNowMs(Date.now());
      }
    };
    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);

    return () => {
      if (exactTimer !== null) {
        window.clearTimeout(exactTimer);
      }
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
    };
  }, [
    todayTimings,
    settings.notificationsEnabled,
    settings.enabledPrayers,
    settings.preAdhanOffsetMin,
  ]);

  const refreshTimings = useCallback(() => {
    setRefreshTick((n) => n + 1);
  }, []);

  return (
    <AdhanContext.Provider
      value={{
        settings,
        location,
        selectedPresetId,
        cityNameAr,
        cityNameEn,
        isLoadingLocation,
        todayTimings,
        tomorrowTimings,
        tomorrowFajr,
        weekTimings,
        sunnahMilestones,
        loadingTimings,
        timingsError,
        isUsingOfflineCalc: Boolean(todayTimings?.isOfflineCalculated),
        nextPrayer,
        completedPrayersToday,
        completedPrayerCount,
        isAdhanPlaying: audioSnap.isPlaying,
        isAdhanPaused: audioSnap.isPaused,
        isAdhanLoading: audioSnap.isLoading,
        playingMuezzinId: audioSnap.activeMuezzinId,
        adhanCurrentTime: audioSnap.currentTime,
        adhanDuration: audioSnap.duration,
        usedFallbackChime: audioSnap.usedFallbackChime,
        updateSettings,
        updatePrayerOffset,
        resetPrayerOffsets,
        togglePrayerAlert,
        togglePrayerCompleted,
        toggleFavoriteMuezzin,
        selectCityPreset,
        setCustomCoordinates,
        requestLocation,
        refreshTimings,
        testAdhanAlert,
        playMuezzin,
        toggleMuezzinPlayback,
        pauseAdhan,
        resumeAdhan,
        seekAdhan,
        stopAdhan,
      }}
    >
      {children}
    </AdhanContext.Provider>
  );
}
