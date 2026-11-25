import { useCallback, useEffect, useRef, useState } from 'react';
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
  SABBAH_LOCATION_EVENT,
  readSharedLocation,
  writeSharedLocation,
  type SharedLocationPayload,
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

  const hasAbsoluteSensorRef = useRef(false);
  const smoothedHeadingRef = useRef<number | null>(null);
  const wasAlignedRef = useRef(false);

  // Sync live location changes made from Adhan screen
  useEffect(() => {
    const onLocationSync = (e: Event) => {
      const detail = (e as CustomEvent<{ payload: SharedLocationPayload; originId: string }>).detail;
      if (!detail || detail.originId === 'qibla' || !detail.payload) return;
      const p = detail.payload;
      setLocation(p.coords);
      setSelectedPresetId(p.presetId ?? null);
      setCityNameAr(p.cityNameAr ?? null);
      setCityNameEn(p.cityNameEn ?? null);
      setLocationSource(p.source ?? 'preset');
      setLocationError(null);
      setHasPermission(true);
      setIsLoadingLocation(false);
    };
    window.addEventListener(SABBAH_LOCATION_EVENT, onLocationSync);
    return () => window.removeEventListener(SABBAH_LOCATION_EVENT, onLocationSync);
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
        // Fallback to default Umm Al-Qura & Standard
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

  const requestLocation = useCallback(() => {
    setIsLoadingLocation(true);
    setLocationError(null);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setHasPermission(false);
      setIsLoadingLocation(false);
      setLocationError('unavailable');
      if (!location) {
        const fallback = QIBLA_CITY_PRESETS[3]; // Amman fallback
        setLocation(fallback.coords);
        setSelectedPresetId(fallback.id);
        setCityNameAr(fallback.nameAr);
        setCityNameEn(fallback.nameEn);
        setLocationSource('default');
      }
      return;
    }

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
        setLocationSource('gps');
        setLocationError(null);
        setHasPermission(true);
        setIsLoadingLocation(false);
        hapticService.trigger('select');
        writeSharedLocation(
          { coords, presetId: null, cityNameAr: null, cityNameEn: null, source: 'gps' },
          'qibla'
        );
      },
      (err) => {
        setHasPermission(false);
        setIsLoadingLocation(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError('denied');
        } else if (err.code === err.TIMEOUT) {
          setLocationError('timeout');
        } else {
          setLocationError('unavailable');
        }
        if (!location) {
          const fallback = QIBLA_CITY_PRESETS[3]; // Amman fallback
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
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 120_000 }
    );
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

  // Auto-request geolocation on mount if no saved location
  useEffect(() => {
    if (!saved) {
      requestLocation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (location) {
      void fetchPrayerTimes(location);
    }
  }, [location, fetchPrayerTimes]);

  // Listen to browser absolute DeviceOrientation when available
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const processOrientationEvent = (event: DeviceOrientationEvent, fromAbsoluteListener: boolean) => {
      const webkitEvent = event as DeviceOrientationEvent & {
        webkitCompassHeading?: number;
        webkitCompassAccuracy?: number;
      };

      const hasWebkitHeading =
        typeof webkitEvent.webkitCompassHeading === 'number' &&
        Number.isFinite(webkitEvent.webkitCompassHeading);
      const isAbsolute = fromAbsoluteListener || event.absolute === true;

      // Ignore relative gyro-only events that lack true/magnetic North reference
      if (!hasWebkitHeading && !isAbsolute) {
        return;
      }

      if (fromAbsoluteListener) {
        hasAbsoluteSensorRef.current = true;
      } else if (hasAbsoluteSensorRef.current && !hasWebkitHeading) {
        // Avoid duplicate updates if deviceorientationabsolute is active
        return;
      }

      let compassHeading: number | null = null;
      if (hasWebkitHeading) {
        compassHeading = normalizeAngle(webkitEvent.webkitCompassHeading!);
      } else if (typeof event.alpha === 'number' && Number.isFinite(event.alpha)) {
        const screenAngle =
          typeof window.screen?.orientation?.angle === 'number'
            ? window.screen.orientation.angle
            : 0;
        compassHeading = normalizeAngle(360 - event.alpha + screenAngle);
      }

      if (compassHeading === null || !Number.isFinite(compassHeading)) {
        return;
      }

      // Circular exponential smoothing to prevent 359° <-> 0° flicker and magnetic jitter
      const prev = smoothedHeadingRef.current;
      const smoothed =
        prev === null
          ? compassHeading
          : normalizeAngle(prev + angularDifference(compassHeading, prev) * 0.28);
      smoothedHeadingRef.current = smoothed;

      setHasOrientationSensor(true);
      setHeading(smoothed);

      if (typeof webkitEvent.webkitCompassAccuracy === 'number') {
        const acc = webkitEvent.webkitCompassAccuracy;
        setAccuracy(acc <= 15 ? 'high' : acc <= 35 ? 'medium' : 'low');
      } else {
        setAccuracy(isAbsolute ? 'high' : 'medium');
      }
    };

    const handleAbsolute = (e: Event) =>
      processOrientationEvent(e as DeviceOrientationEvent, true);
    const handleStandard = (e: DeviceOrientationEvent) =>
      processOrientationEvent(e, false);

    window.addEventListener('deviceorientationabsolute', handleAbsolute, true);
    window.addEventListener('deviceorientation', handleStandard, true);
    return () => {
      window.removeEventListener('deviceorientationabsolute', handleAbsolute, true);
      window.removeEventListener('deviceorientation', handleStandard, true);
    };
  }, []);

  const requestOrientationPermission = useCallback(async () => {
    try {
      const DevOrient = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (DevOrient && typeof DevOrient.requestPermission === 'function') {
        const result = await DevOrient.requestPermission();
        if (result === 'granted') {
          setHasOrientationSensor(true);
        }
      }
    } catch {
      // Ignore on unsupported browsers
    }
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

  // Trigger subtle completion haptic when entering Qibla alignment via sensor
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
    requestOrientationPermission,
    refreshPrayerTimes: () => {
      if (location) void fetchPrayerTimes(location);
    },
  };
}
