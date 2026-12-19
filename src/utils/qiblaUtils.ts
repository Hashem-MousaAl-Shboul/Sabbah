/**
 * Qibla utility functions — high-precision WGS84 geodesic bearing & distance calculations to the Holy Kaaba.
 * Exact Kaaba center coordinates (Al-Masjid Al-Haram, Makkah Al-Mukarramah):
 * 21.422487° N (21° 25' 20.95" N), 39.826206° E (39° 49' 34.34" E)
 */

export const KAABA_LATITUDE = 21.422487;
export const KAABA_LONGITUDE = 39.826206;

export const KAABA_COORDS: Coordinates = {
  latitude: KAABA_LATITUDE,
  longitude: KAABA_LONGITUDE,
};

// WGS84 Ellipsoid parameters
const WGS84_A = 6378137.0; // semi-major axis in meters
const WGS84_F = 1 / 298.257223563; // flattening
const WGS84_B = WGS84_A * (1 - WGS84_F); // semi-minor axis in meters

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface GeodesicResult {
  bearing: number; // Forward azimuth in degrees [0, 360)
  distanceKm: number; // Geodesic distance in kilometers
  isAtKaaba: boolean;
}

export function isValidCoordinates(coords: Partial<Coordinates> | null | undefined): coords is Coordinates {
  if (!coords) return false;
  const { latitude, longitude } = coords;
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

/**
 * Computes exact WGS84 geodesic forward azimuth (bearing) and distance using Vincenty's inverse formula,
 * with spherical great-circle fallback for nearly antipodal points.
 */
export function calculateVincenty(from: Coordinates, to: Coordinates): GeodesicResult {
  const φ1 = toRadians(from.latitude);
  const φ2 = toRadians(to.latitude);
  // Normalize longitude delta to the shortest path across the international date line.
  const L = toRadians((((to.longitude - from.longitude) + 540) % 360) - 180);
  const U1 = Math.atan((1 - WGS84_F) * Math.tan(φ1));
  const U2 = Math.atan((1 - WGS84_F) * Math.tan(φ2));

  const sinU1 = Math.sin(U1);
  const cosU1 = Math.cos(U1);
  const sinU2 = Math.sin(U2);
  const cosU2 = Math.cos(U2);

  // Coincident points check
  if (Math.abs(φ1 - φ2) < 1e-11 && Math.abs(L) < 1e-11) {
    return { bearing: 0, distanceKm: 0, isAtKaaba: true };
  }

  let λ = L;
  let λPrev: number;
  let iterLimit = 100;

  let sinσ = 0;
  let cosσ = 0;
  let σ = 0;
  let sinα = 0;
  let cosSqα = 0;
  let cos2σM = 0;

  do {
    const sinλ = Math.sin(λ);
    const cosλ = Math.cos(λ);

    sinσ = Math.sqrt(
      cosU2 * sinλ * (cosU2 * sinλ) +
        (cosU1 * sinU2 - sinU1 * cosU2 * cosλ) * (cosU1 * sinU2 - sinU1 * cosU2 * cosλ)
    );

    cosσ = sinU1 * sinU2 + cosU1 * cosU2 * cosλ;

    if (sinσ < 1e-15) {
      if (cosσ > 0) {
        return { bearing: 0, distanceKm: 0, isAtKaaba: true };
      }
      // Exact antipodes have no unique shortest azimuth; use the stable spherical fallback.
      const distanceKm = calculateSphericalDistance(from, to);
      const bearing = calculateSphericalBearing(from, to);
      return { bearing, distanceKm, isAtKaaba: distanceKm < 0.05 };
    }
    σ = Math.atan2(sinσ, cosσ);
    sinα = (cosU1 * cosU2 * sinλ) / sinσ;
    cosSqα = 1 - sinα * sinα;
    cos2σM = cosSqα !== 0 ? cosσ - (2 * sinU1 * sinU2) / cosSqα : 0;

    const C = (WGS84_F / 16) * cosSqα * (4 + WGS84_F * (4 - 3 * cosSqα));
    λPrev = λ;
    λ =
      L +
      (1 - C) *
        WGS84_F *
        sinα *
        (σ + C * sinσ * (cos2σM + C * cosσ * (-1 + 2 * cos2σM * cos2σM)));
  } while (Math.abs(λ - λPrev) > 1e-12 && --iterLimit > 0);

  // Spherical fallback if Vincenty fails to converge (nearly antipodal)
  if (iterLimit === 0) {
    const distanceKm = calculateSphericalDistance(from, to);
    const bearing = calculateSphericalBearing(from, to);
    return { bearing, distanceKm, isAtKaaba: distanceKm < 0.05 };
  }

  const uSq = (cosSqα * (WGS84_A * WGS84_A - WGS84_B * WGS84_B)) / (WGS84_B * WGS84_B);
  const A = 1 + (uSq / 16384) * (4096 + uSq * (-768 + uSq * (320 - 175 * uSq)));
  const B = (uSq / 1024) * (256 + uSq * (-128 + uSq * (74 - 47 * uSq)));
  const Δσ =
    B *
    sinσ *
    (cos2σM +
      (B / 4) *
        (cosσ * (-1 + 2 * cos2σM * cos2σM) -
          (B / 6) * cos2σM * (-3 + 4 * sinσ * sinσ) * (-3 + 4 * cos2σM * cos2σM)));

  const sMeters = WGS84_B * A * (σ - Δσ);
  const distanceKm = sMeters / 1000;

  const sinλ = Math.sin(λ);
  const cosλ = Math.cos(λ);
  const α1 = Math.atan2(cosU2 * sinλ, cosU1 * sinU2 - sinU1 * cosU2 * cosλ);
  const bearing = normalizeAngle(toDegrees(α1));

  return {
    bearing,
    distanceKm,
    isAtKaaba: distanceKm < 0.05,
  };
}

function calculateSphericalBearing(from: Coordinates, to: Coordinates): number {
  const φ1 = toRadians(from.latitude);
  const φ2 = toRadians(to.latitude);
  const Δλ = toRadians(to.longitude - from.longitude);

  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);

  return normalizeAngle(toDegrees(Math.atan2(y, x)));
}

function calculateSphericalDistance(from: Coordinates, to: Coordinates): number {
  const R = 6371.0088;
  const φ1 = toRadians(from.latitude);
  const φ2 = toRadians(to.latitude);
  const Δφ = toRadians(to.latitude - from.latitude);
  const Δλ = toRadians(to.longitude - from.longitude);

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

export function calculateBearing(from: Coordinates, to: Coordinates): number {
  return calculateVincenty(from, to).bearing;
}

export function getQiblaBearing(location: Coordinates): number {
  return calculateVincenty(location, KAABA_COORDS).bearing;
}

export function calculateDistance(from: Coordinates, to: Coordinates): number {
  return calculateVincenty(from, to).distanceKm;
}

export function getDistanceToKaaba(location: Coordinates): number {
  return calculateVincenty(location, KAABA_COORDS).distanceKm;
}

export function getQiblaMetrics(location: Coordinates): GeodesicResult {
  return calculateVincenty(location, KAABA_COORDS);
}

export function angularDifference(bearingA: number, bearingB: number): number {
  let diff = bearingA - bearingB;
  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;
  return diff;
}

export function normalizeAngle(angle: number): number {
  return ((angle % 360) + 360) % 360;
}
export interface CompassOrientationSample {
  alpha: number | null;
  absolute?: boolean;
  webkitCompassHeading?: number;
  screenAngle?: number;
}

export function getCompassHeadingFromSample(
  sample: CompassOrientationSample,
  fromAbsoluteEvent = false
): number | null {
  if (
    typeof sample.webkitCompassHeading === 'number' &&
    Number.isFinite(sample.webkitCompassHeading)
  ) {
    return normalizeAngle(sample.webkitCompassHeading);
  }

  if (!fromAbsoluteEvent && sample.absolute !== true) return null;
  if (typeof sample.alpha !== 'number' || !Number.isFinite(sample.alpha)) return null;

  const screenAngle =
    typeof sample.screenAngle === 'number' && Number.isFinite(sample.screenAngle)
      ? sample.screenAngle
      : 0;

  return normalizeAngle(360 - sample.alpha + screenAngle);
}

export function smoothCompassHeading(
  previous: number | null,
  next: number,
  factor = 0.28
): number {
  if (!Number.isFinite(next)) return previous === null ? 0 : normalizeAngle(previous);
  if (previous === null || !Number.isFinite(previous)) return normalizeAngle(next);

  const weight = Number.isFinite(factor) ? Math.min(1, Math.max(0, factor)) : 0.28;
  return normalizeAngle(previous + angularDifference(next, previous) * weight);
}


export function formatDecimalCoordinate(
  value: number,
  axis: 'lat' | 'lng',
  decimals = 4
): string {
  const abs = Math.abs(value).toFixed(decimals);
  const hemi = axis === 'lat' ? (value >= 0 ? 'N' : 'S') : value >= 0 ? 'E' : 'W';
  return `${abs}° ${hemi}`;
}

export function formatDMSCoordinate(value: number, axis: 'lat' | 'lng'): string {
  const abs = Math.abs(value);
  const deg = Math.floor(abs);
  const minFloat = (abs - deg) * 60;
  const min = Math.floor(minFloat);
  const sec = ((minFloat - min) * 60).toFixed(2);
  const hemi = axis === 'lat' ? (value >= 0 ? 'N' : 'S') : value >= 0 ? 'E' : 'W';
  return `${deg}° ${String(min).padStart(2, '0')}' ${sec.padStart(5, '0')}" ${hemi}`;
}

export function getCardinalDirectionLabel(bearing: number, isArabic: boolean): string {
  const norm = normalizeAngle(bearing);
  const dirsEn = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const dirsAr = [
    'شمال',
    'شمال شرق',
    'شرق',
    'جنوب شرق',
    'جنوب',
    'جنوب غرب',
    'غرب',
    'شمال غرب',
  ];
  const index = Math.round(norm / 45) % 8;
  return isArabic ? dirsAr[index] : dirsEn[index];
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function toDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}
