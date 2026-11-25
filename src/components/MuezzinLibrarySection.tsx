import { useMemo, useState } from 'react';
import {
  BellRing,
  Check,
  Heart,
  Headphones,
  Loader2,
  Pause,
  Play,
  Search,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAdhanStore } from '@/hooks/useAdhanStore';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useDialog } from '@/hooks/useDialog';
import { useTheme } from '@/theme/ThemeProvider';
import {
  MUEZZIN_OPTIONS,
  formatAudioClock,
  getMuezzinById,
  type MuezzinId,
} from '@/utils/adhanAudioService';
import {
  requestNotificationPermission,
  type BrowserNotificationPermission,
} from '@/utils/notificationService';

type LibraryTab = 'all' | 'haramain' | 'reciters' | 'fajr' | 'favorites';

interface MuezzinLibrarySectionProps {
  notifPermission: BrowserNotificationPermission;
  onPermissionChange: (perm: BrowserNotificationPermission) => void;
}

function AudioEqualizerBars({ color, active }: { color: string; active: boolean }) {
  return (
    <span className="inline-flex items-end gap-[2px] h-3.5" aria-hidden="true">
      {[0, 140, 280, 90].map((delayMs, idx) => (
        <span
          key={idx}
          className={`w-[2.5px] rounded-full ${active ? 'animate-eq-bar' : ''}`}
          style={{
            height: active ? '14px' : '5px',
            backgroundColor: color,
            animationDelay: `${delayMs}ms`,
          }}
        />
      ))}
    </span>
  );
}

export function MuezzinLibrarySection({
  notifPermission,
  onPermissionChange,
}: MuezzinLibrarySectionProps) {
  const { currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const theme = useTheme();
  const { showToast } = useDialog();
  const isDark = theme.isDarkLike;
  const isGolden = theme.isGolden;

  const {
    settings,
    isAdhanPlaying,
    isAdhanPaused,
    isAdhanLoading,
    playingMuezzinId,
    adhanCurrentTime,
    adhanDuration,
    usedFallbackChime,
    updateSettings,
    toggleFavoriteMuezzin,
    toggleMuezzinPlayback,
    testAdhanAlert,
    seekAdhan,
    stopAdhan,
  } = useAdhanStore();

  const [activeTab, setActiveTab] = useState<LibraryTab>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const defaultMuezzin = getMuezzinById(settings.muezzinId);
  const fajrMuezzin = getMuezzinById(settings.fajrMuezzinId);
  const activePlayingMuezzin = playingMuezzinId ? getMuezzinById(playingMuezzinId) : null;
  const isAnyTrackLoaded = Boolean(
    playingMuezzinId && (isAdhanPlaying || isAdhanPaused || isAdhanLoading)
  );

  const tabs: { id: LibraryTab; labelAr: string; labelEn: string }[] = [
    { id: 'all', labelAr: 'الكل', labelEn: 'All' },
    { id: 'haramain', labelAr: 'الحرمين والأقصى', labelEn: 'Holy Mosques' },
    { id: 'reciters', labelAr: 'المؤذنون', labelEn: 'Reciters' },
    { id: 'fajr', labelAr: 'الفجر والتنبيه', labelEn: 'Fajr & Tone' },
    { id: 'favorites', labelAr: 'المفضلة', labelEn: 'Favorites' },
  ];

  const filteredMuezzins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MUEZZIN_OPTIONS.filter((m) => {
      if (activeTab === 'haramain' && m.category !== 'haramain') return false;
      if (activeTab === 'reciters' && m.category !== 'reciters') return false;
      if (activeTab === 'fajr' && m.category !== 'fajr' && m.category !== 'offline') return false;
      if (activeTab === 'favorites' && !settings.favoriteMuezzins.includes(m.id)) return false;
      if (!q) return true;
      return (
        m.nameAr.toLowerCase().includes(q) ||
        m.nameEn.toLowerCase().includes(q) ||
        m.originAr.toLowerCase().includes(q) ||
        m.originEn.toLowerCase().includes(q) ||
        m.maqamAr.toLowerCase().includes(q) ||
        m.maqamEn.toLowerCase().includes(q)
      );
    });
  }, [activeTab, searchQuery, settings.favoriteMuezzins]);

  const handleEnableNotifications = async () => {
    const nextState = !settings.notificationsEnabled;
    updateSettings({ notificationsEnabled: nextState });
    if (nextState) {
      const perm = await requestNotificationPermission();
      onPermissionChange(perm);
      showToast(
        perm === 'granted'
          ? isArabic
            ? 'تم تفعيل تنبيهات الأذان وإشعارات المتصفح'
            : 'Adhan alerts & notifications enabled'
          : isArabic
            ? 'تم تفعيل تنبيهات الأذان داخل التطبيق'
            : 'In-app Adhan alerts enabled',
        'success'
      );
    }
  };

  const handleRequestBrowserPermission = async () => {
    const perm = await requestNotificationPermission();
    onPermissionChange(perm);
    if (perm === 'granted') {
      showToast(
        isArabic ? 'تم منح إذن إشعارات المتصفح' : 'Browser notifications enabled',
        'success'
      );
    } else if (perm === 'denied') {
      showToast(
        isArabic
          ? 'تم حظر الإشعارات في المتصفح؛ يمكنك تفعيلها من إعدادات الموقع'
          : 'Notifications are blocked in browser settings',
        'info'
      );
    }
  };

  const handleSelectDefault = (id: MuezzinId) => {
    updateSettings({ muezzinId: id });
    const chosen = getMuezzinById(id);
    showToast(
      isArabic
        ? `تم تعيين ${chosen.nameAr} كمؤذن افتراضي`
        : `Set ${chosen.nameEn} as default Muezzin`,
      'success'
    );
  };

  const handleSelectFajr = (id: MuezzinId) => {
    updateSettings({ fajrMuezzinId: id, useSeparateFajrAdhan: true });
    const chosen = getMuezzinById(id);
    showToast(
      isArabic
        ? `تم تعيين ${chosen.nameAr} لأذان الفجر`
        : `Set ${chosen.nameEn} for Fajr Adhan`,
      'success'
    );
  };

  const primaryInk = isGolden ? '#0B0A07' : '#173B2D';

  return (
    <section
      className="rounded-2xl p-4 sm:p-5 border surface-card space-y-4"
      style={{
        backgroundColor: theme.card,
        borderColor: theme.border,
      }}
    >
      {/* Library Title & Quick Preview */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3
            className="text-sm sm:text-base font-extrabold flex items-center gap-2"
            style={{ color: theme.text }}
          >
            <Headphones size={17} color={theme.accent} />
            <span>{isArabic ? 'مكتبة أصوات المؤذنين' : 'Muezzin Audio Library'}</span>
          </h3>
          <p className="text-[11px] truncate mt-0.5" style={{ color: theme.textSecondary }}>
            {isArabic
              ? `المؤذن الافتراضي: ${defaultMuezzin.nameAr} · ${filteredMuezzins.length} تسجيل`
              : `Default: ${defaultMuezzin.nameEn} · ${filteredMuezzins.length} tracks`}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            void (isAdhanPlaying || isAdhanPaused
              ? stopAdhan()
              : toggleMuezzinPlayback(settings.muezzinId))
          }
          className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          style={{
            backgroundColor: theme.accent,
            color: primaryInk,
          }}
        >
          {isAdhanPlaying || isAdhanPaused ? (
            <>
              <Square size={12} fill="currentColor" />
              <span>{isArabic ? 'إيقاف' : 'Stop'}</span>
            </>
          ) : (
            <>
              <Play size={12} fill="currentColor" />
              <span>{isArabic ? 'سماع الأذان' : 'Listen'}</span>
            </>
          )}
        </button>
      </div>

      {/* Embedded Live Audio Deck when any track is playing/paused */}
      {isAnyTrackLoaded && activePlayingMuezzin && (
        <div
          className="p-3.5 rounded-xl border space-y-2.5"
          style={{
            backgroundColor: theme.primaryLight,
            borderColor: theme.accent,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: theme.card,
                  border: `1px solid ${theme.border}`,
                }}
              >
                <AudioEqualizerBars color={theme.accent} active={isAdhanPlaying} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold" style={{ color: theme.accent }}>
                  {isAdhanLoading
                    ? isArabic
                      ? 'جاري تحميل الصوت...'
                      : 'Loading audio...'
                    : usedFallbackChime
                      ? isArabic
                        ? 'تشغيل نغمة التنبيه البديلة'
                        : 'Playing offline fallback chime'
                      : isAdhanPlaying
                        ? isArabic
                          ? 'يُرفع الأذان الآن'
                          : 'Playing Adhan'
                        : isArabic
                          ? 'متوقف مؤقتاً'
                          : 'Paused'}
                </p>
                <p className="text-xs font-extrabold truncate" style={{ color: theme.text }}>
                  {isArabic ? activePlayingMuezzin.nameAr : activePlayingMuezzin.nameEn}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void toggleMuezzinPlayback(activePlayingMuezzin.id)}
                className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
                style={{
                  backgroundColor: theme.accent,
                  color: primaryInk,
                }}
                aria-label={
                  isAdhanPlaying ? (isArabic ? 'إيقاف مؤقت' : 'Pause') : isArabic ? 'استئناف' : 'Resume'
                }
              >
                {isAdhanLoading ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : isAdhanPlaying ? (
                  <Pause size={15} fill="currentColor" />
                ) : (
                  <Play size={15} fill="currentColor" className="ms-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={stopAdhan}
                className="w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer"
                style={{
                  borderColor: theme.border,
                  backgroundColor: theme.cardElevated,
                  color: theme.text,
                }}
                aria-label={isArabic ? 'إيقاف كامل' : 'Stop'}
              >
                <Square size={13} fill="currentColor" />
              </button>
            </div>
          </div>

          {/* Scrubbable Audio Timeline */}
          <div className="space-y-1">
            <input
              dir="ltr"
              type="range"
              min={0}
              max={adhanDuration > 0 ? Math.floor(adhanDuration) : 100}
              value={
                adhanDuration > 0
                  ? Math.min(Math.floor(adhanDuration), Math.floor(adhanCurrentTime))
                  : 0
              }
              disabled={adhanDuration <= 0 || usedFallbackChime || activePlayingMuezzin.id === 'chime'}
              onChange={(e) => seekAdhan(Number(e.target.value))}
              className="w-full accent-[#D4A853] cursor-pointer disabled:opacity-60"
              aria-label={isArabic ? 'تقديم أو ترجيع الصوت' : 'Seek Adhan audio'}
            />
            <div
              dir="ltr"
              className="flex items-center justify-between text-[10.5px] font-bold tabular-nums"
              style={{ color: theme.textSecondary }}
            >
              <span>{formatAudioClock(adhanCurrentTime)}</span>
              <span>{adhanDuration > 0 ? formatAudioClock(adhanDuration) : '--:--'}</span>
            </div>
          </div>
        </div>
      )}

      {/* Search Bar & Library Category Filter */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search
            size={15}
            className="absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
            color={theme.textSecondary}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isArabic
                ? 'ابحث باسم المؤذن أو المسجد أو المقام...'
                : 'Search muezzin, mosque, or style...'
            }
            className="w-full min-h-[42px] ps-9 pe-9 py-2 rounded-xl border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#D4A853]"
            style={{
              backgroundColor: theme.cardElevated,
              borderColor: theme.border,
              color: theme.text,
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute top-1/2 -translate-y-1/2 end-2 w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
              style={{ color: theme.textSecondary }}
              aria-label={isArabic ? 'مسح البحث' : 'Clear search'}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="shrink-0 min-h-[38px] px-3 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap"
                style={
                  active
                    ? {
                        backgroundColor: theme.accent,
                        color: primaryInk,
                        borderColor: theme.accent,
                      }
                    : {
                        backgroundColor: theme.cardElevated,
                        borderColor: theme.border,
                        color: theme.textSecondary,
                      }
                }
              >
                {isArabic ? tab.labelAr : tab.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Muezzin Tracks List */}
      <div className="max-h-[340px] overflow-y-auto space-y-2 pe-0.5">
        {filteredMuezzins.length === 0 ? (
          <div
            className="py-6 text-center text-xs rounded-xl border"
            style={{
              borderColor: theme.border,
              backgroundColor: theme.cardElevated,
              color: theme.textSecondary,
            }}
          >
            {isArabic ? 'لا توجد نتائج مطابقة في المكتبة' : 'No matching muezzins found'}
          </div>
        ) : (
          filteredMuezzins.map((m) => {
            const isDefault = settings.muezzinId === m.id;
            const isFajrAssigned =
              settings.useSeparateFajrAdhan && settings.fajrMuezzinId === m.id;
            const isFav = settings.favoriteMuezzins.includes(m.id);
            const isTrackActive = playingMuezzinId === m.id;
            const isTrackPlaying = isTrackActive && isAdhanPlaying;
            const isTrackLoading = isTrackActive && isAdhanLoading;

            return (
              <div
                key={m.id}
                className="p-2.5 rounded-xl border transition-colors flex items-center justify-between gap-2.5"
                style={{
                  borderColor:
                    isTrackActive || isDefault || isFajrAssigned ? theme.accent : theme.border,
                  backgroundColor:
                    isDefault || isTrackActive ? theme.primaryLight : theme.cardElevated,
                }}
              >
                {/* Audition Play / Pause button + Track Info */}
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => void toggleMuezzinPlayback(m.id)}
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95"
                    style={{
                      backgroundColor: isTrackActive ? theme.accent : theme.card,
                      color: isTrackActive ? primaryInk : theme.accent,
                      border: `1px solid ${isTrackActive ? theme.accent : theme.border}`,
                    }}
                    aria-label={
                      isTrackPlaying
                        ? isArabic
                          ? `إيقاف مؤقت ${m.nameAr}`
                          : `Pause ${m.nameEn}`
                        : isArabic
                          ? `استماع إلى ${m.nameAr}`
                          : `Listen to ${m.nameEn}`
                    }
                  >
                    {isTrackLoading ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : isTrackPlaying ? (
                      <Pause size={16} fill="currentColor" />
                    ) : (
                      <Play size={16} fill="currentColor" className="ms-0.5" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p
                        className="text-xs font-extrabold truncate"
                        style={{ color: isDefault || isTrackActive ? theme.accent : theme.text }}
                      >
                        {isArabic ? m.nameAr : m.nameEn}
                      </p>
                      {m.isFajrSpecial && (
                        <span className="text-[10px] font-bold" style={{ color: theme.accent }}>
                          · {isArabic ? 'فجر' : 'Fajr'}
                        </span>
                      )}
                    </div>
                    <p className="text-[10.5px] truncate" style={{ color: theme.textSecondary }}>
                      {isArabic ? `${m.originAr} · ${m.maqamAr}` : `${m.originEn} · ${m.maqamEn}`}
                    </p>
                  </div>
                </div>

                {/* Favorite + Set Default / Fajr */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleFavoriteMuezzin(m.id)}
                    className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-colors"
                    style={{
                      color: isFav ? '#EF4444' : theme.textSecondary,
                      backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(27,67,50,0.04)',
                    }}
                    aria-pressed={isFav}
                    aria-label={
                      isFav
                        ? isArabic
                          ? 'إزالة من المفضلة'
                          : 'Remove favorite'
                        : isArabic
                          ? 'إضافة للمفضلة'
                          : 'Add favorite'
                    }
                  >
                    <Heart size={15} fill={isFav ? 'currentColor' : 'none'} />
                  </button>

                  {settings.useSeparateFajrAdhan && (
                    <button
                      type="button"
                      onClick={() => handleSelectFajr(m.id)}
                      className="min-h-[38px] px-2.5 py-1 rounded-xl border text-[10.5px] font-bold cursor-pointer transition-colors whitespace-nowrap"
                      style={
                        isFajrAssigned
                          ? {
                              backgroundColor: theme.accent,
                              color: primaryInk,
                              borderColor: theme.accent,
                            }
                          : {
                              borderColor: theme.border,
                              backgroundColor: theme.card,
                              color: theme.textSecondary,
                            }
                      }
                      title={isArabic ? 'تعيين لأذان الفجر' : 'Assign to Fajr Adhan'}
                    >
                      {isArabic ? 'فجر' : 'Fajr'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleSelectDefault(m.id)}
                    className="min-h-[38px] px-2.5 py-1 rounded-xl border text-[11px] font-extrabold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                    style={
                      isDefault
                        ? {
                            backgroundColor: theme.accent,
                            color: primaryInk,
                            borderColor: theme.accent,
                          }
                        : {
                            borderColor: theme.border,
                            backgroundColor: theme.card,
                            color: theme.text,
                          }
                    }
                  >
                    {isDefault && <Check size={12} />}
                    <span>
                      {isDefault ? (isArabic ? 'مفعّل' : 'Active') : isArabic ? 'اختيار' : 'Select'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Dedicated Fajr Adhan Customization Toggle */}
      <div
        className="p-3 rounded-xl border flex items-center justify-between gap-3"
        style={{
          backgroundColor: theme.cardElevated,
          borderColor: theme.border,
        }}
      >
        <div className="min-w-0">
          <p
            className="text-xs font-extrabold flex items-center gap-1.5"
            style={{ color: theme.text }}
          >
            <Sparkles size={13} color={theme.accent} />
            <span>{isArabic ? 'تخصيص صوت مستقل لأذان الفجر' : 'Separate Fajr Adhan Voice'}</span>
          </p>
          <p className="text-[11px] truncate" style={{ color: theme.textSecondary }}>
            {settings.useSeparateFajrAdhan
              ? isArabic
                ? `للفجر: ${fajrMuezzin.nameAr}`
                : `Fajr: ${fajrMuezzin.nameEn}`
              : isArabic
                ? 'تشغيل صوت بالتثويب (الصلاة خير من النوم) للفجر'
                : 'Assign a dedicated Fajr Muezzin recording'}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={settings.useSeparateFajrAdhan}
          onClick={() =>
            updateSettings({ useSeparateFajrAdhan: !settings.useSeparateFajrAdhan })
          }
          className="min-h-[38px] px-3.5 py-1 rounded-xl text-xs font-extrabold cursor-pointer shrink-0 transition-colors"
          style={{
            backgroundColor: settings.useSeparateFajrAdhan
              ? theme.accent
              : isDark
                ? '#2A3042'
                : '#E2E8F0',
            color: settings.useSeparateFajrAdhan ? primaryInk : theme.textSecondary,
          }}
        >
          {settings.useSeparateFajrAdhan
            ? isArabic
              ? 'مفعّل'
              : 'On'
            : isArabic
              ? 'متوقف'
              : 'Off'}
        </button>
      </div>

      {/* Master Notification & Auto-Play Switches */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div
          className="p-3 rounded-xl border flex items-center justify-between gap-2"
          style={{
            backgroundColor: theme.cardElevated,
            borderColor: theme.border,
          }}
        >
          <div className="min-w-0">
            <p className="text-xs font-extrabold flex items-center gap-1.5" style={{ color: theme.text }}>
              <BellRing size={13} color={theme.accent} />
              <span className="truncate">{isArabic ? 'تنبيهات الأذان' : 'Adhan Alerts'}</span>
            </p>
            <p className="text-[10.5px] truncate" style={{ color: theme.textSecondary }}>
              {notifPermission === 'granted'
                ? isArabic
                  ? 'إشعارات المتصفح مفعّلة'
                  : 'Notifications granted'
                : isArabic
                  ? 'تنبيه عند دخول الوقت'
                  : 'Alert at prayer time'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.notificationsEnabled}
            onClick={() => void handleEnableNotifications()}
            className="min-h-[36px] px-3 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer shrink-0 transition-colors"
            style={{
              backgroundColor: settings.notificationsEnabled
                ? theme.accent
                : isDark
                  ? '#2A3042'
                  : '#E2E8F0',
              color: settings.notificationsEnabled ? primaryInk : theme.textSecondary,
            }}
          >
            {settings.notificationsEnabled ? (isArabic ? 'مفعّل' : 'On') : isArabic ? 'متوقف' : 'Off'}
          </button>
        </div>

        <div
          className="p-3 rounded-xl border flex items-center justify-between gap-2"
          style={{
            backgroundColor: theme.cardElevated,
            borderColor: theme.border,
          }}
        >
          <div className="min-w-0">
            <p className="text-xs font-extrabold flex items-center gap-1.5" style={{ color: theme.text }}>
              <Volume2 size={13} color={theme.accent} />
              <span className="truncate">{isArabic ? 'التشغيل التلقائي' : 'Auto-Play'}</span>
            </p>
            <p className="text-[10.5px] truncate" style={{ color: theme.textSecondary }}>
              {isArabic ? 'يرفع تلقائياً عند الأذان' : 'Plays on prayer arrival'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.autoPlayAdhan}
            onClick={() => updateSettings({ autoPlayAdhan: !settings.autoPlayAdhan })}
            className="min-h-[36px] px-3 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer shrink-0 transition-colors"
            style={{
              backgroundColor: settings.autoPlayAdhan
                ? theme.accent
                : isDark
                  ? '#2A3042'
                  : '#E2E8F0',
              color: settings.autoPlayAdhan ? primaryInk : theme.textSecondary,
            }}
          >
            {settings.autoPlayAdhan ? (isArabic ? 'مفعّل' : 'On') : isArabic ? 'متوقف' : 'Off'}
          </button>
        </div>
      </div>

      {/* Browser Permission & Quick Test Alert Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => void testAdhanAlert()}
          className="min-h-[38px] px-3 py-1.5 rounded-xl border text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors"
          style={{
            borderColor: theme.border,
            backgroundColor: theme.cardElevated,
            color: theme.text,
          }}
        >
          <BellRing size={13} color={theme.accent} />
          <span>{isArabic ? 'تجربة تنبيه وصوت الأذان' : 'Test Adhan Alert & Sound'}</span>
        </button>

        {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
          <button
            type="button"
            onClick={() => void handleRequestBrowserPermission()}
            className="min-h-[38px] px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer"
            style={{
              backgroundColor: theme.primaryLight,
              color: theme.accent,
            }}
          >
            {isArabic ? 'منح إذن الإشعارات' : 'Allow Notifications'}
          </button>
        )}
      </div>

      {/* Adhan Volume Slider with Quick Mute */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] font-bold">
          <button
            type="button"
            onClick={() => updateSettings({ volume: settings.volume <= 0.05 ? 0.85 : 0 })}
            className="flex items-center gap-1.5 cursor-pointer"
            style={{ color: theme.textSecondary }}
          >
            {settings.volume <= 0.05 ? <VolumeX size={13} /> : <Volume2 size={13} />}
            <span>{isArabic ? 'مستوى صوت المؤذن' : 'Muezzin Volume'}</span>
          </button>
          <span dir="ltr" className="tabular-nums" style={{ color: theme.accent }}>
            {Math.round(settings.volume * 100)}%
          </span>
        </div>
        <input
          dir="ltr"
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round(settings.volume * 100)}
          onChange={(e) => updateSettings({ volume: Number(e.target.value) / 100 })}
          className="w-full accent-[#D4A853] cursor-pointer"
          aria-label={isArabic ? 'مستوى صوت المؤذن' : 'Muezzin Volume'}
        />
      </div>
    </section>
  );
}
