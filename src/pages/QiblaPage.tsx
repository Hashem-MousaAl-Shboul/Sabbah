import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Compass as CompassIcon,
  Crosshair,
  Info,
  MapPin,
  Navigation,
  Palette,
  RefreshCw,
  SlidersHorizontal,
  Sunrise,
  X,
} from 'lucide-react';
import { UnifiedHeader } from '@/components/UnifiedHeader';
import { CompassStylePicker } from '@/components/CompassStylePicker';
import { QIBLA_CITY_PRESETS, useQibla } from '@/hooks/useQibla';
import { useCompassStyleStore } from '@/hooks/useCompassStyleStore';
import { ARROW_COLORS, DIAL_STYLES } from '@/constants/compassThemes';
import {
  KAABA_LATITUDE,
  KAABA_LONGITUDE,
  formatDMSCoordinate,
  formatDecimalCoordinate,
  getCardinalDirectionLabel,
  normalizeAngle,
  type Coordinates,
} from '@/utils/qiblaUtils';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTheme } from '@/theme/useTheme';
import { hapticService } from '@/utils/hapticService';

const DIAL_SIZE = 280;
const DIAL_CENTER = DIAL_SIZE / 2;

const COMPASS_TICKS = Array.from({ length: 72 }, (_, i) => {
  const deg = i * 5;
  const isCardinal = deg % 90 === 0;
  const isMajor = deg % 30 === 0;
  const rad = ((deg - 90) * Math.PI) / 180;
  const rOuter = 120;
  const rInner = isCardinal ? 109 : isMajor ? 113 : 116;
  const rMarker = 114;
  return {
    deg,
    isCardinal,
    isMajor,
    x1: Number((DIAL_CENTER + rOuter * Math.cos(rad)).toFixed(2)),
    y1: Number((DIAL_CENTER + rOuter * Math.sin(rad)).toFixed(2)),
    x2: Number((DIAL_CENTER + rInner * Math.cos(rad)).toFixed(2)),
    y2: Number((DIAL_CENTER + rInner * Math.sin(rad)).toFixed(2)),
    mx: Number((DIAL_CENTER + rMarker * Math.cos(rad)).toFixed(2)),
    my: Number((DIAL_CENTER + rMarker * Math.sin(rad)).toFixed(2)),
  };
});

const DEGREE_LABELS = [30, 60, 120, 150, 210, 240, 300, 330].map((deg) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  const r = 99;
  return {
    deg,
    x: Number((DIAL_CENTER + r * Math.cos(rad)).toFixed(2)),
    y: Number((DIAL_CENTER + r * Math.sin(rad)).toFixed(2)),
  };
});

function formatTime24(time: string): string {
  return time || '--:--';
}

function getNextPrayerKey(times: {
  fajr: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}): string {
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const order: { key: keyof typeof times; val: string }[] = [
    { key: 'fajr', val: times.fajr },
    { key: 'dhuhr', val: times.dhuhr },
    { key: 'asr', val: times.asr },
    { key: 'maghrib', val: times.maghrib },
    { key: 'isha', val: times.isha },
  ];
  for (const item of order) {
    const [h, m] = item.val.split(':').map(Number);
    if (!Number.isNaN(h) && !Number.isNaN(m) && h * 60 + m > nowMins) {
      return item.key;
    }
  }
  return 'fajr';
}

interface VectorMapLayout {
  mode: 'local' | 'regional';
  userX: number;
  userY: number;
  kaabaX: number;
  kaabaY: number;
  ctrlX: number;
  ctrlY: number;
  arrowAngleDeg: number;
}

function computeVectorMapLayout(
  location: Coordinates | null,
  distanceKm: number,
  bearing: number
): VectorMapLayout {
  const W = 300;
  const H = 148;
  const cx = W / 2;
  const cy = H / 2;

  if (!location || distanceKm < 35) {
    const angleRad = ((bearing - 90) * Math.PI) / 180;
    const offset = Math.min(34, Math.max(0, distanceKm * 0.9));
    const userX = Number((cx - offset * Math.cos(angleRad)).toFixed(1));
    const userY = Number((cy - offset * Math.sin(angleRad)).toFixed(1));
    return {
      mode: 'local',
      userX,
      userY,
      kaabaX: cx,
      kaabaY: cy,
      ctrlX: (userX + cx) / 2,
      ctrlY: (userY + cy) / 2,
      arrowAngleDeg: bearing,
    };
  }

  // Aspect-preserving equirectangular projection around mid-latitude
  const midLat = (location.latitude + KAABA_LATITUDE) / 2;
  const cosLat = Math.max(0.25, Math.cos((midLat * Math.PI) / 180));

  let dLng = KAABA_LONGITUDE - location.longitude;
  if (dLng > 180) dLng -= 360;
  if (dLng < -180) dLng += 360;
  const dLat = KAABA_LATITUDE - location.latitude;

  const rawDx = dLng * cosLat;
  const rawDy = -dLat; // North is negative SVG Y

  const availW = W - 104;
  const availH = H - 64;
  const spanX = Math.max(Math.abs(rawDx), 0.001);
  const spanY = Math.max(Math.abs(rawDy), 0.001);
  const scale = Math.min(availW / spanX, availH / spanY);

  const halfDx = (rawDx * scale) / 2;
  const halfDy = (rawDy * scale) / 2;

  const userX = Number((cx - halfDx).toFixed(1));
  const userY = Number((cy - halfDy).toFixed(1));
  const kaabaX = Number((cx + halfDx).toFixed(1));
  const kaabaY = Number((cy + halfDy).toFixed(1));

  // Subtle upward great-circle-like curve perpendicular to line segment
  const dx = kaabaX - userX;
  const dy = kaabaY - userY;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const bend = Math.min(18, len * 0.14) * (ny <= 0 ? 1 : -1);
  const ctrlX = Number(((userX + kaabaX) / 2 + nx * bend).toFixed(1));
  const ctrlY = Number(((userY + kaabaY) / 2 + ny * bend).toFixed(1));

  // Tangent angle entering Kaaba for crisp directional arrow
  const tx = kaabaX - ctrlX;
  const ty = kaabaY - ctrlY;
  const arrowAngleDeg = normalizeAngle((Math.atan2(ty, tx) * 180) / Math.PI + 90);

  return {
    mode: 'regional',
    userX,
    userY,
    kaabaX,
    kaabaY,
    ctrlX,
    ctrlY,
    arrowAngleDeg,
  };
}

export function QiblaPage() {
  const { t, currentLanguage, isRTL } = useLanguageStore();
  const isArabicUi = currentLanguage === 'ar' || currentLanguage === 'ur';
  const theme = useTheme();
  const isDark = theme.isDarkLike;
  const isGolden = theme.isGolden;

  const {
    location,
    selectedPresetId,
    cityNameAr,
    cityNameEn,
    locationSource,
    locationError,
    qiblaBearing,
    heading,
    relativeAngle,
    signedDelta,
    distanceToKaaba,
    isAtKaaba,
    isAligned,
    accuracy,
    hasOrientationSensor,
    manualHeading,
    setManualHeading,
    isLoadingLocation,
    prayerTimes,
    prayerLoading,
    prayerError,
    requestLocation,
    selectCityPreset,
    setCustomCoordinates,
    requestOrientationPermission,
    refreshPrayerTimes,
  } = useQibla();

  const { dialStyle, arrowColor } = useCompassStyleStore();
  const styleOpt = DIAL_STYLES[dialStyle];
  const arrowOpt = ARROW_COLORS[arrowColor];

  const [showStylePicker, setShowStylePicker] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showCoordEditor, setShowCoordEditor] = useState(false);
  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');
  const [coordInputError, setCoordInputError] = useState<string | null>(null);

  const [faceStart, faceEnd] = isGolden
    ? ['#1A160C', '#0B0A07']
    : isDark
      ? styleOpt.faceGradientDark
      : styleOpt.faceGradientLight;
  const patternColor = isGolden
    ? 'rgba(245, 196, 81, 0.14)'
    : isDark
      ? styleOpt.patternColorDark
      : styleOpt.patternColorLight;

  const nextPrayerKey = prayerTimes ? getNextPrayerKey(prayerTimes) : null;
  const displayCityName = isArabicUi ? cityNameAr : cityNameEn || cityNameAr;

  const accuracyLabel =
    accuracy === 'high'
      ? t('accuracyHigh') || 'ممتازة'
      : accuracy === 'medium'
        ? t('accuracyMedium') || 'جيدة'
        : t('accuracyLow') || 'ضعيفة';

  const cardinalQiblaLabel = getCardinalDirectionLabel(qiblaBearing, isArabicUi);

  const turnGuidance = useMemo(() => {
    if (!location) return t('findingQibla') || 'جاري تحديد اتجاه القبلة...';
    if (isAtKaaba) {
      return isArabicUi ? 'أنت في رحاب الكعبة المشرفة' : 'You are at the Holy Kaaba';
    }
    if (isAligned) {
      return t('facingQibla') || 'أنت متجه نحو القبلة الآن';
    }
    const degTurn = Math.round(Math.abs(signedDelta));
    if (signedDelta > 0) {
      return isArabicUi
        ? `أدر الهاتف ${degTurn}° يميناً نحو مكة`
        : `Turn ${degTurn}° right toward Makkah`;
    }
    return isArabicUi
      ? `أدر الهاتف ${degTurn}° يساراً نحو مكة`
      : `Turn ${degTurn}° left toward Makkah`;
  }, [location, isAtKaaba, isAligned, signedDelta, isArabicUi, t]);

  const mapLayout = useMemo(
    () => computeVectorMapLayout(location, distanceToKaaba, qiblaBearing),
    [location, distanceToKaaba, qiblaBearing]
  );

  const prayerRows = prayerTimes
    ? [
        { key: 'fajr', label: t('fajr') || 'الفجر', value: prayerTimes.fajr },
        { key: 'sunrise', label: t('sunrise') || 'الشروق', value: prayerTimes.sunrise },
        { key: 'dhuhr', label: t('dhuhr') || 'الظهر', value: prayerTimes.dhuhr },
        { key: 'asr', label: t('asr') || 'العصر', value: prayerTimes.asr },
        { key: 'maghrib', label: t('maghrib') || 'المغرب', value: prayerTimes.maghrib },
        { key: 'isha', label: t('isha') || 'العشاء', value: prayerTimes.isha },
      ]
    : [];

  const handleOpenCoordEditor = () => {
    hapticService.trigger('select');
    if (!showCoordEditor && location) {
      setLatInput(String(location.latitude));
      setLngInput(String(location.longitude));
      setCoordInputError(null);
    }
    setShowCoordEditor((prev) => !prev);
  };

  const handleApplyCustomCoords = (e: FormEvent) => {
    e.preventDefault();
    const lat = Number(latInput.trim());
    const lng = Number(lngInput.trim());
    if (
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      setCoordInputError(
        isArabicUi
          ? 'أدخل خط عرض (-90 إلى 90) وخط طول (-180 إلى 180) صحيحين'
          : 'Enter valid latitude (-90 to 90) and longitude (-180 to 180)'
      );
      return;
    }
    setCustomCoordinates({ latitude: lat, longitude: lng });
    setCoordInputError(null);
    setShowCoordEditor(false);
  };

  // Qibla beacon position on the rotating compass rose (exact bearing clockwise from North)
  const qiblaBeaconRad = ((qiblaBearing - 90) * Math.PI) / 180;
  const qiblaBeaconX = Number((DIAL_CENTER + 109 * Math.cos(qiblaBeaconRad)).toFixed(2));
  const qiblaBeaconY = Number((DIAL_CENTER + 109 * Math.sin(qiblaBeaconRad)).toFixed(2));

  const hijriLabel = isArabicUi
    ? prayerTimes?.hijriDateAr || prayerTimes?.hijriDateEn
    : prayerTimes?.hijriDateEn || prayerTimes?.hijriDateAr;

  return (
    <div className="flex-1 flex flex-col pb-28">
      <UnifiedHeader
        title={t('qibla') || 'القبلة'}
        subtitle={
          displayCityName
            ? `${displayCityName} · ${qiblaBearing.toFixed(1)}°`
            : t('qiblaDirection') || 'اتجاه القبلة ومواقيت الصلاة'
        }
        leftAction={
          <button
            type="button"
            onClick={() => {
              hapticService.trigger('select');
              setShowInfoModal(true);
            }}
            className="w-11 h-11 rounded-2xl border flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
            style={{
              backgroundColor: isGolden
                ? 'rgba(245, 196, 81, 0.14)'
                : isDark
                  ? 'rgba(255,255,255,0.06)'
                  : 'rgba(27,67,50,0.06)',
              color: isGolden ? '#FFD166' : isDark ? '#FFFFFF' : '#1B4332',
              borderColor: isGolden ? 'rgba(245, 196, 81, 0.45)' : theme.border,
            }}
            aria-label={t('qiblaInfoTitle') || 'معلومات البوصلة'}
          >
            <Info size={19} />
          </button>
        }
        rightAction={
          <button
            type="button"
            onClick={() => {
              hapticService.trigger('select');
              setShowStylePicker(true);
            }}
            className="w-11 h-11 rounded-2xl flex items-center justify-center cursor-pointer transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
            style={{
              backgroundColor: isGolden ? '#F5C451' : '#D4A853',
              color: isGolden ? '#0B0A07' : '#173B2D',
            }}
            aria-label={t('compassStyle') || 'مظهر البوصلة'}
            title={t('compassStyle') || 'مظهر البوصلة'}
          >
            <Palette size={19} />
          </button>
        }
      />

      <main className="w-full max-w-[1080px] mx-auto px-4 flex-1 flex flex-col gap-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Location Bar + Compass Dial */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            {/* Location Preset & GPS Strip */}
            <section
              className="rounded-2xl p-4 border surface-card"
              style={{
                backgroundColor: theme.card,
                borderColor: theme.border,
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="min-w-0 flex items-center gap-2">
                  <MapPin size={16} color={theme.accent} className="shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate" style={{ color: theme.text }}>
                      {displayCityName ||
                        (locationSource === 'gps'
                          ? isArabicUi
                            ? 'موقعك عبر GPS'
                            : 'GPS Location'
                          : isArabicUi
                            ? 'إحداثيات مخصصة'
                            : 'Custom Coordinates')}
                    </p>
                    {location && (
                      <p
                        dir="ltr"
                        className="text-[11px] font-medium tabular-nums truncate"
                        style={{ color: theme.textSecondary }}
                      >
                        {formatDecimalCoordinate(location.latitude, 'lat', 4)} ·{' '}
                        {formatDecimalCoordinate(location.longitude, 'lng', 4)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleOpenCoordEditor}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                    style={{
                      borderColor: showCoordEditor ? theme.accent : theme.border,
                      backgroundColor: showCoordEditor ? theme.primaryLight : 'transparent',
                      color: showCoordEditor ? theme.accent : theme.textSecondary,
                    }}
                    aria-label={isArabicUi ? 'إدخال إحداثيات يدوياً' : 'Enter custom coordinates'}
                    title={isArabicUi ? 'إدخال إحداثيات يدوياً' : 'Enter custom coordinates'}
                  >
                    <SlidersHorizontal size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      hapticService.trigger('select');
                      requestLocation();
                    }}
                    disabled={isLoadingLocation}
                    className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                    style={{
                      backgroundColor: theme.primaryLight,
                      color: theme.accent,
                    }}
                  >
                    <Navigation size={13} className={isLoadingLocation ? 'animate-pulse' : ''} />
                    <span>{isLoadingLocation ? t('loading') : t('enableLocation') || 'تحديد موقعي'}</span>
                  </button>
                </div>
              </div>

              {locationError && (
                <div
                  className="mb-2.5 px-3 py-2 rounded-xl text-[11px] font-medium flex items-center gap-2 border"
                  style={{
                    backgroundColor: 'rgba(200, 79, 79, 0.1)',
                    borderColor: 'rgba(200, 79, 79, 0.35)',
                    color: isDark ? '#FCA5A5' : '#B91C1C',
                  }}
                >
                  <AlertCircle size={14} className="shrink-0" />
                  <span>
                    {locationError === 'denied'
                      ? t('locationPermissionDenied') ||
                        'تم رفض إذن الموقع. اختر مدينتك أدناه أو أدخل الإحداثيات.'
                      : isArabicUi
                        ? 'تعذر الوصول للموقع التلقائي. يمكنك اختيار مدينتك أو إدخال الإحداثيات.'
                        : 'Could not detect GPS location automatically. Choose a city below or enter coordinates.'}
                  </span>
                </div>
              )}

              {showCoordEditor && (
                <form
                  onSubmit={handleApplyCustomCoords}
                  className="mb-3 p-3 rounded-xl border space-y-2"
                  style={{
                    backgroundColor: theme.cardElevated,
                    borderColor: theme.border,
                  }}
                >
                  <div className="grid grid-cols-2 gap-2" dir="ltr">
                    <div>
                      <label
                        htmlFor="qibla-lat"
                        className="block text-[10.5px] font-bold mb-1"
                        style={{ color: theme.textSecondary }}
                      >
                        {isArabicUi ? 'خط العرض (Lat)' : 'Latitude'}
                      </label>
                      <input
                        id="qibla-lat"
                        type="number"
                        step="any"
                        min={-90}
                        max={90}
                        value={latInput}
                        onChange={(e) => setLatInput(e.target.value)}
                        placeholder="21.4225"
                        className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold tabular-nums bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                        style={{ borderColor: theme.border, color: theme.text }}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="qibla-lng"
                        className="block text-[10.5px] font-bold mb-1"
                        style={{ color: theme.textSecondary }}
                      >
                        {isArabicUi ? 'خط الطول (Lng)' : 'Longitude'}
                      </label>
                      <input
                        id="qibla-lng"
                        type="number"
                        step="any"
                        min={-180}
                        max={180}
                        value={lngInput}
                        onChange={(e) => setLngInput(e.target.value)}
                        placeholder="39.8262"
                        className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold tabular-nums bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                        style={{ borderColor: theme.border, color: theme.text }}
                      />
                    </div>
                  </div>
                  {coordInputError && (
                    <p className="text-[11px] font-semibold text-red-500">{coordInputError}</p>
                  )}
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCoordEditor(false)}
                      className="min-h-[34px] px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                      style={{ color: theme.textSecondary }}
                    >
                      {t('cancel') || 'إلغاء'}
                    </button>
                    <button
                      type="submit"
                      className="min-h-[34px] px-3.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer"
                      style={{
                        backgroundColor: theme.accent,
                        color: isGolden ? '#0B0A07' : '#173B2D',
                      }}
                    >
                      {isArabicUi ? 'تطبيق الإحداثيات' : 'Apply Coordinates'}
                    </button>
                  </div>
                </form>
              )}

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                {QIBLA_CITY_PRESETS.map((city) => {
                  const active = selectedPresetId === city.id;
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => selectCityPreset(city)}
                      className="shrink-0 min-h-[38px] px-3 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                      style={
                        active
                          ? {
                              backgroundColor: theme.accent,
                              color: isGolden ? '#0B0A07' : '#173B2D',
                              borderColor: theme.accent,
                            }
                          : {
                              borderColor: theme.border,
                              color: theme.textSecondary,
                            }
                      }
                    >
                      {isArabicUi ? city.nameAr : city.nameEn}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Alignment & Accuracy Status */}
            <div
              className="rounded-2xl px-4 py-3 flex items-center justify-between gap-3 border surface-card transition-colors"
              style={
                isAligned
                  ? {
                      backgroundColor: isGolden
                        ? 'rgba(245, 196, 81, 0.16)'
                        : 'rgba(45, 139, 111, 0.14)',
                      borderColor: isGolden ? '#FFD166' : '#2D8B6F',
                      color: isGolden ? '#FFD166' : '#2D8B6F',
                    }
                  : {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                      color: theme.textSecondary,
                    }
              }
            >
              <div className="flex items-center gap-2.5 text-xs font-extrabold min-w-0">
                {isAligned ? (
                  <CheckCircle2 size={18} className="shrink-0" />
                ) : (
                  <CompassIcon size={18} color={theme.accent} className="shrink-0" />
                )}
                <span className="truncate">{turnGuidance}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {hasOrientationSensor ? (
                  <span className="text-[11px] font-bold opacity-85 whitespace-nowrap tabular-nums">
                    {accuracyLabel}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      hapticService.trigger('select');
                      void requestOrientationPermission();
                    }}
                    className="min-h-[34px] px-3 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                    style={{
                      borderColor: theme.accent,
                      color: theme.accent,
                      backgroundColor: theme.primaryLight,
                    }}
                  >
                    {isArabicUi ? 'تفعيل البوصلة' : 'Enable compass'}
                  </button>
                )}
              </div>
            </div>

            {/* SVG Qibla Compass Dial */}
            <section className="flex flex-col items-center justify-center py-2">
              <div className="relative w-[296px] h-[296px] flex items-center justify-center">
                {/* Ambient Halo behind Compass */}
                <div
                  className="absolute inset-2 rounded-full pointer-events-none transition-all duration-500"
                  style={{
                    background: isAligned
                      ? isGolden
                        ? 'radial-gradient(circle, rgba(245, 196, 81, 0.24) 0%, transparent 72%)'
                        : 'radial-gradient(circle, rgba(45, 139, 111, 0.22) 0%, transparent 72%)'
                      : isDark || isGolden
                        ? 'radial-gradient(circle, rgba(212, 168, 83, 0.10) 0%, transparent 72%)'
                        : 'radial-gradient(circle, rgba(27, 67, 50, 0.08) 0%, transparent 72%)',
                  }}
                />
                <svg
                  width={DIAL_SIZE}
                  height={DIAL_SIZE}
                  viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
                  className="drop-shadow-xl relative z-10"
                  role="img"
                  aria-label={
                    isArabicUi
                      ? `بوصلة القبلة: زاوية ${qiblaBearing.toFixed(1)} درجة`
                      : `Qibla compass: bearing ${qiblaBearing.toFixed(1)} degrees`
                  }
                >
                  <defs>
                    <radialGradient id="dialFaceGrad" cx="50%" cy="45%" r="55%">
                      <stop offset="0%" stopColor={faceStart} />
                      <stop offset="100%" stopColor={faceEnd} />
                    </radialGradient>
                    <linearGradient id="outerRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={styleOpt.ringGradient[0]} />
                      <stop offset="100%" stopColor={styleOpt.ringGradient[1]} />
                    </linearGradient>
                  </defs>

                  {/* Outer bezel ring */}
                  <circle cx={DIAL_CENTER} cy={DIAL_CENTER} r={134} fill="url(#outerRingGrad)" />

                  {/* Fixed 12-o'clock device heading lubber notch */}
                  <polygon
                    points={`${DIAL_CENTER},15 ${DIAL_CENTER - 6},4 ${DIAL_CENTER + 6},4`}
                    fill={isAligned ? '#2D8B6F' : '#D4A853'}
                  />

                  {/* Compass face */}
                  <circle
                    cx={DIAL_CENTER}
                    cy={DIAL_CENTER}
                    r={124}
                    fill="url(#dialFaceGrad)"
                    stroke={isAligned ? '#2D8B6F' : '#D4A853'}
                    strokeWidth={isAligned ? 3.5 : 2}
                  />

                  {/* Theme-specific Islamic ornamental patterns */}
                  {styleOpt.pattern === 'geometric' && (
                    <g stroke={patternColor} strokeWidth={1.3} fill="none">
                      <circle cx={DIAL_CENTER} cy={DIAL_CENTER} r={86} />
                      <circle cx={DIAL_CENTER} cy={DIAL_CENTER} r={58} />
                      <polygon
                        points={`${DIAL_CENTER},54 226,${DIAL_CENTER} ${DIAL_CENTER},226 54,${DIAL_CENTER}`}
                      />
                      <polygon points="79,79 201,79 201,201 79,201" />
                    </g>
                  )}

                  {styleOpt.pattern === 'arabesque' && (
                    <g stroke={patternColor} strokeWidth={1.2} fill="none">
                      <circle cx={DIAL_CENTER} cy={DIAL_CENTER} r={84} />
                      <circle cx={DIAL_CENTER} cy={DIAL_CENTER} r={54} />
                      {[0, 30, 60, 90, 120, 150].map((deg) => (
                        <ellipse
                          key={deg}
                          cx={DIAL_CENTER}
                          cy={DIAL_CENTER}
                          rx={78}
                          ry={30}
                          transform={`rotate(${deg}, ${DIAL_CENTER}, ${DIAL_CENTER})`}
                        />
                      ))}
                    </g>
                  )}

                  {styleOpt.pattern === 'floral' && (
                    <g stroke={patternColor} strokeWidth={1.3} fill="none">
                      <circle cx={DIAL_CENTER} cy={DIAL_CENTER} r={84} />
                      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                        const rad = (deg * Math.PI) / 180;
                        const px = DIAL_CENTER + 46 * Math.cos(rad);
                        const py = DIAL_CENTER + 46 * Math.sin(rad);
                        return <circle key={deg} cx={px} cy={py} r={24} />;
                      })}
                    </g>
                  )}

                  {/* Inner ring (supports solid, dashed, dotted, double) */}
                  <circle
                    cx={DIAL_CENTER}
                    cy={DIAL_CENTER}
                    r={88}
                    fill="none"
                    stroke={styleOpt.innerRingColor}
                    strokeWidth={1.4}
                    strokeDasharray={
                      styleOpt.innerRingStyle === 'dashed'
                        ? '6 4'
                        : styleOpt.innerRingStyle === 'dotted'
                          ? '2 4'
                          : undefined
                    }
                  />
                  {styleOpt.innerRingStyle === 'double' && (
                    <circle
                      cx={DIAL_CENTER}
                      cy={DIAL_CENTER}
                      r={83}
                      fill="none"
                      stroke={styleOpt.innerRingColor}
                      strokeWidth={1}
                    />
                  )}

                  {/* Rotating Compass Card (North-oriented by heading) */}
                  <g
                    transform={`rotate(${-heading}, ${DIAL_CENTER}, ${DIAL_CENTER})`}
                    className="will-change-transform"
                  >
                    {COMPASS_TICKS.map((tick) => {
                      const fill = tick.isCardinal
                        ? '#D4A853'
                        : tick.isMajor
                          ? isDark
                            ? '#94A3B8'
                            : '#64748B'
                          : isDark
                            ? '#475569'
                            : '#CBD5E1';

                      if (tick.isCardinal && styleOpt.tickShape === 'diamond') {
                        return (
                          <polygon
                            key={tick.deg}
                            points={`${tick.mx},${tick.my - 4} ${tick.mx + 3.5},${tick.my} ${tick.mx},${tick.my + 4} ${tick.mx - 3.5},${tick.my}`}
                            fill="#D4A853"
                          />
                        );
                      }

                      if (tick.isCardinal && styleOpt.tickShape === 'star') {
                        return (
                          <circle
                            key={tick.deg}
                            cx={tick.mx}
                            cy={tick.my}
                            r={3.2}
                            fill="#D4A853"
                          />
                        );
                      }

                      return (
                        <line
                          key={tick.deg}
                          x1={tick.x1}
                          y1={tick.y1}
                          x2={tick.x2}
                          y2={tick.y2}
                          stroke={fill}
                          strokeWidth={tick.isCardinal ? 2.4 : tick.isMajor ? 1.5 : 0.9}
                          strokeLinecap="round"
                        />
                      );
                    })}

                    {/* Degree numbers cleanly spaced at r=99 */}
                    {DEGREE_LABELS.map((item) => (
                      <text
                        key={item.deg}
                        x={item.x}
                        y={item.y + 3}
                        textAnchor="middle"
                        fill={isDark ? '#7C8BA1' : '#64748B'}
                        fontSize={8.5}
                        fontWeight="600"
                        className="tabular-nums"
                      >
                        {item.deg}
                      </text>
                    ))}

                    {/* Cardinal letters cleanly inside ticks at r=94 (zero collision) */}
                    <text
                      x={DIAL_CENTER}
                      y={50}
                      textAnchor="middle"
                      fill="#C84F4F"
                      fontSize={13}
                      fontWeight="bold"
                    >
                      N
                    </text>
                    <text
                      x={234}
                      y={DIAL_CENTER + 4}
                      textAnchor="middle"
                      fill={isDark ? '#B9C3BD' : '#4E6359'}
                      fontSize={12}
                      fontWeight="bold"
                    >
                      E
                    </text>
                    <text
                      x={DIAL_CENTER}
                      y={238}
                      textAnchor="middle"
                      fill={isDark ? '#B9C3BD' : '#4E6359'}
                      fontSize={12}
                      fontWeight="bold"
                    >
                      S
                    </text>
                    <text
                      x={46}
                      y={DIAL_CENTER + 4}
                      textAnchor="middle"
                      fill={isDark ? '#B9C3BD' : '#4E6359'}
                      fontSize={12}
                      fontWeight="bold"
                    >
                      W
                    </text>

                    {/* True Qibla Azimuth Pin fixed to the Compass Card at qiblaBearing° */}
                    {location && !isAtKaaba && (
                      <circle
                        cx={qiblaBeaconX}
                        cy={qiblaBeaconY}
                        r={4.2}
                        fill={arrowOpt.color}
                        stroke="#FFFFFF"
                        strokeWidth={1.3}
                      />
                    )}
                  </g>

                  {/* Qibla Arrow Pointer (points directly to Kaaba relative to device heading) */}
                  <g
                    transform={`rotate(${relativeAngle}, ${DIAL_CENTER}, ${DIAL_CENTER})`}
                    className="will-change-transform"
                  >
                    <polygon
                      points={`${DIAL_CENTER},33 ${DIAL_CENTER + 11},${DIAL_CENTER} ${DIAL_CENTER},${DIAL_CENTER - 13} ${DIAL_CENTER - 11},${DIAL_CENTER}`}
                      fill={arrowOpt.color}
                    />
                    <polygon
                      points={`${DIAL_CENTER},216 ${DIAL_CENTER + 7},${DIAL_CENTER} ${DIAL_CENTER},${DIAL_CENTER + 10} ${DIAL_CENTER - 7},${DIAL_CENTER}`}
                      fill={arrowOpt.dimColor}
                      opacity={0.45}
                    />
                    {/* Kaaba emblem positioned cleanly along arrow shaft (zero overlap with N/E/S/W) */}
                    <rect
                      x={DIAL_CENTER - 8}
                      y={57}
                      width={16}
                      height={16}
                      rx={3}
                      fill="#171C29"
                      stroke="#D4A853"
                      strokeWidth={1.8}
                    />
                    <line
                      x1={DIAL_CENTER - 7}
                      y1={63}
                      x2={DIAL_CENTER + 7}
                      y2={63}
                      stroke="#D4A853"
                      strokeWidth={1.6}
                    />
                  </g>

                  {/* Center hub honoring styleOpt.centerShape */}
                  {styleOpt.centerShape === 'octagon' ? (
                    <polygon
                      points={`${DIAL_CENTER - 6},${DIAL_CENTER - 13} ${DIAL_CENTER + 6},${DIAL_CENTER - 13} ${DIAL_CENTER + 13},${DIAL_CENTER - 6} ${DIAL_CENTER + 13},${DIAL_CENTER + 6} ${DIAL_CENTER + 6},${DIAL_CENTER + 13} ${DIAL_CENTER - 6},${DIAL_CENTER + 13} ${DIAL_CENTER - 13},${DIAL_CENTER + 6} ${DIAL_CENTER - 13},${DIAL_CENTER - 6}`}
                      fill={arrowOpt.color}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  ) : styleOpt.centerShape === 'star' ? (
                    <polygon
                      points={`${DIAL_CENTER},${DIAL_CENTER - 15} ${DIAL_CENTER + 4},${DIAL_CENTER - 4} ${DIAL_CENTER + 15},${DIAL_CENTER} ${DIAL_CENTER + 4},${DIAL_CENTER + 4} ${DIAL_CENTER},${DIAL_CENTER + 15} ${DIAL_CENTER - 4},${DIAL_CENTER + 4} ${DIAL_CENTER - 15},${DIAL_CENTER} ${DIAL_CENTER - 4},${DIAL_CENTER - 4}`}
                      fill={arrowOpt.color}
                      stroke="#FFFFFF"
                      strokeWidth={1.8}
                    />
                  ) : (
                    <circle
                      cx={DIAL_CENTER}
                      cy={DIAL_CENTER}
                      r={13}
                      fill={arrowOpt.color}
                      stroke="#FFFFFF"
                      strokeWidth={2.4}
                    />
                  )}
                  <circle cx={DIAL_CENTER} cy={DIAL_CENTER} r={4.5} fill={arrowOpt.markerColor} />
                </svg>
              </div>

              {/* Desktop / No-Magnetometer Interactive Compass Simulation Control */}
              {!hasOrientationSensor && (
                <div
                  className="w-full max-w-[340px] mt-3 px-4 py-3 rounded-2xl border"
                  style={{
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  }}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold mb-1.5 tabular-nums">
                    <span style={{ color: theme.textSecondary }}>
                      {isArabicUi
                        ? `معاينة دوران البوصلة (${Math.round(manualHeading)}°)`
                        : `Compass preview (${Math.round(manualHeading)}°)`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        hapticService.trigger('select');
                        setManualHeading(0);
                        void requestOrientationPermission();
                      }}
                      className="hover:underline cursor-pointer"
                      style={{ color: theme.accent }}
                    >
                      {isArabicUi ? 'تصفير الشمال' : 'Reset North'}
                    </button>
                  </div>
                  <input
                    dir="ltr"
                    type="range"
                    min={0}
                    max={359}
                    value={manualHeading}
                    onChange={(e) => setManualHeading(Number(e.target.value))}
                    className="w-full accent-[#D4A853] cursor-pointer"
                    aria-label={isArabicUi ? 'تدوير البوصلة يدوياً' : 'Rotate compass manually'}
                  />
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Bearing Metrics + Exact Makkah Coordinates & True Vector Map + Prayer Times */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            {/* Key Qibla Metrics */}
            <section className="grid grid-cols-2 gap-3.5">
              <div
                className="rounded-2xl p-4 sm:p-5 border text-center surface-card"
                style={{
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                }}
              >
                <p className="text-xs font-bold mb-1.5" style={{ color: theme.textSecondary }}>
                  {t('qiblaDirection') || 'اتجاه القبلة'}
                </p>
                <p
                  dir="ltr"
                  className="text-3xl font-extrabold tabular-nums tracking-tight"
                  style={{ color: theme.accent }}
                >
                  {qiblaBearing.toFixed(1)}°
                </p>
                <p className="text-[11px] font-bold mt-1" style={{ color: theme.textSecondary }}>
                  {cardinalQiblaLabel}
                </p>
              </div>

              <div
                className="rounded-2xl p-4 sm:p-5 border text-center surface-card"
                style={{
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                }}
              >
                <p className="text-xs font-bold mb-1.5" style={{ color: theme.textSecondary }}>
                  {t('distanceToKaaba') || 'المسافة إلى الكعبة'}
                </p>
                <p className="text-3xl font-extrabold tabular-nums tracking-tight" style={{ color: theme.text }}>
                  {distanceToKaaba < 10
                    ? distanceToKaaba.toFixed(2)
                    : Math.round(distanceToKaaba).toLocaleString()}{' '}
                  <span className="text-xs font-bold">{t('km') || 'كم'}</span>
                </p>
                <p className="text-[11px] font-medium mt-1" style={{ color: theme.textSecondary }}>
                  WGS84 Geodesic
                </p>
              </div>
            </section>

            {/* Exact Makkah Coordinates & True Aspect Geodesic Vector Map */}
            <section
              className="rounded-2xl p-4 sm:p-5 border surface-card flex flex-col gap-3.5"
              style={{
                backgroundColor: theme.card,
                borderColor: theme.border,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Crosshair size={16} color={theme.accent} />
                  <h3 className="text-sm font-extrabold" style={{ color: theme.text }}>
                    {isArabicUi
                      ? 'إحداثيات القبلة نحو مكة المكرمة'
                      : 'Qibla Coordinates to Makkah'}
                  </h3>
                </div>
                <span
                  dir="ltr"
                  className="text-[11px] font-extrabold tabular-nums"
                  style={{ color: theme.accent }}
                >
                  {qiblaBearing.toFixed(2)}°
                </span>
              </div>

              {/* Exact Kaaba & User Coordinates Readout (Hairline-Divided) */}
              <div
                className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x rounded-xl overflow-hidden"
                style={{
                  backgroundColor: theme.cardElevated,
                  borderColor: theme.border,
                }}
              >
                <div className="px-3.5 py-2.5" style={{ borderColor: theme.border }}>
                  <p className="text-[11px] font-bold mb-0.5" style={{ color: theme.accent }}>
                    {t('kaaba') || 'الكعبة المشرفة'} · {t('makkah') || 'مكة المكرمة'}
                  </p>
                  <p
                    dir="ltr"
                    className="text-xs font-extrabold tabular-nums"
                    style={{ color: theme.text }}
                  >
                    {KAABA_LATITUDE.toFixed(6)}° N, {KAABA_LONGITUDE.toFixed(6)}° E
                  </p>
                  <p
                    dir="ltr"
                    className="text-[10.5px] font-medium tabular-nums mt-0.5"
                    style={{ color: theme.textSecondary }}
                  >
                    {formatDMSCoordinate(KAABA_LATITUDE, 'lat')} ·{' '}
                    {formatDMSCoordinate(KAABA_LONGITUDE, 'lng')}
                  </p>
                </div>

                <div className="px-3.5 py-2.5" style={{ borderColor: theme.border }}>
                  <p className="text-[11px] font-bold mb-0.5" style={{ color: theme.textSecondary }}>
                    {displayCityName || t('yourLocation') || 'موقعك'}
                  </p>
                  {location ? (
                    <>
                      <p
                        dir="ltr"
                        className="text-xs font-extrabold tabular-nums"
                        style={{ color: theme.text }}
                      >
                        {formatDecimalCoordinate(location.latitude, 'lat', 6)},{' '}
                        {formatDecimalCoordinate(location.longitude, 'lng', 6)}
                      </p>
                      <p
                        dir="ltr"
                        className="text-[10.5px] font-medium tabular-nums mt-0.5"
                        style={{ color: theme.textSecondary }}
                      >
                        {formatDMSCoordinate(location.latitude, 'lat')} ·{' '}
                        {formatDMSCoordinate(location.longitude, 'lng')}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs font-medium" style={{ color: theme.textSecondary }}>
                      {t('loading') || 'جاري التحميل...'}
                    </p>
                  )}
                </div>
              </div>

              {/* Aspect-Corrected True Bearing Vector Map */}
              <div className="flex flex-col items-center">
                <svg
                  width="100%"
                  height={148}
                  viewBox="0 0 300 148"
                  className="w-full max-w-[380px]"
                  role="img"
                  aria-label={
                    isArabicUi
                      ? 'خريطة المتجه الدقيق نحو مكة المكرمة'
                      : 'Accurate geodesic vector toward Makkah'
                  }
                >
                  <rect
                    x={2}
                    y={2}
                    width={296}
                    height={144}
                    rx={14}
                    fill={theme.cardElevated}
                    stroke={theme.border}
                  />

                  {/* Subtle geographic graticule grid */}
                  <g
                    stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(27,67,50,0.08)'}
                    strokeWidth={1}
                  >
                    <line x1={60} y1={10} x2={60} y2={138} />
                    <line x1={150} y1={10} x2={150} y2={138} />
                    <line x1={240} y1={10} x2={240} y2={138} />
                    <line x1={12} y1={42} x2={288} y2={42} />
                    <line x1={12} y1={74} x2={288} y2={74} />
                    <line x1={12} y1={106} x2={288} y2={106} />
                  </g>

                  {/* North indicator in top-right */}
                  <g transform="translate(275, 22)">
                    <circle
                      cx={0}
                      cy={0}
                      r={10}
                      fill="none"
                      stroke={theme.border}
                      strokeWidth={1}
                    />
                    <text
                      x={0}
                      y={3.5}
                      textAnchor="middle"
                      fontSize={9}
                      fontWeight="bold"
                      fill="#C84F4F"
                    >
                      N
                    </text>
                  </g>

                  {mapLayout.mode === 'local' && (
                    <g fill="none" stroke={theme.accent} strokeOpacity={0.22}>
                      <circle cx={mapLayout.kaabaX} cy={mapLayout.kaabaY} r={24} strokeDasharray="3 3" />
                      <circle cx={mapLayout.kaabaX} cy={mapLayout.kaabaY} r={46} strokeDasharray="3 3" />
                    </g>
                  )}

                  {/* Geodesic Qibla Arc from User -> Kaaba */}
                  {!isAtKaaba && (
                    <>
                      <path
                        d={`M ${mapLayout.userX} ${mapLayout.userY} Q ${mapLayout.ctrlX} ${mapLayout.ctrlY} ${mapLayout.kaabaX} ${mapLayout.kaabaY}`}
                        fill="none"
                        stroke={theme.accent}
                        strokeWidth={2.2}
                        strokeDasharray="5 4"
                      />
                      {/* Directional arrowhead arriving at Kaaba */}
                      <g
                        transform={`translate(${mapLayout.kaabaX}, ${mapLayout.kaabaY}) rotate(${mapLayout.arrowAngleDeg})`}
                      >
                        <polygon points="0,12 -4,20 4,20" fill={theme.accent} />
                      </g>
                    </>
                  )}

                  {/* User Location Marker */}
                  {!isAtKaaba && (
                    <g>
                      <circle
                        cx={mapLayout.userX}
                        cy={mapLayout.userY}
                        r={6}
                        fill="#3777A8"
                        stroke="#FFFFFF"
                        strokeWidth={2}
                      />
                      <text
                        x={mapLayout.userX}
                        y={mapLayout.userY > 110 ? mapLayout.userY - 12 : mapLayout.userY + 18}
                        textAnchor="middle"
                        fill={theme.textSecondary}
                        fontSize={10}
                        fontWeight="bold"
                      >
                        {displayCityName || t('yourLocation') || 'موقعك'}
                      </text>
                    </g>
                  )}

                  {/* Holy Kaaba Marker */}
                  <g>
                    <circle
                      cx={mapLayout.kaabaX}
                      cy={mapLayout.kaabaY}
                      r={14}
                      fill={theme.accent}
                      fillOpacity={0.14}
                    />
                    <rect
                      x={mapLayout.kaabaX - 8}
                      y={mapLayout.kaabaY - 8}
                      width={16}
                      height={16}
                      rx={3}
                      fill="#171C29"
                      stroke={theme.accent}
                      strokeWidth={2}
                    />
                    <line
                      x1={mapLayout.kaabaX - 7}
                      y1={mapLayout.kaabaY - 2}
                      x2={mapLayout.kaabaX + 7}
                      y2={mapLayout.kaabaY - 2}
                      stroke="#D4A853"
                      strokeWidth={1.6}
                    />
                    <text
                      x={mapLayout.kaabaX}
                      y={mapLayout.kaabaY > 110 ? mapLayout.kaabaY - 14 : mapLayout.kaabaY + 21}
                      textAnchor="middle"
                      fill={theme.accent}
                      fontSize={10.5}
                      fontWeight="bold"
                    >
                      {t('makkah') || 'مكة المكرمة'}
                    </text>
                  </g>
                </svg>
              </div>
            </section>

            {/* Prayer Times Card */}
            <section
              className="rounded-2xl p-4 sm:p-5 border surface-card"
              style={{
                backgroundColor: theme.card,
                borderColor: theme.border,
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <h3
                    className="text-base font-extrabold flex items-center gap-2"
                    style={{ color: theme.text }}
                  >
                    <Sunrise size={18} color={theme.accent} />
                    {t('prayerTimes') || 'مواقيت الصلاة'}
                  </h3>
                  {hijriLabel && (
                    <p className="text-xs mt-0.5" style={{ color: theme.textSecondary }}>
                      {hijriLabel}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    hapticService.trigger('select');
                    refreshPrayerTimes();
                  }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                  style={{ color: theme.textSecondary }}
                  aria-label={t('retry') || 'تحديث'}
                >
                  <RefreshCw size={16} className={prayerLoading ? 'animate-spin' : ''} />
                </button>
              </div>

              {prayerLoading && !prayerTimes ? (
                <p className="text-xs py-4 text-center" style={{ color: theme.textSecondary }}>
                  {t('loadingPrayerTimes') || 'جاري تحميل مواقيت الصلاة...'}
                </p>
              ) : prayerError && !prayerTimes ? (
                <div className="text-center py-4">
                  <p className="text-xs text-red-500 mb-2">
                    {t('prayerTimesError') || 'تعذر تحميل مواقيت الصلاة'}
                  </p>
                  <button
                    type="button"
                    onClick={refreshPrayerTimes}
                    className="min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                    style={{ backgroundColor: theme.accent, color: isGolden ? '#0B0A07' : '#173B2D' }}
                  >
                    {t('retry') || 'إعادة المحاولة'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {prayerRows.map((p) => {
                    const isNext = nextPrayerKey === p.key;
                    return (
                      <div
                        key={p.key}
                        className="rounded-xl p-2.5 text-center border flex flex-col items-center justify-center"
                        style={
                          isNext
                            ? {
                                borderColor: theme.accent,
                                backgroundColor: theme.primaryLight,
                              }
                            : {
                                borderColor: theme.border,
                                backgroundColor: theme.cardElevated,
                              }
                        }
                      >
                        <p
                          className="text-[11px] font-bold mb-0.5 truncate max-w-full"
                          style={{ color: isNext ? theme.accent : theme.textSecondary }}
                        >
                          {p.label}
                        </p>
                        <p
                          dir="ltr"
                          className="text-sm font-extrabold tabular-nums"
                          style={{ color: theme.text }}
                        >
                          {formatTime24(p.value)}
                        </p>
                        {isNext && (
                          <span
                            className="text-[9.5px] font-extrabold mt-0.5"
                            style={{ color: theme.accent }}
                          >
                            {t('nextPrayer') || (isArabicUi ? 'القادمة' : 'Next')}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      <CompassStylePicker visible={showStylePicker} onClose={() => setShowStylePicker(false)} />

      {/* Info Modal */}
      {showInfoModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowInfoModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-2xl p-5 border shadow-2xl"
            style={{
              backgroundColor: theme.card,
              color: theme.text,
              borderColor: theme.border,
            }}
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-extrabold">
                {t('calibrateCompassTitle') || 'معايرة البوصلة'}
              </h3>
              <button
                type="button"
                onClick={() => setShowInfoModal(false)}
                aria-label={t('close') || 'إغلاق'}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-xs opacity-85 leading-relaxed mb-3">
              {t('qiblaInfoText') ||
                'تعتمد دقة البوصلة على مستشعر الهاتف المغناطيسي وموقعك الجغرافي. يتم حساب اتجاه الكعبة المشرفة في مكة المكرمة وفق معادلة WGS84 الجيوديسية.'}
            </p>
            <p
              dir="ltr"
              className="text-[11px] font-bold tabular-nums mb-3 px-3 py-2 rounded-xl border"
              style={{ borderColor: theme.border, backgroundColor: theme.cardElevated }}
            >
              Kaaba: {KAABA_LATITUDE.toFixed(6)}° N, {KAABA_LONGITUDE.toFixed(6)}° E
            </p>
            <ul className="space-y-1.5 text-xs opacity-85 list-disc ps-4">
              <li>{t('calibrateStep1') || 'ابتعد عن الأجهزة المغناطيسية والمعادن'}</li>
              <li>{t('calibrateStep2') || 'حرّك الهاتف بشكل رقم 8 بالإنكليزية في الهواء'}</li>
              <li>{t('calibrateStep3') || 'وجّه الهاتف بشكل أفقي مستوٍ'}</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
