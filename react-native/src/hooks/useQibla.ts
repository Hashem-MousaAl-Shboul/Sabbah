import { useCallback, useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { Magnetometer } from 'expo-sensors';
import {
  KAABA_LATITUDE,
  KAABA_LONGITUDE,
  angularDifference,
  getQiblaMetrics,
  isValidCoordinates,
  normalizeAngle,
  type Coordinates,
} from '@/utils/qiblaUtils';
import { hapticService } from '@/utils/hapticService';
import {
  readSharedLocation,
  subscribeSharedLocation,
  writeSharedLocation,
} from '@/utils/locationSync';
import { storage } from '@/utils/storage';

export type CompassAccuracy = 'high' | 'medium' | 'low' | 'unavailable';
export type LocationSource = 'gps' | 'preset' | 'manual' | 'default';
export type LocationErrorType = 'denied' | 'unavailable' | 'timeout' | null;

export interface PrayerTimesData {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  hijriDateAr?: string;
  hijriDateEn?: string;
}

export interface CityPreset {
  id: string;
  nameAr: string;
  nameEn: string;
  coords: Coordinates;
}

export const QIBLA_CITY_PRESETS: CityPreset[] = [
  { id: 'makkah', nameAr: 'مكة المكرمة', nameEn: 'Makkah', coords: { latitude: KAABA_LATITUDE, longitude: KAABA_LONGITUDE } },
  { id: 'madinah', nameAr: 'المدينة المنورة', nameEn: 'Madinah', coords: { latitude: 24.4672, longitude: 39.6112 } },
  { id: 'quds', nameAr: 'القدس', nameEn: 'Jerusalem', coords: { latitude: 31.7767, longitude: 35.2345 } },
  { id: 'amman', nameAr: 'عمّان', nameEn: 'Amman', coords: { latitude: 31.9454, longitude: 35.9284 } },
  { id: 'riyadh', nameAr: 'الرياض', nameEn: 'Riyadh', coords: { latitude: 24.7136, longitude: 46.6753 } },
  { id: 'cairo', nameAr: 'القاهرة', nameEn: 'Cairo', coords: { latitude: 30.0444, longitude: 31.2357 } },
  { id: 'dubai', nameAr: 'دبي', nameEn: 'Dubai', coords: { latitude: 25.2048, longitude: 55.2708 } },
  { id: 'istanbul', nameAr: 'إسطنبول', nameEn: 'Istanbul', coords: { latitude: 41.0082, longitude: 28.9784 } },
  { id: 'kuala_lumpur', nameAr: 'كوالالمبور', nameEn: 'Kuala Lumpur', coords: { latitude: 3.139, longitude: 101.6869 } },
  { id: 'jakarta', nameAr: 'جاكرتا', nameEn: 'Jakarta', coords: { latitude: -6.2088, longitude: 106.8456 } },
  { id: 'london', nameAr: 'لندن', nameEn: 'London', coords: { latitude: 51.5072, longitude: -0.1276 } },
  { id: 'new_york', nameAr: 'نيويورك', nameEn: 'New York', coords: { latitude: 40.7128, longitude: -74.006 } },
];

const ALIGNMENT_THRESHOLD_DEG = 5;

export function useQibla() {
  const saved = readSharedLocation();
  const [location, setLocation] = useState<Coordinates | null>(saved?.coords ?? null);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(saved?.presetId ?? null);
  const [cityNameAr, setCityNameAr] = useState<string | null>(saved?.cityNameAr ?? null);
  const [cityNameEn, setCityNameEn] = useState<string | null>(saved?.cityNameEn ?? null);
  const [locationSource, setLocationSource] = useState<LocationSource>(saved?.source ?? 'default');
  const [locationError, setLocationError] = useState<LocationErrorType>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(saved ? true : null);
  const [isLoadingLocation, setIsLoadingLocation] = useState<boolean>(!saved);

  const [heading, setHeading] = useState<number>(0);
  const [manualHeading, setManualHeading] = useState<number>(0);
  const [hasOrientationSensor, setHasOrientationSensor] = useState<boolean>(false);
  const [accuracy, setAccuracy] = useState<CompassAccuracy>('medium');

  const [prayerTimes, setPrayerTimes] = useState<PrayerTimesData | null>(null);
  const [prayerLoading, setPrayerLoading] = useState<boolean>(false);
  const [prayerError, setPrayerError] = useState<boolean>(false);

  const smoothedHeadingRef = useRef<number | null>(null);
  const wasAlignedRef = useRef(false);

  useEffect(() => {
    return subscribeSharedLocation(({ payload, originId }) => {
      if (originId === 'qibla' || !payload) return;
      setLocation(payload.coords);
      setSelectedPresetId(payload.presetId ?? null);
      setCityNameAr(payload.cityNameAr ?? null);
      setCityNameEn(payload.cityNameEn ?? null);
      setLocationSource(payload.source ?? 'preset');
      setLocationError(null);
      setHasPermission(true);
      setIsLoadingLocation(false);
    });
  }, []);

  const fetchPrayerTimes = useCallback(async (coords: Coordinates) => {
    setPrayerLoading(true);
    setPrayerError(false);
    try {
      const now = new Date();
      const dd = String(now.getDate()).padStart(2, '0');
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const yyyy = now.getFullYear();

      let method = 4;
      let school = 0;
      try {
        const rawAdhan = storage.getItem('adhan_settings_v1');
        if (rawAdhan) {
          const parsed = JSON.parse(rawAdhan) as {
            calculationMethod?: number;
            asrSchool?: number;
          };
          if (typeof parsed.calculationMethod === 'number') method = parsed.calculationMethod;
          if (typeof parsed.asrSchool === 'number') school = parsed.asrSchool;
        }
      } catch {
        // Fallback to Umm Al-Qura & Standard
      }

      const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${coords.latitude}&longitude=${coords.longitude}&method=${method}&school=${school}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Aladhan error');
      const json = (await res.json()) as {
        data?: {
          timings?: Record<string, string>;
          date?: {
            hijri?: {
              day?: string;
              month?: { ar?: string; en?: string };
              year?: string;
            };
          };
        };
      };
      const t = json.data?.timings;
      if (!t) throw new Error('No timings');
      const stripTz = (val?: string) => (val ? val.split(' ')[0] : '--:--');
      const hijri = json.data?.date?.hijri;
      const hijriDateAr = hijri
        ? `${hijri.day ?? ''} ${hijri.month?.ar ?? ''} ${hijri.year ?? ''} هـ`.trim()
        : undefined;
      const hijriDateEn = hijri
        ? `${hijri.day ?? ''} ${hijri.month?.en ?? ''} ${hijri.year ?? ''} AH`.trim()
        : undefined;

      setPrayerTimes({
        fajr: stripTz(t.Fajr),
        sunrise: stripTz(t.Sunrise),
        dhuhr: stripTz(t.Dhuhr),
        asr: stripTz(t.Asr),
        maghrib: stripTz(t.Maghrib),
        isha: stripTz(t.Isha),
        hijriDateAr,
        hijriDateEn,
      });
    } catch {
      setPrayerError(true);
    } finally {
      setPrayerLoading(false);
    }
  }, []);

  const requestLocation = useCallback(async () => {
    setIsLoadingLocation(true);
    setLocationError(null);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setHasPermission(false);
        setIsLoadingLocation(false);
        setLocationError('denied');
        if (!location) {
          const fallback = QIBLA_CITY_PRESETS[3];
          setLocation(fallback.coords);
          setSelectedPresetId(fallback.id);
          setCityNameAr(fallback.nameAr);
          setCityNameEn(fallback.nameEn);
          setLocationSource('default');
          writeSharedLocation(
            {
              coords: fallback.coords,
              presetId: fallback.id,
              cityNameAr: fallback.nameAr,
              cityNameEn: fallback.nameEn,
              source: 'default',
            },
            'qibla'
          );
        }
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coords: Coordinates = {
        latitude: Number(pos.coords.latitude.toFixed(6)),
        longitude: Number(pos.coords.longitude.toFixed(6)),
      };
      setLocation(coords);
      setSelectedPresetId(null);
      setCityNameAr(null);
      setCityNameEn(null);
      setLocationSource('gps');
      setLocationError(null);
      setHasPermission(true);
      setIsLoadingLocation(false);
      hapticService.trigger('select');
      writeSharedLocation(
        { coords, presetId: null, cityNameAr: null, cityNameEn: null, source: 'gps' },
        'qibla'
      );
    } catch {
      setHasPermission(false);
      setIsLoadingLocation(false);
      setLocationError('unavailable');
      if (!location) {
        const fallback = QIBLA_CITY_PRESETS[3];
        setLocation(fallback.coords);
        setSelectedPresetId(fallback.id);
        setCityNameAr(fallback.nameAr);
        setCityNameEn(fallback.nameEn);
        setLocationSource('default');
      }
    }
  }, [location]);

  const selectCityPreset = useCallback((preset: CityPreset) => {
    setLocation(preset.coords);
    setSelectedPresetId(preset.id);
    setCityNameAr(preset.nameAr);
    setCityNameEn(preset.nameEn);
    setLocationSource('preset');
    setLocationError(null);
    setHasPermission(true);
    setIsLoadingLocation(false);
    hapticService.trigger('select');
    writeSharedLocation(
      {
        coords: preset.coords,
        presetId: preset.id,
        cityNameAr: preset.nameAr,
        cityNameEn: preset.nameEn,
        source: 'preset',
      },
      'qibla'
    );
  }, []);

  const setCustomCoordinates = useCallback((coords: Coordinates, label?: string) => {
    if (!isValidCoordinates(coords)) return false;
    const normalized: Coordinates = {
      latitude: Number(coords.latitude.toFixed(6)),
      longitude: Number(coords.longitude.toFixed(6)),
    };
    const cleanLabel = label?.trim() || null;
    setLocation(normalized);
    setSelectedPresetId(null);
    setCityNameAr(cleanLabel);
    setCityNameEn(cleanLabel);
    setLocationSource('manual');
    setLocationError(null);
    setHasPermission(true);
    setIsLoadingLocation(false);
    hapticService.trigger('select');
    writeSharedLocation(
      {
        coords: normalized,
        presetId: null,
        cityNameAr: cleanLabel,
        cityNameEn: cleanLabel,
        source: 'manual',
      },
      'qibla'
    );
    return true;
  }, []);

  useEffect(() => {
    if (!saved) {
      void requestLocation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (location) {
      void fetchPrayerTimes(location);
    }
  }, [location, fetchPrayerTimes]);

  // Listen to device Magnetometer sensor (expo-sensors)
  useEffect(() => {
    let subscription: { remove: () => void } | null = null;
    let active = true;

    void (async () => {
      try {
        const available = await Magnetometer.isAvailableAsync();
        if (!available || !active) {
          setHasOrientationSensor(false);
          setAccuracy('unavailable');
          return;
        }
        Magnetometer.setUpdateInterval(120);
        subscription = Magnetometer.addListener((data) => {
          const { x, y } = data;
          if (!Number.isFinite(x) || !Number.isFinite(y)) return;
          let angle = Math.atan2(y, x) * (180 / Math.PI);
          angle = angle >= 0 ? angle : angle + 360;
          const compassHeading = normalizeAngle(90 - angle);

          const prev = smoothedHeadingRef.current;
          const smoothed =
            prev === null
              ? compassHeading
              : normalizeAngle(prev + angularDifference(compassHeading, prev) * 0.25);
          smoothedHeadingRef.current = smoothed;

          setHasOrientationSensor(true);
          setHeading(smoothed);
          const magnitude = Math.hypot(x, y, data.z || 0);
          setAccuracy(magnitude >= 20 && magnitude <= 70 ? 'high' : 'medium');
        });
      } catch {
        setHasOrientationSensor(false);
        setAccuracy('unavailable');
      }
    })();

    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);

  const activeHeading = hasOrientationSensor ? heading : manualHeading;
  const metrics = location ? getQiblaMetrics(location) : null;
  const qiblaBearing = metrics ? metrics.bearing : 0;
  const distanceToKaaba = metrics ? metrics.distanceKm : 0;
  const isAtKaaba = metrics ? metrics.isAtKaaba : false;

  const relativeAngle = normalizeAngle(qiblaBearing - activeHeading);
  const signedDelta = angularDifference(qiblaBearing, activeHeading);
  const isAligned =
    Boolean(location) && (isAtKaaba || Math.abs(signedDelta) <= ALIGNMENT_THRESHOLD_DEG);

  useEffect(() => {
    if (hasOrientationSensor && isAligned && !wasAlignedRef.current) {
      hapticService.trigger('complete');
    }
    wasAlignedRef.current = isAligned;
  }, [hasOrientationSensor, isAligned]);

  return {
    location,
    selectedPresetId,
    cityNameAr,
    cityNameEn,
    locationSource,
    locationError,
    qiblaBearing,
    heading: activeHeading,
    relativeAngle,
    signedDelta,
    distanceToKaaba,
    isAtKaaba,
    isAligned,
    accuracy,
    hasOrientationSensor,
    manualHeading,
    setManualHeading,
    hasPermission,
    isLoadingLocation,
    prayerTimes,
    prayerLoading,
    prayerError,
    requestLocation,
    selectCityPreset,
    setCustomCoordinates,
    refreshPrayerTimes: () => {
      if (location) void fetchPrayerTimes(location);
    },
  };
}
