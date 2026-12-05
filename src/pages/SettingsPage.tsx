import { Suspense, useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  BarChart3,
  BellOff,
  BellRing,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Download,
  FileText,
  Flame,
  Globe,
  MessageCircle,
  Moon,
  Palette,
  RotateCcw,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Sunrise,
  Trash2,
  Upload,
  User,
  Volume2,
} from 'lucide-react';
import { UnifiedHeader } from '@/components/UnifiedHeader';
import { ColorThemePicker } from '@/components/ColorThemePicker';
import { LanguagePicker } from '@/components/LanguagePicker';
import { CompassStylePicker } from '@/components/CompassStylePicker';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useTasbihLeaderboard } from '@/hooks/useTasbihLeaderboard';
import { useTasbihUsers } from '@/hooks/useTasbihUsers';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useDialog } from '@/hooks/useDialog';
import type { ThemeMode } from '@/theme/themeTokens';
import { useTheme } from '@/theme/useTheme';
import { useAdhkarCountsStore } from '@/hooks/useAdhkarCountsStore';
import { APP_VERSION, getWhatsAppUrl, shareApp } from '@/utils/globalUtils';
import { hapticService, type HapticIntensity } from '@/utils/hapticService';
import { storage } from '@/utils/storage';
import {
  clearTodayReminderMarkers,
  getNotificationPermission,
  requestNotificationPermission,
  sendAppNotification,
  type BrowserNotificationPermission,
} from '@/utils/notificationService';

import { TasbihProfileModal } from '@/components/TasbihProfileModal';
import { lazyNamed } from '@/utils/lazyImport';

const TasbihLeaderboardModal = lazyNamed(
  () => import('@/components/TasbihLeaderboardModal'),
  'TasbihLeaderboardModal'
);

interface SettingsPageProps {
  onOpenStatistics: () => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
}

export function SettingsPage({
  onOpenStatistics,
  onOpenPrivacy,
  onOpenTerms,
}: SettingsPageProps) {
  const {
    settings,
    dhikrList,
    stats,
    hasRollbackSnapshot,
    updateSettings,
    resetSettings,
    resetAllData,
    rollbackLastSnapshot,
    importBackupData,
    getTodayStats,
    getTotalCount,
    getStreak,
  } = useTasbihStore();
  const { resetAllAdhkarCounts } = useAdhkarCountsStore();
  const { t, currentLanguage, availableLanguages, isRTL } = useLanguageStore();
  const { showToast, showConfirm } = useDialog();
  const theme = useTheme();

  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [showCompassPicker, setShowCompassPicker] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
  const [profilePhotoError, setProfilePhotoError] = useState(false);
  const [notifPermission, setNotifPermission] = useState<BrowserNotificationPermission>(() =>
    getNotificationPermission()
  );
  const importInputRef = useRef<HTMLInputElement>(null);

  const todayStats = getTodayStats();
  const totalCount = getTotalCount();
  const streak = getStreak();
  const tasbihUsers = useTasbihUsers(totalCount, todayStats.count);
  const leaderboard = useTasbihLeaderboard({
    totalCount,
    todayCount: todayStats.count,
    todayDate: todayStats.date,
    streak,
  });

  useEffect(() => {
    setProfilePhotoError(false);
  }, [leaderboard.user?.photoURL]);

  const profileDisplayName =
    tasbihUsers.users.length > 1
      ? tasbihUsers.activeUser.name
      : leaderboard.myEntry?.displayName ||
        (tasbihUsers.activeUser.id === 'primary-user' && leaderboard.user?.displayName
          ? leaderboard.user.displayName
          : tasbihUsers.activeUser.name);

  const isGolden = theme.isGolden;
  const cardBg = theme.card;
  const ChevronIcon = isRTL ? ChevronLeft : ChevronRight;
  const activeLangName =
    availableLanguages.find((l) => l.code === currentLanguage)?.nativeName ?? 'العربية';

  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';

  const themeOptions: {
    id: ThemeMode;
    label: string;
    desc: string;
    swatchBg: string;
    swatchBorder: string;
    swatchText: string;
    Icon: typeof Sun;
  }[] = [
    {
      id: 'light',
      label: isArabic ? 'فاتح' : 'Light',
      desc: isArabic ? 'نهاري مريح' : 'Ivory & Emerald',
      swatchBg: '#F7F4EE',
      swatchBorder: '#1B4332',
      swatchText: '#173B2D',
      Icon: Sun,
    },
    {
      id: 'dark',
      label: isArabic ? 'داكن' : 'Dark',
      desc: isArabic ? 'ليلي هادئ' : 'Deep Slate',
      swatchBg: '#1B1F2E',
      swatchBorder: '#D4A853',
      swatchText: '#FFFFFF',
      Icon: Moon,
    },
    {
      id: 'golden',
      label: isArabic ? 'ذهبي' : 'Golden',
      desc: isArabic ? 'تباين عالٍ' : 'High Contrast',
      swatchBg: '#0B0A07',
      swatchBorder: '#F5C451',
      swatchText: '#FFD166',
      Icon: Sparkles,
    },
  ];

  const handleSelectTheme = (mode: ThemeMode) => {
    updateSettings({ theme: mode });
    if (settings.vibration) {
      hapticService.trigger('select');
    }
  };

  const handleShare = async () => {
    const res = await shareApp();
    if (res === 'copied') {
      showToast(t('copiedToClipboard') || 'تم نسخ رابط التطبيق للمشاركة', 'success');
    } else if (res === 'shared') {
      showToast(t('shareSuccess') || 'شكراً لمشاركة التطبيق', 'success');
    }
  };

  const handleExport = () => {
    try {
      let adhanSettings: unknown = null;
      const rawAdhan = storage.getItem('adhan_settings_v1');
      if (rawAdhan) {
        adhanSettings = JSON.parse(rawAdhan);
      }
      const payload = {
        exportedAt: new Date().toISOString(),
        version: APP_VERSION,
        settings,
        dhikrList,
        stats,
        adhanSettings,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sabbah-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(t('exportSuccess') || 'تم تصدير النسخة الاحتياطية بنجاح', 'success');
    } catch {
      showToast(t('exportError') || 'تعذر تصدير البيانات', 'error');
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        settings?: Record<string, unknown>;
        dhikrList?: unknown[];
        stats?: unknown[];
        adhanSettings?: Record<string, unknown> | null;
      };
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        (!parsed.settings && !parsed.dhikrList && !parsed.stats && !parsed.adhanSettings)
      ) {
        showToast(
          isArabic ? 'ملف النسخة الاحتياطية غير صالح' : 'Invalid backup file format',
          'error'
        );
        return;
      }

      showConfirm({
        title: isArabic ? 'استعادة النسخة الاحتياطية' : 'Restore Backup',
        message: isArabic
          ? 'سيتم استبدال الإعدادات والإحصائيات الحالية ببيانات الملف المختار. هل تريد المتابعة؟'
          : 'Current settings and statistics will be replaced with the selected backup. Continue?',
        confirmText: isArabic ? 'استعادة' : 'Restore',
        cancelText: t('cancel') || 'إلغاء',
        onConfirm: () => {
          importBackupData({
            settings: parsed.settings as Partial<typeof settings> | undefined,
            dhikrList: parsed.dhikrList as typeof dhikrList | undefined,
            stats: parsed.stats as typeof stats | undefined,
          });
          if (parsed.adhanSettings && typeof parsed.adhanSettings === 'object') {
            storage.setItem('adhan_settings_v1', JSON.stringify(parsed.adhanSettings));
            window.dispatchEvent(new Event('sabbah-adhan-settings-sync'));
          }
          showToast(
            isArabic ? 'تمت استعادة النسخة الاحتياطية بنجاح' : 'Backup restored successfully',
            'success'
          );
        },
      });
    } catch {
      showToast(
        isArabic ? 'تعذر قراءة ملف النسخة الاحتياطية' : 'Could not read backup file',
        'error'
      );
    }
  };

  const handleToggleNotifications = async () => {
    const next = !settings.notifications;
    updateSettings({ notifications: next });
    if (settings.vibration) {
      hapticService.trigger('select');
    }

    if (next) {
      const perm = await requestNotificationPermission();
      setNotifPermission(perm);
      if (perm === 'granted') {
        showToast('تم تفعيل التذكيرات وإشعارات المتصفح بنجاح', 'success');
      } else if (perm === 'denied') {
        showToast(
          'تم تفعيل التذكيرات داخل التطبيق. لتفعيل إشعارات المتصفح اسمح بالإشعارات من إعدادات الموقع',
          'info'
        );
      } else {
        showToast('تم تفعيل التذكيرات اليومية بنجاح', 'success');
      }
    } else {
      showToast('تم إيقاف التذكيرات', 'info');
    }
  };

  const handleRequestBrowserPermission = async () => {
    const perm = await requestNotificationPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      showToast('تم السماح بإشعارات المتصفح بنجاح', 'success');
    } else if (perm === 'denied') {
      showToast('تم حظر الإشعارات من المتصفح، فعّلها من أيقونة القفل بجانب الرابط', 'error');
    }
  };

  const handleSendTestNotification = async () => {
    if (settings.vibration) {
      hapticService.trigger('select');
    }
    if (!settings.notifications) {
      showToast(
        t('notificationsDisabledMessage') || 'يرجى تفعيل التذكيرات أولاً',
        'info'
      );
      return;
    }

    const title = t('appName') || 'سبّح';
    const body = t('morningReminderBody') || 'حان وقت أذكار الصباح والتسبيح';
    const perm = await requestNotificationPermission();
    setNotifPermission(perm);

    const dispatchedNative = sendAppNotification({
      title,
      body,
      tag: 'sabbah-test-notif',
    });

    showToast(body, dispatchedNative ? 'success' : 'info');
  };

  const handleToggleDailyTasbihReminder = async () => {
    const next = !(settings.dailyTasbihReminderEnabled ?? true);
    clearTodayReminderMarkers('dailyTasbih');
    updateSettings({ dailyTasbihReminderEnabled: next });
    if (settings.vibration) {
      hapticService.trigger('select');
    }

    if (next) {
      const perm = await requestNotificationPermission();
      setNotifPermission(perm);
      const timeLabel = settings.dailyTasbihReminderTime || '21:00';
      showToast(
        isArabic
          ? perm === 'granted'
            ? `تم ضبط التذكير اليومي للتسبيح الساعة ${timeLabel} مع تفعيل الإشعارات المحلية`
            : `تم تفعيل التذكير اليومي للتسبيح الساعة ${timeLabel}`
          : `Daily Tasbih reminder enabled at ${timeLabel}`,
        'success'
      );
    } else {
      showToast(
        isArabic ? 'تم إيقاف التذكير اليومي للتسبيح' : 'Daily Tasbih reminder turned off',
        'info'
      );
    }
  };

  const handleTestDailyTasbihReminder = async () => {
    if (settings.vibration) {
      hapticService.trigger('select');
    }
    const perm = await requestNotificationPermission();
    setNotifPermission(perm);

    const title = t('appName') || 'سبّح';
    const body = isArabic
      ? 'تذكير يومي للتسبيح: سبحان الله وبحمده، سبحان الله العظيم'
      : 'Daily Tasbih Reminder: Take a peaceful moment for dhikr';

    const dispatchedNative = sendAppNotification({
      title,
      body,
      tag: 'sabbah-daily-tasbih-test',
    });

    showToast(
      dispatchedNative
        ? body
        : isArabic
          ? `${body} (تنبيه داخل التطبيق)`
          : `${body} (in-app preview)`,
      dispatchedNative ? 'success' : 'info'
    );
  };

  const handleResetSettings = () => {
    showConfirm({
      title: t('resetSettings') || 'إعادة ضبط الإعدادات',
      message: t('resetSettingsConfirm') || 'هل تريد استعادة الإعدادات الافتراضية؟',
      confirmText: t('resetButton') || 'استعادة',
      cancelText: t('cancel') || 'إلغاء',
      onConfirm: () => {
        resetSettings();
        showToast(t('settingsResetSuccess') || 'تمت استعادة الإعدادات الافتراضية', 'success');
      },
    });
  };

  const handleRollback = () => {
    showConfirm({
      title: isArabic ? 'التراجع عن آخر تعديل' : 'Rollback Last Change',
      message: isArabic
        ? 'سيتم استعادة آخر نقطة حفظ تلقائية قبل الاستيراد أو إعادة الضبط. هل تريد المتابعة؟'
        : 'Restore the automatic snapshot saved before your last reset or backup restore?',
      confirmText: isArabic ? 'استعادة' : 'Rollback',
      cancelText: t('cancel') || 'إلغاء',
      onConfirm: () => {
        const ok = rollbackLastSnapshot();
        showToast(
          ok
            ? isArabic
              ? 'تم التراجع واستعادة نقطة الحفظ السابقة بنجاح'
              : 'Rolled back to previous snapshot successfully'
            : isArabic
              ? 'لا توجد نقطة حفظ سابقة متاحة'
              : 'No snapshot available to restore',
          ok ? 'success' : 'info'
        );
      },
    });
  };

  const handleDeleteAll = () => {
    showConfirm({
      title: t('deleteAllData') || 'حذف جميع البيانات',
      message:
        t('resetDataConfirm') || 'سيتم حذف جميع الأذكار المضافة والإحصائيات والعدادات نهائياً.',
      confirmText: t('delete') || 'حذف',
      cancelText: t('cancel') || 'إلغاء',
      destructive: true,
      onConfirm: () => {
        resetAllData();
        resetAllAdhkarCounts();
        showToast(t('dataResetSuccess') || 'تم مسح جميع البيانات', 'success');
      },
    });
  };

  const switchTrackOff = isGolden ? '#332B18' : theme.isDarkLike ? '#353B4E' : '#CBD5E1';
  const switchTrackOn = isGolden ? '#F5C451' : '#D4A853';

  return (
    <div className="flex-1 flex flex-col pb-28">
      <UnifiedHeader
        title={t('settings') || 'الإعدادات'}
        subtitle={t('customizeApp') || 'تخصيص المظهر والتفاعل والبيانات'}
      />

      <main className="w-full max-w-[1040px] mx-auto px-4 flex-1 flex flex-col gap-5">
        {/* User Profile Hero Card */}
        <section>
          <p className="text-xs font-extrabold px-1 mb-2" style={{ color: theme.textSecondary }}>
            {isArabic ? 'الملف الشخصي' : 'Profile'}
          </p>
          <button
            type="button"
            onClick={() => {
              if (settings.vibration) {
                hapticService.trigger('select');
              }
              setShowProfileModal(true);
            }}
            className="w-full rounded-3xl border p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer surface-card"
            style={{ backgroundColor: cardBg, borderColor: theme.border }}
            aria-label={isArabic ? 'فتح الملف الشخصي' : 'Open profile'}
          >
            <div className="flex items-center gap-4 min-w-0">
              <div
                className="w-14 h-14 rounded-2xl border flex items-center justify-center overflow-hidden shrink-0"
                style={{
                  backgroundColor: isGolden
                    ? 'rgba(245, 196, 81, 0.16)'
                    : 'rgba(212, 168, 83, 0.14)',
                  borderColor: leaderboard.user ? theme.accent : theme.border,
                  color: theme.accent,
                }}
              >
                {leaderboard.user?.photoURL && !profilePhotoError ? (
                  <img
                    src={leaderboard.user.photoURL}
                    alt={profileDisplayName}
                    referrerPolicy="no-referrer"
                    onError={() => setProfilePhotoError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User size={24} />
                )}
              </div>

              <div className="text-start min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-base font-extrabold truncate" style={{ color: theme.text }}>
                    {profileDisplayName}
                  </p>
                  {leaderboard.myRank !== null && (
                    <span
                      className="text-xs font-extrabold tabular-nums"
                      style={{ color: theme.accent }}
                    >
                      · {isArabic ? `المرتبة #${leaderboard.myRank}` : `Rank #${leaderboard.myRank}`}
                    </span>
                  )}
                </div>
                <p className="text-xs truncate mt-0.5" style={{ color: theme.textSecondary }}>
                  {leaderboard.user?.email
                    ? leaderboard.user.email
                    : isArabic
                      ? 'الهدف اليومي، السحابة، وإنجازات الذكر'
                      : 'Daily goal, cloud sync & dhikr milestones'}
                </p>
                <div
                  className="flex items-center gap-2.5 mt-1.5 text-[11px] font-bold tabular-nums"
                  style={{ color: theme.textSecondary }}
                >
                  <span>
                    {isArabic ? 'اليوم:' : 'Today:'} {todayStats.count}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Flame size={12} className="text-amber-500" />
                    {streak} {t('days') || 'يوم'}
                  </span>
                </div>
              </div>
            </div>

            <ChevronIcon size={18} color={theme.textSecondary} className="shrink-0" />
          </button>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          <div className="flex flex-col gap-5">
        {/* Appearance Section */}
        <section>
          <p className="text-xs font-extrabold px-1 mb-2" style={{ color: theme.textSecondary }}>
            {t('appearance') || 'المظهر'}
          </p>
          <div
            className="rounded-2xl border overflow-hidden divide-y surface-card"
            style={{
              backgroundColor: cardBg,
              borderColor: theme.border,
            }}
          >
            {/* 3-Way Theme Selector: Light / Dark / Golden */}
            <div className="p-4" style={{ borderColor: theme.border }}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{
                      backgroundColor: isGolden
                        ? 'rgba(245, 196, 81, 0.2)'
                        : 'rgba(212, 168, 83, 0.16)',
                      color: theme.accent,
                    }}
                  >
                    {theme.mode === 'light' ? (
                      <Sun size={18} />
                    ) : theme.mode === 'golden' ? (
                      <Sparkles size={18} />
                    ) : (
                      <Moon size={18} />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold" style={{ color: theme.text }}>
                      {t('theme') || 'سمة التطبيق'}
                    </p>
                    <p className="text-xs" style={{ color: theme.textSecondary }}>
                      {themeOptions.find((o) => o.id === theme.mode)?.label}
                    </p>
                  </div>
                </div>
              </div>

              <div
                className="grid grid-cols-3 gap-2.5"
                role="radiogroup"
                aria-label={t('theme') || 'سمة التطبيق'}
              >
                {themeOptions.map((opt) => {
                  const active = theme.mode === opt.id;
                  const Icon = opt.Icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handleSelectTheme(opt.id)}
                      className="relative flex flex-col items-center gap-1.5 p-3 rounded-2xl border-2 transition-all cursor-pointer"
                      style={{
                        backgroundColor: opt.swatchBg,
                        borderColor: active ? opt.swatchBorder : theme.border,
                        color: opt.swatchText,
                        boxShadow: active ? `0 0 0 2px ${opt.swatchBorder}33` : undefined,
                      }}
                    >
                      {active && (
                        <span
                          className="absolute top-2 right-2 w-4 h-4 rounded-full flex items-center justify-center"
                          style={{
                            backgroundColor: opt.swatchBorder,
                            color: opt.id === 'light' ? '#FFFFFF' : '#0B0A07',
                          }}
                        >
                          <Check size={10} strokeWidth={3} />
                        </span>
                      )}
                      <Icon size={20} color={opt.swatchText} />
                      <span className="text-xs font-extrabold">{opt.label}</span>
                      <span className="text-[10px] opacity-80 truncate max-w-full">
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color & Background Theme */}
            <button
              type="button"
              onClick={() => setShowThemePicker(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#2D8B6F]/15 text-[#2D8B6F] flex items-center justify-center">
                  <Palette size={18} />
                </div>
                <div className="text-start">
                  <p className="text-sm font-bold" style={{ color: theme.text }}>
                    {t('colorTheme') || 'ألوان وخلفيات التطبيق'}
                  </p>
                  <p className="text-xs" style={{ color: theme.textSecondary }}>
                    {t('customizeAppearance') || 'تخصيص الألوان وصورة الخلفية'}
                  </p>
                </div>
              </div>
              <ChevronIcon size={18} color={theme.textSecondary} />
            </button>

            {/* Compass Style */}
            <button
              type="button"
              onClick={() => setShowCompassPicker(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#3777A8]/15 text-[#3777A8] flex items-center justify-center">
                  <Compass size={18} />
                </div>
                <div className="text-start">
                  <p className="text-sm font-bold" style={{ color: theme.text }}>
                    {t('compassAppearance') || 'مظهر بوصلة القبلة'}
                  </p>
                </div>
              </div>
              <ChevronIcon size={18} color={theme.textSecondary} />
            </button>

            {/* Language */}
            <button
              type="button"
              onClick={() => setShowLangPicker(true)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#7656A8]/15 text-[#7656A8] flex items-center justify-center">
                  <Globe size={18} />
                </div>
                <div className="text-start">
                  <p className="text-sm font-bold" style={{ color: theme.text }}>
                    {t('language') || 'اللغة'}
                  </p>
                  <p className="text-xs" style={{ color: theme.textSecondary }}>
                    {activeLangName}
                  </p>
                </div>
              </div>
              <ChevronIcon size={18} color={theme.textSecondary} />
            </button>
          </div>
        </section>

        {/* Interaction & Stats */}
        <section>
          <p className="text-xs font-extrabold px-1 mb-2" style={{ color: theme.textSecondary }}>
            {t('interaction') || 'التفاعل والإحصائيات'}
          </p>
          <div
            className="rounded-2xl border overflow-hidden divide-y surface-card"
            style={{ backgroundColor: cardBg, borderColor: theme.border }}
          >
            {/* Statistics */}
            <button
              type="button"
              onClick={onOpenStatistics}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{
                    backgroundColor: 'rgba(212, 168, 83, 0.16)',
                    color: theme.accent,
                  }}
                >
                  <BarChart3 size={18} />
                </div>
                <div className="text-start">
                  <p className="text-sm font-bold" style={{ color: theme.text }}>
                    {t('statistics') || 'الإحصائيات اليومية'}
                  </p>
                </div>
              </div>
              <ChevronIcon size={18} color={theme.textSecondary} />
            </button>

            {/* Sound toggle */}
            <div
              className="px-4 py-3.5 flex items-center justify-between gap-3"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#238A86]/15 text-[#238A86] flex items-center justify-center">
                  <Volume2 size={18} />
                </div>
                <div>
                  <p className="text-sm font-bold" style={{ color: theme.text }}>
                    {t('sound') || 'صوت التسبيح'}
                  </p>
                  <p className="text-xs" style={{ color: theme.textSecondary }}>
                    {t('soundOnInteraction') || 'تفعيل صوت النقر عند التسبيح'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.sound}
                onClick={() => updateSettings({ sound: !settings.sound })}
                className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer flex items-center ${
                  settings.sound ? 'justify-end' : 'justify-start'
                }`}
                style={{
                  backgroundColor: settings.sound ? switchTrackOn : switchTrackOff,
                }}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow" />
              </button>
            </div>

            {/* Vibration toggle, per-count feedback & intensity */}
            <div
              className="px-4 py-3.5 flex flex-col gap-3"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#B85D78]/15 text-[#B85D78] flex items-center justify-center">
                    <Smartphone size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold" style={{ color: theme.text }}>
                      {t('vibration') || 'الاهتزاز'}
                    </p>
                    <p className="text-xs" style={{ color: theme.textSecondary }}>
                      {t('vibrationOnTap') || 'تفعيل الردود الاهتزازية اللمسية للتطبيق'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.vibration}
                  aria-label={t('vibration') || 'الاهتزاز'}
                  onClick={() => {
                    const next = !settings.vibration;
                    updateSettings({ vibration: next });
                    if (next) {
                      hapticService.trigger('tap', settings.vibrationIntensity || 'medium');
                    } else {
                      hapticService.cancel();
                    }
                  }}
                  className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer flex items-center shrink-0 ${
                    settings.vibration ? 'justify-end' : 'justify-start'
                  }`}
                  style={{
                    backgroundColor: settings.vibration ? switchTrackOn : switchTrackOff,
                  }}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow" />
                </button>
              </div>

              {(() => {
                const perCountSetting = settings.hapticPerCountEnabled ?? true;
                const perCountActive = settings.vibration && perCountSetting;
                const currentInterval = Math.max(
                  1,
                  Math.min(1000, Math.round(settings.hapticCountInterval || 1))
                );
                return (
                  <div
                    className="rounded-xl p-3.5 flex flex-col gap-3"
                    style={{
                      backgroundColor: theme.cardElevated,
                    }}
                  >
                    {/* Per-count haptic feedback toggle */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold" style={{ color: theme.text }}>
                          {isArabic
                            ? 'الاهتزاز لكل عدد من التسبيحات'
                            : 'Haptic Feedback per Tasbih Count'}
                        </p>
                        <p className="text-[11px] leading-snug mt-0.5" style={{ color: theme.textSecondary }}>
                          {!perCountActive
                            ? isArabic
                              ? 'معطّل أثناء العد (يبقى الاهتزاز عند إتمام الهدف فقط عند تفعيل الاهتزاز)'
                              : 'Off while counting (vibrates only on goal completion when vibration is enabled)'
                            : currentInterval === 1
                              ? isArabic
                                ? 'اهتزاز لمسي لطيف مع كل تسبيحة واحدة'
                                : 'Gentle tactile feedback on every single tasbih'
                              : isArabic
                                ? `اهتزاز لمسي كل ${currentInterval} تسبيحة وعند إتمام الهدف`
                                : `Tactile feedback every ${currentInterval} tasbihat and on goal completion`}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={perCountActive}
                        aria-label={
                          isArabic
                            ? 'الاهتزاز لكل عدد من التسبيحات'
                            : 'Haptic Feedback per Tasbih Count'
                        }
                        onClick={() => {
                          if (!perCountActive) {
                            updateSettings({
                              vibration: true,
                              hapticPerCountEnabled: true,
                            });
                            hapticService.trigger('tap', settings.vibrationIntensity || 'medium');
                          } else {
                            updateSettings({ hapticPerCountEnabled: false });
                          }
                        }}
                        className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer flex items-center shrink-0 ${
                          perCountActive ? 'justify-end' : 'justify-start'
                        }`}
                        style={{
                          backgroundColor: perCountActive ? switchTrackOn : switchTrackOff,
                        }}
                      >
                        <span className="w-5 h-5 rounded-full bg-white shadow" />
                      </button>
                    </div>

                    {perCountActive && (
                      <div
                        className="pt-2.5 border-t flex flex-col gap-2"
                        style={{ borderColor: theme.border }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold" style={{ color: theme.textSecondary }}>
                            {isArabic ? 'التكرار: الاهتزاز كل' : 'Frequency: Vibrate every'}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={1}
                              max={1000}
                              value={currentInterval}
                              aria-label={
                                isArabic ? 'عدد التسبيحات بين كل اهتزاز' : 'Tasbih count interval'
                              }
                              onChange={(e) => {
                                const parsed = parseInt(e.target.value, 10);
                                if (!Number.isNaN(parsed)) {
                                  updateSettings({
                                    hapticCountInterval: Math.max(1, Math.min(1000, parsed)),
                                  });
                                }
                              }}
                              className="w-16 h-8 px-2 rounded-lg border text-xs font-extrabold text-center tabular-nums focus:outline-none"
                              style={{
                                backgroundColor: cardBg,
                                borderColor: theme.border,
                                color: theme.text,
                              }}
                            />
                            <span className="text-[11px] font-bold" style={{ color: theme.textSecondary }}>
                              {isArabic ? 'تسبيحة' : 'counts'}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-5 gap-1.5">
                          {[1, 5, 10, 33, 100].map((preset) => {
                            const active = currentInterval === preset;
                            return (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => {
                                  updateSettings({ hapticCountInterval: preset });
                                  hapticService.trigger(
                                    preset === 1 ? 'tap' : 'milestone',
                                    settings.vibrationIntensity || 'medium'
                                  );
                                }}
                                className="min-h-[36px] rounded-lg border text-xs font-extrabold tabular-nums transition-colors cursor-pointer"
                                style={
                                  active
                                    ? {
                                        backgroundColor: isGolden ? '#F5C451' : '#D4A853',
                                        color: isGolden ? '#0B0A07' : '#173B2D',
                                        borderColor: isGolden ? '#F5C451' : '#D4A853',
                                      }
                                    : {
                                        backgroundColor: cardBg,
                                        color: theme.text,
                                        borderColor: theme.border,
                                      }
                                }
                              >
                                {preset === 1
                                  ? isArabic
                                    ? 'كل ١'
                                    : '1'
                                  : preset}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {settings.vibration && (
                      <div
                        className="pt-2.5 border-t flex flex-col gap-2"
                        style={{ borderColor: theme.border }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold" style={{ color: theme.textSecondary }}>
                            {isArabic ? 'قوة الاهتزاز' : 'Haptic Intensity'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const ok = hapticService.trigger(
                                'milestone',
                                settings.vibrationIntensity || 'medium'
                              );
                              if (!ok) {
                                showToast(
                                  isArabic
                                    ? 'متصفحك أو جهازك لا يدعم واجهة الاهتزاز'
                                    : 'Vibration API is not supported on this browser/device',
                                  'info'
                                );
                              }
                            }}
                            className="text-[11px] font-extrabold hover:underline cursor-pointer"
                            style={{ color: theme.accent }}
                          >
                            {isArabic ? 'تجربة الاهتزاز' : 'Test Haptic'}
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { id: 'light', label: isArabic ? 'خفيف' : 'Light' },
                              { id: 'medium', label: isArabic ? 'متوسط' : 'Medium' },
                              { id: 'strong', label: isArabic ? 'قوي' : 'Strong' },
                            ] as { id: HapticIntensity; label: string }[]
                          ).map((opt) => {
                            const active = (settings.vibrationIntensity || 'medium') === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  updateSettings({ vibrationIntensity: opt.id });
                                  hapticService.setIntensity(opt.id);
                                  hapticService.trigger('tap', opt.id);
                                }}
                                className="min-h-[36px] rounded-lg border text-xs font-extrabold transition-colors cursor-pointer"
                                style={
                                  active
                                    ? {
                                        backgroundColor: isGolden ? '#F5C451' : '#D4A853',
                                        color: isGolden ? '#0B0A07' : '#173B2D',
                                        borderColor: isGolden ? '#F5C451' : '#D4A853',
                                      }
                                    : {
                                        backgroundColor: cardBg,
                                        color: theme.text,
                                        borderColor: theme.border,
                                      }
                                }
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Notifications toggle + Preview + Daily Schedule */}
            <div className="px-4 py-3.5 flex flex-col gap-3" style={{ borderColor: theme.border }}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => void handleSendTestNotification()}
                    className="relative w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all active:scale-90 cursor-pointer"
                    style={
                      settings.notifications
                        ? {
                            backgroundColor: isGolden
                              ? 'rgba(245, 196, 81, 0.22)'
                              : theme.isDarkLike
                                ? 'rgba(212, 168, 83, 0.2)'
                                : 'rgba(212, 168, 83, 0.22)',
                            color: isGolden
                              ? '#FFD166'
                              : theme.isDarkLike
                                ? '#D4A853'
                                : '#9A6B13',
                          }
                        : {
                            backgroundColor: theme.cardElevated,
                            color: theme.textSecondary,
                          }
                    }
                    aria-label={t('sendTestNotification') || 'إرسال إشعار تجريبي'}
                    title={t('sendTestNotification') || 'إرسال إشعار تجريبي'}
                  >
                    {settings.notifications ? (
                      <BellRing size={19} strokeWidth={2.2} />
                    ) : (
                      <BellOff size={18} strokeWidth={2} />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p className="text-sm font-bold" style={{ color: theme.text }}>
                      {t('notifications') || 'التذكيرات'}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleSendTestNotification()}
                      className="min-h-[32px] inline-flex items-center gap-1.5 text-xs font-bold hover:underline cursor-pointer"
                      style={{
                        color: settings.notifications
                          ? isGolden
                            ? '#FFD166'
                            : theme.isDarkLike
                              ? '#D4A853'
                              : '#9A6B13'
                          : theme.textSecondary,
                      }}
                    >
                      <Send size={12} strokeWidth={2.2} />
                      <span>{t('sendTestNotification') || 'إرسال إشعار تجريبي'}</span>
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.notifications}
                  aria-label={t('notifications') || 'التذكيرات'}
                  onClick={() => void handleToggleNotifications()}
                  className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer flex items-center shrink-0 ${
                    settings.notifications ? 'justify-end' : 'justify-start'
                  }`}
                  style={{
                    backgroundColor: settings.notifications ? switchTrackOn : switchTrackOff,
                  }}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow" />
                </button>
              </div>

              {settings.notifications && (
                <div
                  className="rounded-xl p-3.5 flex flex-col gap-2.5"
                  style={{
                    backgroundColor: theme.cardElevated,
                  }}
                >
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="flex flex-col gap-1">
                      <span
                        className="text-[11px] font-bold flex items-center gap-1"
                        style={{ color: theme.textSecondary }}
                      >
                        <Sunrise size={13} color={theme.accent} />
                        <span>أذكار الصباح</span>
                      </span>
                      <input
                        type="time"
                        value={settings.morningReminderTime || '06:00'}
                        onChange={(e) => {
                          clearTodayReminderMarkers('morning');
                          updateSettings({ morningReminderTime: e.target.value || '06:00' });
                        }}
                        className="w-full min-h-[38px] px-2.5 py-1 rounded-lg border text-xs font-bold tabular-nums focus:outline-none"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: theme.border,
                          color: theme.text,
                        }}
                      />
                    </label>

                    <label className="flex flex-col gap-1">
                      <span
                        className="text-[11px] font-bold flex items-center gap-1"
                        style={{ color: theme.textSecondary }}
                      >
                        <Moon size={13} color={theme.accent} />
                        <span>أذكار المساء</span>
                      </span>
                      <input
                        type="time"
                        value={settings.eveningReminderTime || '18:00'}
                        onChange={(e) => {
                          clearTodayReminderMarkers('evening');
                          updateSettings({ eveningReminderTime: e.target.value || '18:00' });
                        }}
                        className="w-full min-h-[38px] px-2.5 py-1 rounded-lg border text-xs font-bold tabular-nums focus:outline-none"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: theme.border,
                          color: theme.text,
                        }}
                      />
                    </label>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className="flex items-center gap-1.5 font-semibold"
                      style={{
                        color:
                          notifPermission === 'granted'
                            ? '#2D8B6F'
                            : notifPermission === 'denied'
                              ? '#C84F4F'
                              : theme.textSecondary,
                      }}
                    >
                      <Clock size={12} />
                      <span>
                        {notifPermission === 'granted'
                          ? 'إشعارات النظام مفعّلة ومجدولة يومياً'
                          : notifPermission === 'denied'
                            ? 'الإشعارات محظورة في المتصفح (يعمل التنبيه داخل التطبيق)'
                            : notifPermission === 'unsupported'
                              ? 'التنبيهات نشطة داخل التطبيق يومياً'
                              : 'اسمح بإشعارات المتصفح لتصلك التنبيهات في الخلفية'}
                      </span>
                    </span>

                    {notifPermission === 'default' && (
                      <button
                        type="button"
                        onClick={() => void handleRequestBrowserPermission()}
                        className="px-2.5 py-1 rounded-lg font-extrabold shrink-0 cursor-pointer"
                        style={{
                          backgroundColor: isGolden ? '#F5C451' : '#D4A853',
                          color: isGolden ? '#0B0A07' : '#173B2D',
                        }}
                      >
                        تفعيل الإذن
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Daily Tasbih Reminder (تذكير يومي للتسبيح) */}
            <div className="px-4 py-3.5 flex flex-col gap-3" style={{ borderColor: theme.border }}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor:
                        (settings.dailyTasbihReminderEnabled ?? true)
                          ? isGolden
                            ? 'rgba(245, 196, 81, 0.22)'
                            : 'rgba(45, 139, 111, 0.16)'
                          : theme.cardElevated,
                      color:
                        (settings.dailyTasbihReminderEnabled ?? true)
                          ? theme.accent
                          : theme.textSecondary,
                    }}
                  >
                    <Clock size={19} strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold" style={{ color: theme.text }}>
                      {isArabic ? 'تذكير يومي للتسبيح' : 'Daily Tasbih Reminder'}
                    </p>
                    <p className="text-xs" style={{ color: theme.textSecondary }}>
                      {isArabic
                        ? 'إرسال تنبيه محلي يومي في الوقت الذي تحدده للتسبيح'
                        : 'Sends a daily local notification at your chosen time'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.dailyTasbihReminderEnabled ?? true}
                  aria-label={isArabic ? 'تذكير يومي للتسبيح' : 'Daily Tasbih Reminder'}
                  onClick={() => void handleToggleDailyTasbihReminder()}
                  className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer flex items-center shrink-0 ${
                    (settings.dailyTasbihReminderEnabled ?? true) ? 'justify-end' : 'justify-start'
                  }`}
                  style={{
                    backgroundColor: (settings.dailyTasbihReminderEnabled ?? true)
                      ? switchTrackOn
                      : switchTrackOff,
                  }}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow" />
                </button>
              </div>

              {(settings.dailyTasbihReminderEnabled ?? true) && (
                <div
                  className="rounded-xl p-3.5 flex flex-col gap-3"
                  style={{
                    backgroundColor: theme.cardElevated,
                  }}
                >
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
                    <label className="flex-1 flex flex-col gap-1">
                      <span
                        className="text-[11px] font-bold flex items-center gap-1"
                        style={{ color: theme.textSecondary }}
                      >
                        <Clock size={13} color={theme.accent} />
                        <span>{isArabic ? 'وقت التذكير اليومي' : 'Reminder Time'}</span>
                      </span>
                      <input
                        type="time"
                        value={settings.dailyTasbihReminderTime || '21:00'}
                        onChange={(e) => {
                          const nextTime = e.target.value || '21:00';
                          clearTodayReminderMarkers('dailyTasbih');
                          updateSettings({ dailyTasbihReminderTime: nextTime });
                        }}
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-extrabold tabular-nums focus:outline-none"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: theme.border,
                          color: theme.text,
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => void handleTestDailyTasbihReminder()}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-lg border text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                      style={{
                        backgroundColor: cardBg,
                        borderColor: theme.accent,
                        color: theme.accent,
                      }}
                    >
                      <Send size={13} />
                      <span>{isArabic ? 'تجربة التنبيه المحلي' : 'Test Reminder'}</span>
                    </button>
                  </div>

                  {/* Quick Time Presets */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-bold" style={{ color: theme.textSecondary }}>
                      {isArabic ? 'أوقات سريعة:' : 'Quick presets:'}
                    </span>
                    {[
                      { time: '09:00', labelAr: '09:00 ص', labelEn: '9:00 AM' },
                      { time: '16:00', labelAr: '04:00 م', labelEn: '4:00 PM' },
                      { time: '21:00', labelAr: '09:00 م', labelEn: '9:00 PM' },
                    ].map((preset) => {
                      const active = (settings.dailyTasbihReminderTime || '21:00') === preset.time;
                      return (
                        <button
                          key={preset.time}
                          type="button"
                          onClick={() => {
                            clearTodayReminderMarkers('dailyTasbih');
                            updateSettings({ dailyTasbihReminderTime: preset.time });
                          }}
                          className="min-h-[30px] px-2.5 py-0.5 rounded-lg border text-[11px] font-bold tabular-nums cursor-pointer transition-colors"
                          style={
                            active
                              ? {
                                  backgroundColor: theme.accent,
                                  borderColor: theme.accent,
                                  color: isGolden ? '#0B0A07' : '#173B2D',
                                }
                              : {
                                  backgroundColor: cardBg,
                                  borderColor: theme.border,
                                  color: theme.textSecondary,
                                }
                          }
                        >
                          {isArabic ? preset.labelAr : preset.labelEn}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className="font-semibold"
                      style={{
                        color:
                          notifPermission === 'granted'
                            ? '#2D8B6F'
                            : notifPermission === 'denied'
                              ? '#C84F4F'
                              : theme.textSecondary,
                      }}
                    >
                      {notifPermission === 'granted'
                        ? isArabic
                          ? 'إذن التنبيه المحلي مفعّل — سيصلك إشعار يومياً في الموعد المحدد'
                          : 'Local notification permission granted'
                        : notifPermission === 'denied'
                          ? isArabic
                            ? 'الإشعارات محظورة من المتصفح (سيظهر التنبيه داخل التطبيق)'
                            : 'Browser permission denied (in-app alert active)'
                          : isArabic
                            ? 'اضغط "تفعيل الإذن" للسماح بإرسال إشعار محلي للنظام'
                            : 'Allow browser permission for system local notifications'}
                    </span>
                    {notifPermission === 'default' && (
                      <button
                        type="button"
                        onClick={() => void handleRequestBrowserPermission()}
                        className="px-2.5 py-1 rounded-lg font-extrabold shrink-0 cursor-pointer"
                        style={{
                          backgroundColor: isGolden ? '#F5C451' : '#D4A853',
                          color: isGolden ? '#0B0A07' : '#173B2D',
                        }}
                      >
                        {isArabic ? 'تفعيل الإذن' : 'Allow'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
          </div>

          <div className="flex flex-col gap-5">
        {/* Data Management */}
        <section>
          <p className="text-xs font-extrabold px-1 mb-2" style={{ color: theme.textSecondary }}>
            {t('dataManagement') || 'إدارة البيانات'}
          </p>
          <div
            className="rounded-2xl border overflow-hidden divide-y surface-card"
            style={{ backgroundColor: cardBg, borderColor: theme.border }}
          >
            <button
              type="button"
              onClick={handleExport}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#2D8B6F]/15 text-[#2D8B6F] flex items-center justify-center">
                  <Download size={18} />
                </div>
                <div className="text-start">
                  <p className="text-sm font-bold" style={{ color: theme.text }}>
                    {t('exportData') || 'تصدير البيانات'}
                  </p>
                </div>
              </div>
              <ChevronIcon size={18} color={theme.textSecondary} />
            </button>

            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#3777A8]/15 text-[#3777A8] flex items-center justify-center">
                  <Upload size={18} />
                </div>
                <div className="text-start">
                  <p className="text-sm font-bold" style={{ color: theme.text }}>
                    {isArabic ? 'استيراد نسخة احتياطية' : 'Restore Backup'}
                  </p>
                </div>
              </div>
              <ChevronIcon size={18} color={theme.textSecondary} />
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleImportFile(e)}
              className="hidden"
              aria-hidden="true"
            />

            {hasRollbackSnapshot && (
              <button
                type="button"
                onClick={handleRollback}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                style={{ borderColor: theme.border }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                    <RotateCcw size={18} />
                  </div>
                  <div className="text-start">
                    <p className="text-sm font-bold" style={{ color: theme.text }}>
                      {isArabic ? 'التراجع عن آخر تعديل' : 'Undo Last Change (Rollback)'}
                    </p>
                  </div>
                </div>
                <ChevronIcon size={18} color={theme.textSecondary} />
              </button>
            )}

            <button
              type="button"
              onClick={handleResetSettings}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                  <RotateCcw size={18} />
                </div>
                <div className="text-start">
                  <p className="text-sm font-bold" style={{ color: theme.text }}>
                    {t('resetSettings') || 'إعادة ضبط الإعدادات'}
                  </p>
                </div>
              </div>
              <ChevronIcon size={18} color={theme.textSecondary} />
            </button>

            <button
              type="button"
              onClick={handleDeleteAll}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-red-500/5 transition-colors cursor-pointer"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-red-500/15 text-red-500 flex items-center justify-center">
                  <Trash2 size={18} />
                </div>
                <div className="text-start">
                  <p className="text-sm font-bold text-red-500">
                    {t('deleteAllData') || 'حذف جميع البيانات'}
                  </p>
                </div>
              </div>
              <ChevronIcon size={18} color="#C84F4F" />
            </button>
          </div>
        </section>

        {/* Support & Legal */}
        <section>
          <p className="text-xs font-extrabold px-1 mb-2" style={{ color: theme.textSecondary }}>
            {t('aboutSupport') || 'الدعم والمعلومات'}
          </p>
          <div
            className="rounded-2xl border overflow-hidden divide-y surface-card"
            style={{ backgroundColor: cardBg, borderColor: theme.border }}
          >
            <button
              type="button"
              onClick={() => void handleShare()}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#3777A8]/15 text-[#3777A8] flex items-center justify-center">
                  <Share2 size={18} />
                </div>
                <p className="text-sm font-bold" style={{ color: theme.text }}>
                  {t('shareApp') || 'مشاركة التطبيق'}
                </p>
              </div>
              <ChevronIcon size={18} color={theme.textSecondary} />
            </button>

            <a
              href={getWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#25D366]/15 text-[#25D366] flex items-center justify-center">
                  <MessageCircle size={18} />
                </div>
                <p className="text-sm font-bold" style={{ color: theme.text }}>
                  {t('contactUsWhatsApp') || 'تواصل معنا عبر واتساب'}
                </p>
              </div>
              <ChevronIcon size={18} color={theme.textSecondary} />
            </a>

            <button
              type="button"
              onClick={onOpenPrivacy}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#2D8B6F]/15 text-[#2D8B6F] flex items-center justify-center">
                  <ShieldCheck size={18} />
                </div>
                <p className="text-sm font-bold" style={{ color: theme.text }}>
                  {t('privacy') || 'سياسة الخصوصية'}
                </p>
              </div>
              <ChevronIcon size={18} color={theme.textSecondary} />
            </button>

            <button
              type="button"
              onClick={onOpenTerms}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              style={{ borderColor: theme.border }}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#7656A8]/15 text-[#7656A8] flex items-center justify-center">
                  <FileText size={18} />
                </div>
                <p className="text-sm font-bold" style={{ color: theme.text }}>
                  {t('terms') || 'شروط الاستخدام'}
                </p>
              </div>
              <ChevronIcon size={18} color={theme.textSecondary} />
            </button>
          </div>
        </section>
          </div>
        </div>

        <p
          className="text-center text-xs font-semibold opacity-75 pb-2 tabular-nums"
          style={{ color: theme.textSecondary }}
        >
          {t('appName') || 'سبّح'} • {t('version') || 'الإصدار'} {APP_VERSION}
        </p>
      </main>

      <ColorThemePicker visible={showThemePicker} onClose={() => setShowThemePicker(false)} />
      <LanguagePicker visible={showLangPicker} onClose={() => setShowLangPicker(false)} />
      <CompassStylePicker visible={showCompassPicker} onClose={() => setShowCompassPicker(false)} />

      {showProfileModal && (
        <TasbihProfileModal
          open={showProfileModal}
          onClose={() => setShowProfileModal(false)}
          isArabic={isArabic}
          user={leaderboard.user}
          authReady={leaderboard.authReady}
          myEntry={leaderboard.myEntry}
          myRank={leaderboard.myRank}
          isSyncing={leaderboard.isSyncing}
          isSigningIn={leaderboard.isSigningIn}
          currentLocalDate={leaderboard.currentLocalDate}
          todayCount={todayStats.count}
          todayCompleted={todayStats.dhikrCompleted}
          totalCount={totalCount}
          streak={streak}
          dailyGoal={settings.dailyGoal || 100}
          localUsers={tasbihUsers.users}
          activeLocalUser={tasbihUsers.activeUser}
          onUpdateDailyGoal={(nextGoal) => updateSettings({ dailyGoal: nextGoal })}
          onRenameLocalUser={tasbihUsers.renameUser}
          onAddLocalUser={tasbihUsers.addUser}
          onSwitchLocalUser={tasbihUsers.switchUser}
          onSignIn={leaderboard.signInWithGoogle}
          onSwitchGoogleAccount={leaderboard.switchGoogleAccount}
          onSignOut={leaderboard.signOutUser}
          onSyncNow={leaderboard.syncScore}
          onUpdateDisplayName={leaderboard.updateDisplayName}
          onOpenStatistics={onOpenStatistics}
          onOpenLeaderboard={() => {
            setShowLeaderboardModal(true);
            if (leaderboard.user) {
              void leaderboard.syncScore().catch(() => {});
            }
          }}
        />
      )}

      <Suspense fallback={null}>
        {showLeaderboardModal && (
          <TasbihLeaderboardModal
            open={showLeaderboardModal}
            onClose={() => setShowLeaderboardModal(false)}
            user={leaderboard.user}
            authReady={leaderboard.authReady}
            entries={leaderboard.entries}
            myEntry={leaderboard.myEntry}
            myRank={leaderboard.myRank}
            cloudActiveTodayCount={leaderboard.cloudActiveTodayCount}
            cloudTotalTasbih={leaderboard.cloudTotalTasbih}
            isLoading={leaderboard.isLoading}
            isSyncing={leaderboard.isSyncing}
            isSigningIn={leaderboard.isSigningIn}
            errorMessage={leaderboard.errorMessage}
            currentLocalDate={leaderboard.currentLocalDate}
            localTotalCount={totalCount}
            localTodayCount={todayStats.count}
            localStreak={streak}
            localUsers={tasbihUsers.users}
            activeLocalUserId={tasbihUsers.activeUserId}
            onAddLocalUser={tasbihUsers.addUser}
            onSwitchLocalUser={tasbihUsers.switchUser}
            onRemoveLocalUser={tasbihUsers.removeUser}
            getSortedEntries={leaderboard.getSortedEntries}
            onSignIn={leaderboard.signInWithGoogle}
            onSwitchGoogleAccount={leaderboard.switchGoogleAccount}
            onSignOut={leaderboard.signOutUser}
            onSyncNow={leaderboard.syncScore}
            onUpdateDisplayName={leaderboard.updateDisplayName}
            onLeaveLeaderboard={leaderboard.leaveLeaderboard}
          />
        )}
      </Suspense>
    </div>
  );
}
