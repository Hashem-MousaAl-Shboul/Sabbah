import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudSun,
  Compass,
  Copy,
  Headphones,
  Loader2,
  MapPin,
  Minus,
  Moon,
  Navigation,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Share2,
  Sliders,
  Square,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
} from 'lucide-react';
import { UnifiedHeader } from '@/components/UnifiedHeader';
import { MuezzinLibrarySection } from '@/components/MuezzinLibrarySection';
import {
  ADHAN_SUNNAH_STEPS,
  CALCULATION_METHODS,
  HIGH_LATITUDE_OPTIONS,
  POST_ADHAN_DUA,
  PRAYER_META,
  PRAYER_ORDER,
  PRE_ADHAN_OFFSETS,
  formatDurationShort,
  formatPrayerTime,
  getCalculationMethodMeta,
  parseHHMMToMinutes,
  type AsrSchoolId,
  type CalculationMethodId,
  type HighLatitudeRule,
  type ObligatoryPrayerKey,
  type PrayerKey,
} from '@/constants/adhan';
import { useAdhanStore } from '@/hooks/useAdhanStore';
import { QIBLA_CITY_PRESETS } from '@/hooks/useQibla';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useScreenRouter } from '@/hooks/useScreenRouter';
import { useDialog } from '@/hooks/useDialog';
import { useTheme } from '@/theme/useTheme';
import { formatAudioClock, getMuezzinById } from '@/utils/adhanAudioService';
import { computeSunnahMilestones, getNowInTimezone } from '@/utils/prayerTimesCalculator';
import {
  formatDecimalCoordinate,
  getCardinalDirectionLabel,
  getQiblaMetrics,
} from '@/utils/qiblaUtils';
import {
  getNotificationPermission,
  subscribeNotificationPermissionChange,
  type BrowserNotificationPermission,
} from '@/utils/notificationService';

type ScheduleViewTab = 'today' | 'tomorrow' | 'week';
type DuaTab = 'dua' | 'sunnah';

function getPrayerIcon(key: PrayerKey) {
  switch (key) {
    case 'fajr':
      return Moon;
    case 'sunrise':
      return Sunrise;
    case 'dhuhr':
      return Sun;
    case 'asr':
      return CloudSun;
    case 'maghrib':
      return Sunset;
    case 'isha':
      return Moon;
  }
}

export function AdhanPage() {
  const { currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const theme = useTheme();
  const { showToast } = useDialog();
  const isDark = theme.isDarkLike;
  const isGolden = theme.isGolden;

  const {
    settings,
    location,
    selectedPresetId,
    cityNameAr,
    cityNameEn,
    isLoadingLocation,
    todayTimings,
    tomorrowTimings,
    weekTimings,
    sunnahMilestones,
    loadingTimings,
    timingsError,
    isUsingOfflineCalc,
    nextPrayer,
    completedPrayersToday,
    completedPrayerCount,
    isAdhanPlaying,
    isAdhanPaused,
    isAdhanLoading,
    playingMuezzinId,
    adhanCurrentTime,
    adhanDuration,
    updateSettings,
    updatePrayerOffset,
    resetPrayerOffsets,
    togglePrayerAlert,
    togglePrayerCompleted,
    selectCityPreset,
    setCustomCoordinates,
    requestLocation,
    refreshTimings,
    playMuezzin,
    toggleMuezzinPlayback,
    stopAdhan,
  } = useAdhanStore();

  const [notifPermission, setNotifPermission] = useState<BrowserNotificationPermission>(() =>
    getNotificationPermission()
  );

  useEffect(() => {
    return subscribeNotificationPermissionChange(setNotifPermission);
  }, []);
  const { activeTab: routerTab, routeParams, clearRouteParams, navigateTo } = useScreenRouter();
  const [scheduleTab, setScheduleTab] = useState<ScheduleViewTab>('today');
  const [duaTab, setDuaTab] = useState<DuaTab>('dua');

  useEffect(() => {
    if (routerTab !== 'adhan') return;
    const section = routeParams.section;
    if (section === 'today' || section === 'tomorrow' || section === 'week') {
      setScheduleTab(section);
      clearRouteParams();
    }
  }, [routerTab, routeParams.section, clearRouteParams]);
  const [copiedDua, setCopiedDua] = useState(false);
  const [copiedSchedule, setCopiedSchedule] = useState(false);

  // Collapsible custom coordinates form
  const [showCustomCoords, setShowCustomCoords] = useState(false);
  const [customLat, setCustomLat] = useState(() => String(location.latitude));
  const [customLng, setCustomLng] = useState(() => String(location.longitude));
  const [customLabel, setCustomLabel] = useState('');

  // Collapsible manual prayer minute adjustments
  const [showOffsetControls, setShowOffsetControls] = useState(false);

  const displayCityName = isArabic ? cityNameAr : cityNameEn || cityNameAr;
  const hijriLabel = isArabic
    ? todayTimings?.hijriDateAr || todayTimings?.hijriDateEn
    : todayTimings?.hijriDateEn || todayTimings?.hijriDateAr;

  const nextPrayerMeta = nextPrayer ? PRAYER_META[nextPrayer.key] : null;
  const activeMuezzin = getMuezzinById(playingMuezzinId ?? settings.muezzinId);
  const showPlaybackBanner = Boolean(
    playingMuezzinId && (isAdhanPlaying || isAdhanPaused || isAdhanLoading)
  );
  const methodMeta = getCalculationMethodMeta(settings.calculationMethod);

  const qiblaMetrics = useMemo(() => getQiblaMetrics(location), [location]);
  const qiblaCardinal = useMemo(
    () => getCardinalDirectionLabel(qiblaMetrics.bearing, isArabic),
    [qiblaMetrics.bearing, isArabic]
  );

  const tomorrowMilestones = useMemo(() => {
    if (!tomorrowTimings) return null;
    return computeSunnahMilestones(tomorrowTimings.timings, tomorrowTimings.timings.fajr);
  }, [tomorrowTimings]);

  const hasAnyManualOffset = useMemo(
    () => PRAYER_ORDER.some((k) => (settings.prayerOffsets[k] || 0) !== 0),
    [settings.prayerOffsets]
  );

  const cityClock = getNowInTimezone(Date.now(), todayTimings?.timezone);
  const cityNowSeconds =
    cityClock.hours * 3600 + cityClock.minutes * 60 + cityClock.seconds;

  const handleCopyDua = async () => {
    const textToCopy =
      duaTab === 'dua'
        ? `${POST_ADHAN_DUA.arabic}\n(${POST_ADHAN_DUA.referenceAr})`
        : ADHAN_SUNNAH_STEPS.map((s) =>
            isArabic ? `${s.titleAr}\n${s.textAr}` : `${s.titleEn}\n${s.textEn}`
          ).join('\n\n');
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedDua(true);
      showToast(
        duaTab === 'dua'
          ? isArabic
            ? 'تم نسخ دعاء بعد الأذان'
            : 'Post-Adhan dua copied'
          : isArabic
            ? 'تم نسخ سنن سماع الأذان'
            : 'Adhan Sunnah steps copied',
        'success'
      );
      window.setTimeout(() => setCopiedDua(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopySchedule = async () => {
    if (!todayTimings) return;
    const cityTitle = displayCityName || (isArabic ? 'موقعي الحالي' : 'My Location');
    const lines = PRAYER_ORDER.map((k) => {
      const m = PRAYER_META[k];
      const name = isArabic ? m.nameAr : m.nameEn;
      const formatted = formatPrayerTime(todayTimings.timings[k], settings.timeFormat, isArabic);
      return `${name}: ${formatted}`;
    });
    const header = isArabic
      ? `مواقيت الصلاة — ${cityTitle}${hijriLabel ? ` (${hijriLabel})` : ''}`
      : `Prayer Times — ${cityTitle}${hijriLabel ? ` (${hijriLabel})` : ''}`;
    try {
      await navigator.clipboard.writeText(`${header}\n${lines.join('\n')}`);
      setCopiedSchedule(true);
      showToast(isArabic ? 'تم نسخ مواقيت الصلاة اليوم' : 'Today’s schedule copied', 'success');
      window.setTimeout(() => setCopiedSchedule(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleApplyCustomCoords = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(customLat);
    const lng = Number(customLng);
    const ok = setCustomCoordinates({ latitude: lat, longitude: lng }, customLabel);
    if (!ok) {
      showToast(
        isArabic
          ? 'يرجى إدخال خط عرض (-90 إلى 90) وخط طول (-180 إلى 180) صحيحين'
          : 'Enter valid latitude (-90..90) and longitude (-180..180)',
        'error'
      );
      return;
    }
    setShowCustomCoords(false);
    showToast(
      isArabic ? 'تم تحديث الإحداثيات ومواقيت الصلاة' : 'Custom coordinates applied',
      'success'
    );
  };

  const primaryButtonInk = isGolden || isDark ? '#0B0A07' : '#FFFDF9';
  const activeAccentInk = isGolden ? '#0B0A07' : '#173B2D';

  const displayedDayTimings = scheduleTab === 'tomorrow' ? tomorrowTimings : todayTimings;
  const displayedMilestones =
    scheduleTab === 'tomorrow' ? tomorrowMilestones : sunnahMilestones;

  return (
    <div className="flex-1 flex flex-col pb-22">
      <UnifiedHeader
        title={isArabic ? 'الأذان ومواقيت الصلاة' : 'Adhan & Prayer Times'}
        subtitle={
          displayCityName
            ? `${displayCityName}${hijriLabel ? ` · ${hijriLabel}` : ''}`
            : hijriLabel || (isArabic ? 'تنبيهات الأذان الدقيقة' : 'Accurate Prayer Alerts')
        }
        leftAction={
          <button
            type="button"
            onClick={() => (isAdhanPlaying ? stopAdhan() : void playMuezzin())}
            className="w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
            style={{
              backgroundColor: isAdhanPlaying
                ? theme.accent
                : isGolden
                  ? 'rgba(245, 196, 81, 0.14)'
                  : isDark
                    ? 'rgba(255,255,255,0.06)'
                    : 'rgba(27,67,50,0.06)',
              borderColor: isAdhanPlaying ? theme.accent : theme.border,
              color: isAdhanPlaying
                ? activeAccentInk
                : isGolden
                  ? '#FFD166'
                  : isDark
                    ? '#FFFFFF'
                    : '#1B4332',
            }}
            aria-label={
              isAdhanPlaying
                ? isArabic
                  ? 'إيقاف الأذان'
                  : 'Stop Adhan'
                : isArabic
                  ? 'تجربة صوت الأذان'
                  : 'Preview Adhan'
            }
            title={
              isAdhanPlaying
                ? isArabic
                  ? 'إيقاف الأذان'
                  : 'Stop Adhan'
                : isArabic
                  ? 'تجربة صوت الأذان'
                  : 'Preview Adhan'
            }
          >
            {isAdhanPlaying ? <Square size={15} fill="currentColor" /> : <Volume2 size={16} />}
          </button>
        }
        rightAction={
          <button
            type="button"
            onClick={refreshTimings}
            className="w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
            style={{
              backgroundColor: isGolden
                ? 'rgba(245, 196, 81, 0.14)'
                : isDark
                  ? 'rgba(255,255,255,0.06)'
                  : 'rgba(27,67,50,0.06)',
              borderColor: theme.border,
              color: isGolden ? '#FFD166' : isDark ? '#FFFFFF' : '#1B4332',
            }}
            aria-label={isArabic ? 'تحديث المواقيت' : 'Refresh prayer times'}
            title={isArabic ? 'تحديث المواقيت' : 'Refresh prayer times'}
          >
            <RefreshCw size={15} className={loadingTimings ? 'animate-spin' : ''} />
          </button>
        }
      />

      <main className="w-full max-w-5xl mx-auto px-3 sm:px-6 flex-1 flex flex-col gap-3">
        {/* Active Adhan Playback Banner */}
        {showPlaybackBanner && (
          <section
            className="rounded-xl p-3 border flex flex-wrap items-center justify-between gap-2.5 surface-card"
            style={{
              backgroundColor: theme.primaryLight,
              borderColor: theme.accent,
            }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: theme.accent, color: primaryButtonInk }}
              >
                <Headphones size={16} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[11px] font-bold" style={{ color: theme.accent }}>
                    {isAdhanLoading
                      ? isArabic
                        ? 'جاري التحميل...'
                        : 'Loading...'
                      : isAdhanPlaying
                        ? isArabic
                          ? 'يرفع الآن صوت الأذان'
                          : 'Adhan Playing Now'
                        : isArabic
                          ? 'الأذان متوقف مؤقتاً'
                          : 'Adhan Paused'}
                  </p>
                  {adhanDuration > 0 && (
                    <span
                      dir="ltr"
                      className="text-[10.5px] font-bold tabular-nums"
                      style={{ color: theme.textSecondary }}
                    >
                      {formatAudioClock(adhanCurrentTime)} / {formatAudioClock(adhanDuration)}
                    </span>
                  )}
                </div>
                <p className="text-xs font-extrabold truncate" style={{ color: theme.text }}>
                  {isArabic ? activeMuezzin.nameAr : activeMuezzin.nameEn}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void toggleMuezzinPlayback(activeMuezzin.id)}
                className="min-h-[34px] px-2.5 py-1.5 rounded-lg border text-[11px] font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                style={{
                  borderColor: theme.border,
                  backgroundColor: theme.cardElevated,
                  color: theme.text,
                }}
              >
                {isAdhanLoading ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : isAdhanPlaying ? (
                  <Pause size={14} fill="currentColor" />
                ) : (
                  <Play size={14} fill="currentColor" />
                )}
                <span>
                  {isAdhanPlaying
                    ? isArabic
                      ? 'إيقاف مؤقت'
                      : 'Pause'
                    : isArabic
                      ? 'متابعة'
                      : 'Resume'}
                </span>
              </button>
              <button
                type="button"
                onClick={stopAdhan}
                className="min-h-[34px] px-3 py-1.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: theme.accent,
                  color: activeAccentInk,
                }}
              >
                <Square size={12} fill="currentColor" />
                <span>{isArabic ? 'إيقاف' : 'Stop'}</span>
              </button>
            </div>
          </section>
        )}

        {/* Hero Next-Prayer Countdown Banner */}
        <section
          className="rounded-2xl p-4 sm:p-5 border surface-hero relative overflow-hidden"
          style={{
            background: isGolden
              ? 'linear-gradient(135deg, #251E0E 0%, #161208 100%)'
              : isDark
                ? 'linear-gradient(135deg, #1D2926 0%, #141926 100%)'
                : 'linear-gradient(135deg, #173B2D 0%, #102B20 100%)',
            borderColor: isGolden ? 'rgba(245, 196, 81, 0.32)' : 'rgba(212, 168, 83, 0.24)',
            color: '#FFFDF9',
          }}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 relative z-10">
            <div className="space-y-1.5">
              <p
                className="text-[11px] font-extrabold tracking-wide"
                style={{ color: isGolden ? '#FFD166' : '#E8BE67' }}
              >
                {nextPrayer
                  ? isArabic
                    ? nextPrayer.isTomorrow
                      ? 'الصلاة القادمة (غداً)'
                      : 'الصلاة القادمة'
                    : nextPrayer.isTomorrow
                      ? 'Next Prayer (Tomorrow)'
                      : 'Next Prayer'
                  : isArabic
                    ? 'مواقيت الصلاة اليومية'
                    : 'Daily Prayer Schedule'}
              </p>

              <div className="flex items-baseline gap-2.5 flex-wrap">
                <h2 className="text-2xl sm:text-3xl font-extrabold heading-balance text-[#FFFDF9]">
                  {nextPrayerMeta
                    ? isArabic
                      ? nextPrayerMeta.nameAr
                      : nextPrayerMeta.nameEn
                    : loadingTimings
                      ? isArabic
                        ? 'جاري التحميل...'
                        : 'Loading...'
                      : '--'}
                </h2>
                {nextPrayer && (
                  <span
                    dir="ltr"
                    className="text-lg sm:text-xl font-bold tabular-nums text-white/80"
                  >
                    {formatPrayerTime(nextPrayer.time24, settings.timeFormat, isArabic)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs flex-wrap text-white/75">
                {hijriLabel && <span>{hijriLabel}</span>}
                {hijriLabel && todayTimings?.gregorianReadable && <span aria-hidden="true">·</span>}
                {todayTimings?.gregorianReadable && (
                  <span dir="ltr">{todayTimings.gregorianReadable}</span>
                )}
                <span aria-hidden="true">·</span>
                <span
                  className="tabular-nums font-bold"
                  style={{ color: isGolden ? '#FFD166' : '#E8BE67' }}
                >
                  {isArabic
                    ? `أنجزت ${completedPrayerCount} من ٥ صلوات اليوم`
                    : `${completedPrayerCount}/5 prayers logged`}
                </span>
                {isUsingOfflineCalc && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isArabic ? 'حساب فلكي محلي' : 'Local astronomical calculation'}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-col md:items-end gap-2">
              {nextPrayer && (
                <div className="flex flex-col md:items-end gap-0.5">
                  <span className="text-[10.5px] font-bold text-white/70">
                    {isArabic ? 'الوقت المتبقي للأذان' : 'Time Remaining'}
                  </span>
                  <p
                    dir="ltr"
                    className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums"
                    style={{ color: isGolden ? '#FFD166' : '#E8BE67' }}
                  >
                    {nextPrayer.formattedCountdown}
                  </p>
                </div>
              )}

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => void handleCopySchedule()}
                  disabled={!todayTimings}
                  className="min-h-[36px] px-3 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap transition-colors"
                  style={{
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    color: '#FFFDF9',
                  }}
                >
                  {copiedSchedule ? (
                    <Check size={13} color={isGolden ? '#FFD166' : '#E8BE67'} />
                  ) : (
                    <Share2 size={13} color={isGolden ? '#FFD166' : '#E8BE67'} />
                  )}
                  <span>{isArabic ? 'نسخ جدول اليوم' : 'Share Schedule'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => (isAdhanPlaying ? stopAdhan() : void playMuezzin())}
                  className="min-h-[36px] px-3.5 py-1 rounded-xl text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-transform active:scale-[0.98]"
                  style={{
                    backgroundColor: isGolden ? '#F5C451' : '#D4A853',
                    color: isGolden ? '#0B0A07' : '#173B2D',
                  }}
                >
                  {isAdhanPlaying ? (
                    <>
                      <Square size={11} fill="currentColor" />
                      <span>{isArabic ? 'إيقاف الصوت' : 'Stop Adhan'}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 size={13} />
                      <span>{isArabic ? 'سماع المؤذن' : 'Play Adhan'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {nextPrayer && (
            <div className="mt-3.5 relative z-10">
              <div
                className="w-full h-1.5 rounded-full overflow-hidden"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.14)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${nextPrayer.progressPercent.toFixed(1)}%`,
                    backgroundColor: isGolden ? '#FFD166' : '#E8BE67',
                  }}
                />
              </div>
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          {/* Primary Column: Location Strip + Multi-Day Prayer Schedule */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            {/* Location, Qibla Link & City Preset Selector */}
            <section
              className="rounded-2xl p-3 border surface-card space-y-2.5"
              style={{
                backgroundColor: theme.card,
                borderColor: theme.border,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex items-center gap-2">
                  <MapPin size={15} color={theme.accent} className="shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate" style={{ color: theme.text }}>
                      {displayCityName || (isArabic ? 'موقعك الحالي (GPS)' : 'Current GPS Location')}
                    </p>
                    <p
                      dir="ltr"
                      className="text-[10.5px] font-medium tabular-nums truncate"
                      style={{ color: theme.textSecondary }}
                    >
                      {formatDecimalCoordinate(location.latitude, 'lat', 3)} ·{' '}
                      {formatDecimalCoordinate(location.longitude, 'lng', 3)}
                      {todayTimings?.timezone ? ` · ${todayTimings.timezone}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setCustomLat(String(location.latitude));
                      setCustomLng(String(location.longitude));
                      setCustomLabel(displayCityName || '');
                      setShowCustomCoords((v) => !v);
                    }}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border text-[10.5px] font-bold cursor-pointer whitespace-nowrap"
                    style={{
                      borderColor: showCustomCoords ? theme.accent : theme.border,
                      backgroundColor: theme.cardElevated,
                      color: theme.textSecondary,
                    }}
                  >
                    {isArabic ? 'إحداثيات' : 'Coords'}
                  </button>

                  <button
                    type="button"
                    onClick={requestLocation}
                    disabled={isLoadingLocation}
                    className="min-h-[34px] flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: theme.primaryLight,
                      color: theme.accent,
                    }}
                  >
                    <Navigation size={13} className={isLoadingLocation ? 'animate-pulse' : ''} />
                    <span>
                      {isLoadingLocation
                        ? isArabic
                          ? 'جاري التحديد...'
                          : 'Locating...'
                        : isArabic
                          ? 'تحديد موقعي'
                          : 'Use GPS'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Qibla Metrics Bridge */}
              <div
                className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t text-[11.5px]"
                style={{ borderColor: theme.border }}
              >
                <div className="flex items-center gap-2 min-w-0" style={{ color: theme.textSecondary }}>
                  <Compass size={14} color={theme.accent} className="shrink-0" />
                  <span className="tabular-nums truncate">
                    {isArabic
                      ? `اتجاه القبلة: ${qiblaMetrics.bearing.toFixed(1)}° (${qiblaCardinal}) · المسافة: ${Math.round(qiblaMetrics.distanceKm).toLocaleString('en-US')} كم`
                      : `Qibla: ${qiblaMetrics.bearing.toFixed(1)}° (${qiblaCardinal}) · ${Math.round(qiblaMetrics.distanceKm).toLocaleString('en-US')} km to Kaaba`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('qibla', { type: 'tabs' })}
                  className="text-[11px] font-extrabold hover:underline whitespace-nowrap cursor-pointer"
                  style={{ color: theme.accent }}
                >
                  {isArabic ? 'فتح البوصلة ←' : 'Open Qibla →'}
                </button>
              </div>

              {/* Collapsible Manual Coordinates Form */}
              {showCustomCoords && (
                <form
                  onSubmit={handleApplyCustomCoords}
                  className="p-3 rounded-xl border space-y-2.5"
                  style={{
                    backgroundColor: theme.cardElevated,
                    borderColor: theme.border,
                  }}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label
                        htmlFor="adhan-custom-lat"
                        className="block text-[10.5px] font-bold mb-1"
                        style={{ color: theme.textSecondary }}
                      >
                        {isArabic ? 'خط العرض (Latitude)' : 'Latitude'}
                      </label>
                      <input
                        id="adhan-custom-lat"
                        dir="ltr"
                        type="number"
                        step="any"
                        value={customLat}
                        onChange={(e) => setCustomLat(e.target.value)}
                        className="w-full min-h-[38px] px-2.5 rounded-lg border text-xs font-bold tabular-nums"
                        style={{
                          backgroundColor: theme.card,
                          borderColor: theme.border,
                          color: theme.text,
                        }}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="adhan-custom-lng"
                        className="block text-[10.5px] font-bold mb-1"
                        style={{ color: theme.textSecondary }}
                      >
                        {isArabic ? 'خط الطول (Longitude)' : 'Longitude'}
                      </label>
                      <input
                        id="adhan-custom-lng"
                        dir="ltr"
                        type="number"
                        step="any"
                        value={customLng}
                        onChange={(e) => setCustomLng(e.target.value)}
                        className="w-full min-h-[38px] px-2.5 rounded-lg border text-xs font-bold tabular-nums"
                        style={{
                          backgroundColor: theme.card,
                          borderColor: theme.border,
                          color: theme.text,
                        }}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="adhan-custom-label"
                        className="block text-[10.5px] font-bold mb-1"
                        style={{ color: theme.textSecondary }}
                      >
                        {isArabic ? 'اسم المدينة (اختياري)' : 'City Name (Optional)'}
                      </label>
                      <input
                        id="adhan-custom-label"
                        type="text"
                        value={customLabel}
                        onChange={(e) => setCustomLabel(e.target.value)}
                        placeholder={isArabic ? 'مثال: إربد' : 'e.g. Irbid'}
                        className="w-full min-h-[38px] px-2.5 rounded-lg border text-xs font-bold"
                        style={{
                          backgroundColor: theme.card,
                          borderColor: theme.border,
                          color: theme.text,
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCustomCoords(false)}
                      className="min-h-[36px] px-3 rounded-lg text-[11px] font-bold cursor-pointer"
                      style={{ color: theme.textSecondary }}
                    >
                      {isArabic ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="submit"
                      className="min-h-[36px] px-3.5 rounded-lg text-[11px] font-extrabold cursor-pointer"
                      style={{
                        backgroundColor: theme.accent,
                        color: activeAccentInk,
                      }}
                    >
                      {isArabic ? 'تطبيق الموقع' : 'Apply Location'}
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
                      className="shrink-0 min-h-[32px] px-2.5 py-1 rounded-xl text-[10.5px] font-bold border transition-colors cursor-pointer whitespace-nowrap"
                      style={
                        active
                          ? {
                              backgroundColor: theme.accent,
                              color: activeAccentInk,
                              borderColor: theme.accent,
                            }
                          : {
                              borderColor: theme.border,
                              color: theme.textSecondary,
                            }
                      }
                    >
                      {isArabic ? city.nameAr : city.nameEn}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Daily / Tomorrow / 7-Day Prayer Schedule Card */}
            <section
              className="rounded-2xl p-3 sm:p-4 border surface-card space-y-2.5"
              style={{
                backgroundColor: theme.card,
                borderColor: theme.border,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold" style={{ color: theme.text }}>
                    {scheduleTab === 'today'
                      ? isArabic
                        ? 'مواقيت الأذان اليوم'
                        : 'Today’s Adhan Schedule'
                      : scheduleTab === 'tomorrow'
                        ? isArabic
                          ? 'مواقيت الأذان غداً'
                          : 'Tomorrow’s Schedule'
                        : isArabic
                          ? 'جدول مواقيت ٧ أيام'
                          : '7-Day Prayer Schedule'}
                  </h3>
                  <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                    {scheduleTab === 'today'
                      ? isArabic
                        ? 'اضغط علامة الصح لتسجيل صلاتك أو الجرس لتبديل التنبيه'
                        : 'Log completed prayers or toggle alerts per prayer'
                      : scheduleTab === 'tomorrow'
                        ? isArabic
                          ? tomorrowTimings?.hijriDateAr || tomorrowTimings?.gregorianReadable || ''
                          : tomorrowTimings?.hijriDateEn || tomorrowTimings?.gregorianReadable || ''
                        : isArabic
                          ? `من ${weekTimings[0]?.gregorianShortAr ?? ''} إلى ${weekTimings[6]?.gregorianShortAr ?? ''}`
                          : `${weekTimings[0]?.gregorianShortEn ?? ''} – ${weekTimings[6]?.gregorianShortEn ?? ''}`}
                  </p>
                </div>

                {/* Day View Segmented Switcher */}
                <div
                  className="inline-flex items-center gap-1 p-1 rounded-xl border"
                  style={{ borderColor: theme.border, backgroundColor: theme.cardElevated }}
                >
                  {(
                    [
                      { id: 'today', ar: 'اليوم', en: 'Today' },
                      { id: 'tomorrow', ar: 'غداً', en: 'Tomorrow' },
                      { id: 'week', ar: '٧ أيام', en: '7 Days' },
                    ] as const
                  ).map((tab) => {
                    const active = scheduleTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setScheduleTab(tab.id)}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                        style={
                          active
                            ? {
                                backgroundColor: theme.accent,
                                color: activeAccentInk,
                              }
                            : { color: theme.textSecondary }
                        }
                      >
                        {isArabic ? tab.ar : tab.en}
                      </button>
                    );
                  })}
                </div>
              </div>

              {timingsError && isUsingOfflineCalc && (
                <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                  {isArabic
                    ? 'يتم العرض حالياً عبر الحساب الفلكي المحلي لعدم توفر الاتصال بخادم المواقيت.'
                    : 'Displayed via local astronomical engine while offline.'}
                </p>
              )}

              {scheduleTab === 'week' ? (
                <div className="overflow-x-auto -mx-1 px-1">
                  <table className="w-full text-xs border-collapse min-w-[520px]">
                    <thead>
                      <tr
                        className="border-b text-[11px] font-extrabold"
                        style={{ borderColor: theme.border, color: theme.textSecondary }}
                      >
                        <th className="py-2 text-start pe-2">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays size={13} color={theme.accent} />
                            <span>{isArabic ? 'اليوم' : 'Day'}</span>
                          </span>
                        </th>
                        {PRAYER_ORDER.map((k) => (
                          <th key={k} className="py-2 px-1.5 text-center">
                            {isArabic ? PRAYER_META[k].nameAr : PRAYER_META[k].nameEn}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: theme.border }}>
                      {weekTimings.map((day, idx) => (
                        <tr
                          key={day.dateKey}
                          style={
                            idx === 0
                              ? { backgroundColor: theme.primaryLight }
                              : undefined
                          }
                        >
                          <td className="py-2.5 pe-2 whitespace-nowrap">
                            <p
                              className="font-extrabold text-xs"
                              style={{ color: idx === 0 ? theme.accent : theme.text }}
                            >
                              {idx === 0
                                ? isArabic
                                  ? 'اليوم'
                                  : 'Today'
                                : idx === 1
                                  ? isArabic
                                    ? 'غداً'
                                    : 'Tomorrow'
                                  : isArabic
                                    ? day.dayNameAr
                                    : day.dayNameEn}
                            </p>
                            <p className="text-[10px]" style={{ color: theme.textSecondary }}>
                              {isArabic ? day.gregorianShortAr : day.gregorianShortEn}
                            </p>
                          </td>
                          {PRAYER_ORDER.map((k) => (
                            <td
                              key={k}
                              dir="ltr"
                              className="py-2.5 px-1.5 text-center font-bold tabular-nums text-[11.5px]"
                              style={{ color: idx === 0 ? theme.text : theme.textSecondary }}
                            >
                              {formatPrayerTime(day.timings[k], settings.timeFormat, isArabic)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : loadingTimings && !displayedDayTimings ? (
                <div className="py-8 text-center text-xs" style={{ color: theme.textSecondary }}>
                  {isArabic ? 'جاري تحميل مواقيت الأذان...' : 'Loading prayer schedule...'}
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: theme.border }}>
                  {PRAYER_ORDER.map((key) => {
                    const meta = PRAYER_META[key];
                    const Icon = getPrayerIcon(key);
                    const time24 = displayedDayTimings?.timings[key] ?? '--:--';
                    const isTodayView = scheduleTab === 'today';
                    const isNext =
                      isTodayView && nextPrayer?.key === key && !nextPrayer.isTomorrow;
                    const prayerMins = parseHHMMToMinutes(time24);
                    const hasPassed =
                      isTodayView &&
                      prayerMins !== null &&
                      !isNext &&
                      prayerMins * 60 < cityNowSeconds;

                    const alertOn = settings.notificationsEnabled && settings.enabledPrayers[key];
                    const isCompleted =
                      isTodayView && meta.isFard
                        ? completedPrayersToday[key as ObligatoryPrayerKey]
                        : false;
                    const manualOffset = settings.prayerOffsets[key] || 0;

                    return (
                      <div
                        key={key}
                        className="py-2 px-2 flex items-center justify-between gap-2 rounded-xl transition-colors"
                        style={
                          isNext
                            ? {
                                backgroundColor: theme.primaryLight,
                              }
                            : undefined
                        }
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: isNext ? theme.accent : theme.cardElevated,
                              color: isNext ? activeAccentInk : theme.accent,
                            }}
                          >
                            <Icon size={15} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p
                                className="text-sm font-extrabold truncate"
                                style={{
                                  color: isNext
                                    ? theme.accent
                                    : hasPassed
                                      ? theme.textSecondary
                                      : theme.text,
                                }}
                              >
                                {isArabic ? meta.nameAr : meta.nameEn}
                              </p>
                              {isNext && nextPrayer && (
                                <span
                                  className="text-[11px] font-bold"
                                  style={{ color: theme.accent }}
                                >
                                  ·{' '}
                                  {isArabic
                                    ? `القادمة · بعد ${formatDurationShort(nextPrayer.remainingSeconds, true)}`
                                    : `Next · in ${formatDurationShort(nextPrayer.remainingSeconds, false)}`}
                                </span>
                              )}
                              {manualOffset !== 0 && (
                                <span
                                  dir="ltr"
                                  className="text-[10.5px] font-bold tabular-nums"
                                  style={{ color: theme.textSecondary }}
                                >
                                  ({manualOffset > 0 ? `+${manualOffset}` : manualOffset}
                                  {isArabic ? 'د' : 'm'})
                                </span>
                              )}
                            </div>
                            <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                              {key === 'sunrise'
                                ? isArabic
                                  ? 'وقت شروق الشمس'
                                  : 'Sunrise (No Adhan)'
                                : isCompleted
                                  ? isArabic
                                    ? 'تم تسجيل أداء الصلاة اليوم'
                                    : 'Logged as prayed today'
                                  : hasPassed
                                    ? isArabic
                                      ? 'انقضى وقتها'
                                      : 'Passed'
                                    : isArabic
                                      ? 'صلاة مفروضة'
                                      : 'Obligatory prayer'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                          <span
                            dir="ltr"
                            className="text-sm sm:text-base font-extrabold tabular-nums me-1"
                            style={{
                              color: hasPassed && !isNext ? theme.textSecondary : theme.text,
                            }}
                          >
                            {formatPrayerTime(time24, settings.timeFormat, isArabic)}
                          </span>

                          {isTodayView && meta.isFard && (
                            <button
                              type="button"
                              onClick={() => togglePrayerCompleted(key as ObligatoryPrayerKey)}
                              className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors"
                              style={{
                                borderColor: isCompleted ? theme.accent : theme.border,
                                backgroundColor: isCompleted
                                  ? theme.accent
                                  : theme.cardElevated,
                                color: isCompleted ? activeAccentInk : theme.textSecondary,
                              }}
                              aria-pressed={isCompleted}
                              aria-label={
                                isArabic
                                  ? `تسجيل أداء صلاة ${meta.nameAr}`
                                  : `Mark ${meta.nameEn} prayed`
                              }
                              title={
                                isArabic
                                  ? isCompleted
                                    ? 'تمت الصلاة'
                                    : 'تسجيل أداء الصلاة'
                                  : isCompleted
                                    ? 'Prayed'
                                    : 'Mark prayed'
                              }
                            >
                              <CheckCircle2 size={15} />
                            </button>
                          )}

                          {isTodayView && (
                            <button
                              type="button"
                              onClick={() => togglePrayerAlert(key)}
                              className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors"
                              style={{
                                borderColor: alertOn ? theme.accent : theme.border,
                                backgroundColor: alertOn
                                  ? theme.primaryLight
                                  : theme.cardElevated,
                                color: alertOn ? theme.accent : theme.textSecondary,
                              }}
                              aria-pressed={alertOn}
                              aria-label={
                                isArabic
                                  ? `تبديل تنبيه ${meta.nameAr}`
                                  : `Toggle ${meta.nameEn} alert`
                              }
                            >
                              {alertOn ? <Bell size={14} /> : <BellOff size={14} />}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Sunnah & Nighttime Milestones Strip */}
              {scheduleTab !== 'week' && displayedMilestones && (
                <div
                  className="pt-3.5 border-t"
                  style={{ borderColor: theme.border }}
                >
                  <p
                    className="text-[11px] font-extrabold mb-2"
                    style={{ color: theme.textSecondary }}
                  >
                    {isArabic ? 'أوقات السنن وقيام الليل' : 'Sunnah & Night Milestones'}
                  </p>
                  <div
                    className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x rounded-xl overflow-hidden"
                    style={{
                      backgroundColor: theme.cardElevated,
                      borderColor: theme.border,
                    }}
                  >
                    {[
                      {
                        labelAr: 'الإمساك',
                        labelEn: 'Imsak',
                        val: displayedMilestones.imsak,
                      },
                      {
                        labelAr: 'بداية الضحى',
                        labelEn: 'Duha Starts',
                        val: displayedMilestones.duhaStart,
                      },
                      {
                        labelAr: 'منتصف الليل',
                        labelEn: 'Midnight',
                        val: displayedMilestones.midnight,
                      },
                      {
                        labelAr: 'الثلث الأخير',
                        labelEn: 'Last Third',
                        val: displayedMilestones.lastThird,
                      },
                    ].map((item) => (
                      <div
                        key={item.labelEn}
                        className="py-2.5 px-2 text-center"
                        style={{ borderColor: theme.border }}
                      >
                        <p className="text-[10.5px] font-bold" style={{ color: theme.textSecondary }}>
                          {isArabic ? item.labelAr : item.labelEn}
                        </p>
                        <p
                          dir="ltr"
                          className="text-xs sm:text-sm font-extrabold tabular-nums mt-0.5"
                          style={{ color: theme.text }}
                        >
                          {formatPrayerTime(item.val, settings.timeFormat, isArabic)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Secondary Column: Muezzin Audio Library + Calculation Method + Sunnah Dua */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {/* Muezzin Audio Library & Alert Controls */}
            <MuezzinLibrarySection
              notifPermission={notifPermission}
              onPermissionChange={setNotifPermission}
            />

            {/* Calculation Method, High Latitude & Minute Offsets */}
            <section
              className="rounded-2xl p-3 sm:p-4 border surface-card space-y-3"
              style={{
                backgroundColor: theme.card,
                borderColor: theme.border,
              }}
            >
              <h3
                className="text-xs font-extrabold flex items-center gap-2"
                style={{ color: theme.text }}
              >
                <Sliders size={14} color={theme.accent} />
                {isArabic ? 'طريقة الحساب الفلكي والوقت' : 'Calculation & Time Settings'}
              </h3>

              {/* Calculation Authority Dropdown + Angle Specs */}
              <div>
                <label
                  htmlFor="adhan-calc-method"
                  className="block text-[10.5px] font-bold mb-1"
                  style={{ color: theme.textSecondary }}
                >
                  {isArabic ? 'هيئة حساب المواقيت' : 'Calculation Method'}
                </label>
                <select
                  id="adhan-calc-method"
                  value={settings.calculationMethod}
                  onChange={(e) =>
                    updateSettings({
                      calculationMethod: Number(e.target.value) as CalculationMethodId,
                    })
                  }
                  className="w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs font-bold bg-transparent cursor-pointer"
                  style={{
                    borderColor: theme.border,
                    color: theme.text,
                    backgroundColor: theme.cardElevated,
                  }}
                >
                  {CALCULATION_METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {isArabic ? m.nameAr : m.nameEn}
                    </option>
                  ))}
                </select>
                <p className="text-[10.5px] mt-1 font-medium" style={{ color: theme.textSecondary }}>
                  {isArabic ? methodMeta.specsAr : methodMeta.specsEn}
                </p>
              </div>

              {/* Asr Madhhab & Time Format */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <p className="text-[11px] font-bold mb-1" style={{ color: theme.textSecondary }}>
                    {isArabic ? 'حساب العصر' : 'Asr School'}
                  </p>
                  <div
                    className="grid grid-cols-2 gap-1 p-1 rounded-xl border"
                    style={{ borderColor: theme.border, backgroundColor: theme.cardElevated }}
                  >
                    {([0, 1] as AsrSchoolId[]).map((school) => {
                      const active = settings.asrSchool === school;
                      return (
                        <button
                          key={school}
                          type="button"
                          onClick={() => updateSettings({ asrSchool: school })}
                          className="min-h-[36px] rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
                          style={
                            active
                              ? {
                                  backgroundColor: theme.accent,
                                  color: activeAccentInk,
                                }
                              : { color: theme.textSecondary }
                          }
                        >
                          {school === 0
                            ? isArabic
                              ? 'الجمهور'
                              : 'Standard'
                            : isArabic
                              ? 'الحنفي'
                              : 'Hanafi'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-bold mb-1" style={{ color: theme.textSecondary }}>
                    {isArabic ? 'نظام الوقت' : 'Time Format'}
                  </p>
                  <div
                    className="grid grid-cols-2 gap-1 p-1 rounded-xl border"
                    style={{ borderColor: theme.border, backgroundColor: theme.cardElevated }}
                  >
                    {(['12h', '24h'] as const).map((fmt) => {
                      const active = settings.timeFormat === fmt;
                      return (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => updateSettings({ timeFormat: fmt })}
                          className="min-h-[36px] rounded-lg text-[11px] font-bold cursor-pointer transition-colors tabular-nums"
                          style={
                            active
                              ? {
                                  backgroundColor: theme.accent,
                                  color: activeAccentInk,
                                }
                              : { color: theme.textSecondary }
                          }
                        >
                          {fmt === '12h'
                            ? isArabic
                              ? '12 ساعة'
                              : '12h'
                            : isArabic
                              ? '24 ساعة'
                              : '24h'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* High Latitude Rule */}
              <div>
                <p className="text-[11px] font-bold mb-1" style={{ color: theme.textSecondary }}>
                  {isArabic ? 'معالجة خطوط العرض العليا' : 'High Latitude Adjustment'}
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {HIGH_LATITUDE_OPTIONS.map((opt) => {
                    const active = settings.highLatitudeRule === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateSettings({ highLatitudeRule: opt.id as HighLatitudeRule })
                        }
                        className="min-h-[38px] px-2 rounded-xl border text-[10.5px] font-bold cursor-pointer transition-colors truncate"
                        style={
                          active
                            ? {
                                backgroundColor: theme.accent,
                                color: activeAccentInk,
                                borderColor: theme.accent,
                              }
                            : {
                                borderColor: theme.border,
                                backgroundColor: theme.cardElevated,
                                color: theme.textSecondary,
                              }
                        }
                      >
                        {isArabic ? opt.labelAr : opt.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pre-Adhan Reminder Offset */}
              <div>
                <p className="text-[11px] font-bold mb-1" style={{ color: theme.textSecondary }}>
                  {isArabic ? 'وقت إرسال التنبيه' : 'Alert Timing'}
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {PRE_ADHAN_OFFSETS.map((mins) => {
                    const active = settings.preAdhanOffsetMin === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => updateSettings({ preAdhanOffsetMin: mins })}
                        className="min-h-[38px] px-2 rounded-xl border text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap"
                        style={
                          active
                            ? {
                                backgroundColor: theme.accent,
                                color: activeAccentInk,
                                borderColor: theme.accent,
                              }
                            : {
                                borderColor: theme.border,
                                backgroundColor: theme.cardElevated,
                                color: theme.textSecondary,
                              }
                        }
                      >
                        {mins === 0
                          ? isArabic
                            ? 'عند الأذان'
                            : 'On time'
                          : isArabic
                            ? `قبل ${mins}د`
                            : `-${mins}m`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Expandable Per-Prayer Manual Minute Adjustments */}
              <div className="pt-1 border-t" style={{ borderColor: theme.border }}>
                <button
                  type="button"
                  onClick={() => setShowOffsetControls((v) => !v)}
                  className="w-full min-h-[40px] flex items-center justify-between text-xs font-extrabold cursor-pointer"
                  style={{ color: theme.text }}
                >
                  <span>
                    {isArabic
                      ? 'تعديل دقائق المواقيت يدوياً (±١٥ د)'
                      : 'Manual Minute Adjustments (±15m)'}
                  </span>
                  {showOffsetControls ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                {showOffsetControls && (
                  <div className="mt-2 space-y-2.5">
                    <div
                      className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl p-2.5"
                      style={{ backgroundColor: theme.cardElevated }}
                    >
                      {PRAYER_ORDER.map((key) => {
                        const val = settings.prayerOffsets[key] || 0;
                        return (
                          <div
                            key={key}
                            className="py-1 flex items-center justify-between gap-1.5"
                          >
                            <span className="text-[11px] font-bold truncate" style={{ color: theme.text }}>
                              {isArabic ? PRAYER_META[key].nameAr : PRAYER_META[key].nameEn}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => updatePrayerOffset(key, -1)}
                                className="w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer"
                                style={{ borderColor: theme.border, color: theme.text }}
                                aria-label={`-${key}`}
                              >
                                <Minus size={12} />
                              </button>
                              <span
                                dir="ltr"
                                className="min-w-[26px] text-center text-[11px] font-extrabold tabular-nums"
                                style={{ color: val === 0 ? theme.textSecondary : theme.accent }}
                              >
                                {val > 0 ? `+${val}` : val}
                              </span>
                              <button
                                type="button"
                                onClick={() => updatePrayerOffset(key, 1)}
                                className="w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer"
                                style={{ borderColor: theme.border, color: theme.text }}
                                aria-label={`+${key}`}
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {hasAnyManualOffset && (
                      <button
                        type="button"
                        onClick={resetPrayerOffsets}
                        className="w-full min-h-[36px] rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        style={{
                          borderColor: theme.border,
                          color: theme.textSecondary,
                        }}
                      >
                        <RotateCcw size={12} />
                        <span>{isArabic ? 'إعادة ضبط الدقائق إلى ٠' : 'Reset all to 0m'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Post-Adhan Sunnah Dua & Adhan Etiquette Card */}
            <section
              className="rounded-2xl p-3 sm:p-4 border surface-card space-y-2.5"
              style={{
                backgroundColor: theme.card,
                borderColor: theme.border,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className="inline-flex items-center gap-1 p-1 rounded-xl border"
                  style={{ borderColor: theme.border, backgroundColor: theme.cardElevated }}
                >
                  {(
                    [
                      { id: 'dua', ar: 'دعاء بعد الأذان', en: 'Post-Adhan Dua' },
                      { id: 'sunnah', ar: 'سنن الإجابة', en: 'Adhan Sunnah' },
                    ] as const
                  ).map((tItem) => {
                    const active = duaTab === tItem.id;
                    return (
                      <button
                        key={tItem.id}
                        type="button"
                        onClick={() => setDuaTab(tItem.id)}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap"
                        style={
                          active
                            ? {
                                backgroundColor: theme.accent,
                                color: activeAccentInk,
                              }
                            : { color: theme.textSecondary }
                        }
                      >
                        {isArabic ? tItem.ar : tItem.en}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopyDua()}
                  className="min-h-[38px] px-2.5 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  style={{
                    borderColor: theme.border,
                    color: theme.textSecondary,
                  }}
                >
                  {copiedDua ? <Check size={13} color={theme.accent} /> : <Copy size={13} />}
                  <span>{isArabic ? 'نسخ' : 'Copy'}</span>
                </button>
              </div>

              {duaTab === 'dua' ? (
                <div className="space-y-2">
                  <p
                    dir="rtl"
                    className="font-quran text-base sm:text-lg leading-[1.9] text-right"
                    style={{ color: theme.text }}
                  >
                    {POST_ADHAN_DUA.arabic}
                  </p>

                  {!isArabic && (
                    <p className="text-xs leading-relaxed" style={{ color: theme.textSecondary }}>
                      {POST_ADHAN_DUA.english}
                    </p>
                  )}

                  <p className="text-[11px] font-semibold" style={{ color: theme.textSecondary }}>
                    {isArabic ? POST_ADHAN_DUA.referenceAr : POST_ADHAN_DUA.referenceEn}
                  </p>
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: theme.border }}>
                  {ADHAN_SUNNAH_STEPS.map((step, index) => (
                    <div
                      key={step.id}
                      className="py-2.5 first:pt-0.5 last:pb-0.5 flex items-start gap-2.5"
                    >
                      <span
                        dir="ltr"
                        className="text-[11px] font-extrabold tabular-nums mt-0.5 shrink-0"
                        style={{ color: theme.accent }}
                      >
                        {index + 1}.
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold" style={{ color: theme.accent }}>
                          {isArabic ? step.titleAr : step.titleEn}
                        </p>
                        <p
                          className="text-xs leading-relaxed mt-0.5"
                          style={{ color: theme.text }}
                        >
                          {isArabic ? step.textAr : step.textEn}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
