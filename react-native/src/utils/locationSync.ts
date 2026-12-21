import { KAABA_LATITUDE, KAABA_LONGITUDE, isValidCoordinates, type Coordinates } from '@/utils/qiblaUtils';
import { storage } from '@/utils/storage';

export const SAVED_LOCATION_KEY = 'qibla_saved_location';

export type SharedLocationSource = 'gps' | 'preset' | 'manual' | 'default';

export interface SharedLocationPayload {
  coords: Coordinates;
  presetId?: string | null;
  cityNameAr?: string | null;
  cityNameEn?: string | null;
  source?: SharedLocationSource;
}

type LocationListener = (event: { payload: SharedLocationPayload; originId: string }) => void;
const listeners = new Set<LocationListener>();

export function readSharedLocation(): SharedLocationPayload | null {
  const raw = storage.getItem(SAVED_LOCATION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SharedLocationPayload & { cityName?: string };
    if (!isValidCoordinates(parsed?.coords)) return null;
    const isLegacyMakkah =
      parsed.presetId === 'makkah' ||
      parsed.cityName === 'مكة المكرمة' ||
      parsed.cityNameAr === 'مكة المكرمة';
    const coords = isLegacyMakkah
      ? { latitude: KAABA_LATITUDE, longitude: KAABA_LONGITUDE }
      : parsed.coords;
    return {
      coords,
      presetId: parsed.presetId ?? (isLegacyMakkah ? 'makkah' : null),
      cityNameAr: parsed.cityNameAr ?? parsed.cityName ?? null,
      cityNameEn: parsed.cityNameEn ?? null,
      source: parsed.source ?? (parsed.presetId || parsed.cityName ? 'preset' : 'gps'),
    };
  } catch {
    return null;
  }
}

export function writeSharedLocation(payload: SharedLocationPayload, originId: string): void {
  storage.setItem(SAVED_LOCATION_KEY, JSON.stringify(payload));
  listeners.forEach((listener) => {
    try {
      listener({ payload, originId });
    } catch {
      // Ignore subscriber errors
    }
  });
}

export function subscribeSharedLocation(listener: LocationListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
