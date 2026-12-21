import {
  getCalculationMethodMeta,
  minutesToHHMM,
  parseHHMMToMinutes,
  type AsrSchoolId,
  type CalculationMethodId,
  type HighLatitudeRule,
  type PrayerKey,
} from '@/constants/adhan';
import { type Coordinates } from '@/utils/qiblaUtils';

export interface SunnahMilestones {
  imsak: string;
  duhaStart: string;
  midnight: string;
  lastThird: string;
}

export interface ComputedDayTimings {
  dateKey: string;
  timings: Record<PrayerKey, string>;
  hijriDateAr?: string;
  hijriDateEn?: string;
  gregorianReadable?: string;
  gregorianShortAr?: string;
  gregorianShortEn?: string;
  dayNameAr?: string;
  dayNameEn?: string;
  timezone?: string;
  isOfflineCalculated?: boolean;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function dsin(d: number): number {
  return Math.sin(d * DEG_TO_RAD);
}
function dcos(d: number): number {
  return Math.cos(d * DEG_TO_RAD);
}
function dtan(d: number): number {
  return Math.tan(d * DEG_TO_RAD);
}
function darcsin(x: number): number {
  return Math.asin(Math.max(-1, Math.min(1, x))) * RAD_TO_DEG;
}
function darccos(x: number): number {
  return Math.acos(Math.max(-1, Math.min(1, x))) * RAD_TO_DEG;
}
function darctan2(y: number, x: number): number {
  return Math.atan2(y, x) * RAD_TO_DEG;
}
function darccot(x: number): number {
  return Math.atan(1 / x) * RAD_TO_DEG;
}

function fixAngle(a: number): number {
  return a - 360 * Math.floor(a / 360);
}
function fixHour(a: number): number {
  return a - 24 * Math.floor(a / 24);
}

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    b -
    1524.5
  );
}

function sunPosition(jd: number): { decl: number; eqTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * dsin(g) + 0.02 * dsin(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15;
  const eqTime = q / 15 - fixHour(RA);
  const decl = darcsin(dsin(e) * dsin(L));
  return { decl, eqTime };
}

function computeMidDay(jd: number, timeFraction: number): number {
  const { eqTime } = sunPosition(jd + timeFraction);
  return fixHour(12 - eqTime);
}

function sunAngleTime(
  jd: number,
  latitude: number,
  angle: number,
  timeFraction: number,
  direction: 'ccw' | 'cw'
): number {
  const { decl } = sunPosition(jd + timeFraction);
  const noon = computeMidDay(jd, timeFraction);
  const num = -dsin(angle) - dsin(decl) * dsin(latitude);
  const den = dcos(decl) * dcos(latitude);
  if (Math.abs(den) < 1e-6) return noon;
  const ratio = num / den;
  if (ratio <= -1 || ratio >= 1) {
    return direction === 'ccw' ? noon - 6 : noon + 6;
  }
  const t = darccos(ratio) / 15;
  return noon + (direction === 'ccw' ? -t : t);
}

function asrTime(jd: number, latitude: number, factor: number, timeFraction: number): number {
  const { decl } = sunPosition(jd + timeFraction);
  const angle = -darccot(factor + dtan(Math.abs(latitude - decl)));
  return sunAngleTime(jd, latitude, angle, timeFraction, 'cw');
}

function formatFloatHoursToHHMM(hours: number): string {
  const normalized = fixHour(hours + 0.5 / 60);
  const totalMinutes = Math.round(normalized * 60);
  return minutesToHHMM(totalMinutes);
}

/**
 * Estimates UTC offset in hours from longitude if an explicit timezone string isn't provided,
 * or computes exact timezone offset for the user's current browser environment / IANA zone.
 */
export function resolveTimezoneOffsetHours(date: Date, timeZone?: string): number {
  if (!timeZone) {
    return -date.getTimezoneOffset() / 60;
  }
  try {
    const utcStr = date.toLocaleString('en-US', { timeZone: 'UTC' });
    const tzStr = date.toLocaleString('en-US', { timeZone });
    const utcDate = new Date(utcStr);
    const tzDate = new Date(tzStr);
    return (tzDate.getTime() - utcDate.getTime()) / 3_600_000;
  } catch {
    return -date.getTimezoneOffset() / 60;
  }
}

export function getApproxTimezoneFromLongitude(longitude: number): number {
  return Math.round(longitude / 15);
}

export function formatHijriDates(date: Date): { ar?: string; en?: string } {
  try {
    const ar = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
    const en = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
    return { ar, en };
  } catch {
    return {};
  }
}

export function computeLocalPrayerTimings(
  date: Date,
  coords: Coordinates,
  methodId: CalculationMethodId,
  asrSchool: AsrSchoolId,
  highLatitudeRule: HighLatitudeRule = 'angle-based',
  timezoneOverrideHours?: number
): ComputedDayTimings {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  const tzHours =
    typeof timezoneOverrideHours === 'number'
      ? timezoneOverrideHours
      : -date.getTimezoneOffset() / 60;

  const jd = julianDate(year, month, day) - coords.longitude / (15 * 24);
  const method = getCalculationMethodMeta(methodId);
  const asrFactor = asrSchool === 1 ? 2 : 1;

  // Iterative refinement pass (standard 2-pass astronomical convergence)
  let fajrH = 5 / 24;
  let sunriseH = 6 / 24;
  let dhuhrH = 12 / 24;
  let asrH = 15 / 24;
  let sunsetH = 18 / 24;
  let ishaH = 19.5 / 24;

  for (let pass = 0; pass < 2; pass++) {
    fajrH = sunAngleTime(jd, coords.latitude, method.fajrAngle, fajrH / 24, 'ccw');
    sunriseH = sunAngleTime(jd, coords.latitude, 0.833, sunriseH / 24, 'ccw');
    dhuhrH = computeMidDay(jd, dhuhrH / 24) + 1 / 60; // slight Zawāl safety margin
    asrH = asrTime(jd, coords.latitude, asrFactor, asrH / 24);
    sunsetH = sunAngleTime(jd, coords.latitude, 0.833, sunsetH / 24, 'cw');
    ishaH = method.ishaAngle
      ? sunAngleTime(jd, coords.latitude, method.ishaAngle, ishaH / 24, 'cw')
      : sunsetH + (method.ishaMinutesAfterMaghrib ?? 90) / 60;
  }

  const offset = tzHours - coords.longitude / 15;
  fajrH += offset;
  sunriseH += offset;
  dhuhrH += offset;
  asrH += offset;
  sunsetH += offset;
  ishaH += offset;

  // High latitude adjustment
  const nightDuration = fixHour(sunriseH - sunsetH);
  if (nightDuration > 0) {
    const fajrPortion =
      highLatitudeRule === 'night-middle'
        ? 0.5
        : highLatitudeRule === 'one-seventh'
          ? 1 / 7
          : method.fajrAngle / 60;
    const fajrDiff = fixHour(sunriseH - fajrH);
    if (fajrDiff > nightDuration * fajrPortion) {
      fajrH = sunriseH - nightDuration * fajrPortion;
    }

    if (method.ishaAngle) {
      const ishaPortion =
        highLatitudeRule === 'night-middle'
          ? 0.5
          : highLatitudeRule === 'one-seventh'
            ? 1 / 7
            : method.ishaAngle / 60;
      const ishaDiff = fixHour(ishaH - sunsetH);
      if (ishaDiff > nightDuration * ishaPortion) {
        ishaH = sunsetH + nightDuration * ishaPortion;
      }
    }
  }

  const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const hijri = formatHijriDates(date);

  let dayNameAr = '';
  let dayNameEn = '';
  let gregorianShortAr = '';
  let gregorianShortEn = '';
  let gregorianReadable = '';
  try {
    dayNameAr = new Intl.DateTimeFormat('ar', { weekday: 'short' }).format(date);
    dayNameEn = new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date);
    gregorianShortAr = new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'short' }).format(date);
    gregorianShortEn = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short' }).format(date);
    gregorianReadable = new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    gregorianReadable = dateKey;
  }

  return {
    dateKey,
    timings: {
      fajr: formatFloatHoursToHHMM(fajrH),
      sunrise: formatFloatHoursToHHMM(sunriseH),
      dhuhr: formatFloatHoursToHHMM(dhuhrH),
      asr: formatFloatHoursToHHMM(asrH),
      maghrib: formatFloatHoursToHHMM(sunsetH),
      isha: formatFloatHoursToHHMM(ishaH),
    },
    hijriDateAr: hijri.ar,
    hijriDateEn: hijri.en,
    gregorianReadable,
    gregorianShortAr,
    gregorianShortEn,
    dayNameAr,
    dayNameEn,
    isOfflineCalculated: true,
  };
}

/**
 * Computes Islamic Sunnah daily/nighttime milestones from Fajr, Sunrise, Maghrib, and next Fajr.
 */
export function computeSunnahMilestones(
  timings: Record<PrayerKey, string>,
  nextFajrHHMM?: string | null
): SunnahMilestones {
  const fajrMins = parseHHMMToMinutes(timings.fajr) ?? 300;
  const sunriseMins = parseHHMMToMinutes(timings.sunrise) ?? 390;
  const maghribMins = parseHHMMToMinutes(timings.maghrib) ?? 1080;
  const nextFajrMins = parseHHMMToMinutes(nextFajrHHMM || timings.fajr) ?? fajrMins;

  const imsak = minutesToHHMM(fajrMins - 10);
  const duhaStart = minutesToHHMM(sunriseMins + 15);

  // Night spans from Maghrib until next day's Fajr
  const nightSpan = nextFajrMins + 1440 - maghribMins;
  const midnight = minutesToHHMM(maghribMins + nightSpan / 2);
  const lastThird = minutesToHHMM(maghribMins + (nightSpan * 2) / 3);

  return {
    imsak,
    duhaStart,
    midnight,
    lastThird,
  };
}

/**
 * Computes current clock time (year, month, day, hour, minute, second) in a given IANA timezone,
 * falling back smoothly to the local device clock if invalid or missing.
 */
export function getNowInTimezone(nowMs: number, timeZone?: string): {
  hours: number;
  minutes: number;
  seconds: number;
  dateKey: string;
} {
  const date = new Date(nowMs);
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).formatToParts(date);

      const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
      const rawHour = Number(get('hour'));
      return {
        hours: rawHour === 24 ? 0 : rawHour,
        minutes: Number(get('minute')),
        seconds: Number(get('second')),
        dateKey: `${get('year')}-${get('month')}-${get('day')}`,
      };
    } catch {
      // Fallback to local clock
    }
  }

  return {
    hours: date.getHours(),
    minutes: date.getMinutes(),
    seconds: date.getSeconds(),
    dateKey: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
  };
}
