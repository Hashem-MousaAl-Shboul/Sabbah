import { describe, expect, it } from 'vitest';
import {
  KAABA_COORDS,
  angularDifference,
  getDistanceToKaaba,
  getQiblaBearing,
  isValidCoordinates,
} from '@/utils/qiblaUtils';
import { computeLocalPrayerTimings, computeSunnahMilestones } from '@/utils/prayerTimesCalculator';
import { parseHHMMToMinutes } from '@/constants/adhan';

describe('Qibla Geodesic & Offline Prayer Times', () => {
  it('validates coordinates and computes bearing toward Makkah accurately', () => {
    expect(isValidCoordinates({ latitude: 31.9539, longitude: 35.9106 })).toBe(true); // Amman
    expect(isValidCoordinates({ latitude: 95, longitude: 35 })).toBe(false);

    // Amman is NNW of Makkah, so Qibla bearing is roughly SSE (~160 deg)
    const ammanBearing = getQiblaBearing({ latitude: 31.9539, longitude: 35.9106 });
    expect(ammanBearing).toBeGreaterThan(150);
    expect(ammanBearing).toBeLessThan(170);

    const distanceKm = getDistanceToKaaba({ latitude: 31.9539, longitude: 35.9106 });
    expect(distanceKm).toBeGreaterThan(1150);
    expect(distanceKm).toBeLessThan(1300);

    expect(getDistanceToKaaba(KAABA_COORDS)).toBe(0);
    expect(angularDifference(350, 10)).toBe(-20);
  });

  it('computes strictly ordered daily prayer timings and Sunnah milestones offline', () => {
    const day = new Date(2026, 10, 26, 12, 0, 0);
    const result = computeLocalPrayerTimings(
      day,
      { latitude: 21.4225, longitude: 39.8262 }, // Makkah
      4, // Umm Al-Qura
      0, // Standard Shafi/Maliki/Hanbali
      'angle-based',
      3 // UTC+3
    );

    const fajr = parseHHMMToMinutes(result.timings.fajr)!;
    const sunrise = parseHHMMToMinutes(result.timings.sunrise)!;
    const dhuhr = parseHHMMToMinutes(result.timings.dhuhr)!;
    const asr = parseHHMMToMinutes(result.timings.asr)!;
    const maghrib = parseHHMMToMinutes(result.timings.maghrib)!;
    const isha = parseHHMMToMinutes(result.timings.isha)!;

    expect(fajr).toBeLessThan(sunrise);
    expect(sunrise).toBeLessThan(dhuhr);
    expect(dhuhr).toBeLessThan(asr);
    expect(asr).toBeLessThan(maghrib);
    expect(maghrib).toBeLessThan(isha);

    const milestones = computeSunnahMilestones(result.timings);
    expect(milestones.imsak).toMatch(/^\d{2}:\d{2}$/);
    expect(milestones.lastThird).toMatch(/^\d{2}:\d{2}$/);
  });
});
