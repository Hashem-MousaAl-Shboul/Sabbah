import { Suspense, useEffect, useState } from 'react';
import {
  AudioLines,
  BarChart3,
  BellOff,
  BellRing,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Flame,
  Globe,
  Loader2,
  LogOut,
  MessageCircle,
  Moon,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldCheck,
  Smartphone,
  Sunrise,
  Trash2,
  Trophy,
  User,
  UserPlus,
  Volume2,
} from 'lucide-react';
import { GoogleMarkIcon } from '@/components/GoogleMarkIcon';
import { UnifiedHeader } from '@/components/UnifiedHeader';
import {
  AppearanceHeaderIcon,
  AppearancePaletteIcon,
  CompassAppearanceIcon,
} from '@/components/AppearanceIcons';
import { ColorThemePicker } from '@/components/ColorThemePicker';
import { TasbihCharacterPreview } from '@/components/TasbihCharacterPreview';
import { LanguagePicker } from '@/components/LanguagePicker';
import { CompassStylePicker } from '@/components/CompassStylePicker';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useTasbihLeaderboard } from '@/hooks/useTasbihLeaderboard';
import { useTasbihUsers } from '@/hooks/useTasbihUsers';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useDialog } from '@/hooks/useDialog';
import { useTheme } from '@/theme/useTheme';
import { useAdhkarCountsStore } from '@/hooks/useAdhkarCountsStore';
import {
  APP_VERSION,
  getWhatsAppUrl,
  shareApp,
} from '@/utils/globalUtils';
import { ensureHttpsUrl } from '@/utils/httpsUtils';
import { getGoogleAuthErrorMessage } from '@/lib/firebase';
import { hapticService, type HapticIntensity } from '@/utils/hapticService';
import {
  clearTodayReminderMarkers,
  getNotificationPermission,
  registerNotificationServiceWorker,
  requestNotificationPermission,
  subscribeNotificationPermissionChange,
  type BrowserNotificationPermission,
} from '@/utils/notificationService';
import { getTasbihCharacter } from '@/constants/tasbihCharacters';
import {
  EXIT_DHIKR_OPTIONS,
  speakExitDhikr,
  unlockExitDhikrSpeech,
  type ExitDhikrPhraseId,
} from '@/utils/exitDhikrService';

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
    activeDhikr,
    settings,
    hasRollbackSnapshot,
    updateSettings,
    resetSettings,
    resetAllData,
    rollbackLastSnapshot,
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

  useEffect(() => {
    return subscribeNotificationPermissionChange(setNotifPermission);
  }, []);

  const profileDisplayName =
    tasbihUsers.users.length > 1
      ? tasbihUsers.activeUser.name
      : leaderboard.myEntry?.displayName ||
        (tasbihUsers.activeUser.id === 'primary-user' && leaderboard.user?.displayName
          ? leaderboard.user.displayName
          : tasbihUsers.activeUser.name);

  const isGolden = theme.isGolden;
  const isDarkLike = theme.isDarkLike;
  const cardBg = theme.card;
  const ChevronIcon = isRTL ? ChevronLeft : ChevronRight;
  const activeLangName =
    availableLanguages.find((l) => l.code === currentLanguage)?.nativeName ?? 'العربية';

  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const dailyGoal = Math.max(1, settings.dailyGoal || 100);
  const goalPct = Math.min(100, Math.round((todayStats.count / dailyGoal) * 100));

  const neutralIconBg = isDarkLike
    ? 'rgba(255, 255, 255, 0.06)'
    : 'rgba(27, 67, 50, 0.055)';
  const neutralIconBorder = isDarkLike
    ? 'rgba(255, 255, 255, 0.1)'
    : 'rgba(27, 67, 50, 0.09)';
  const neutralIconColor = isDarkLike ? '#E2E8F0' : '#1B4332';

  const accentIconBg = isGolden
    ? 'rgba(245, 196, 81, 0.16)'
    : isDarkLike
      ? 'rgba(212, 168, 83, 0.16)'
      : 'rgba(212, 168, 83, 0.15)';
  const accentTextColor = isGolden
    ? '#F5C451'
    : isDarkLike
      ? '#E5B962'
      : '#8C5E0B';

  const segmentedBg = isDarkLike
    ? 'rgba(255, 255, 255, 0.05)'
    : 'rgba(27, 67, 50, 0.05)';
  const activeSegmentBg = isGolden ? '#F5C451' : theme.accent;
  const activeSegmentText = '#12181B';
  const rowHoverClass = isDarkLike ? 'hover:bg-white/[0.04]' : 'hover:bg-black/[0.03]';

  const followSystemTheme = Boolean(settings.followSystemTheme);
  const darkModeLabel = followSystemTheme
    ? isArabic
      ? 'تلقائي'
      : 'Auto'
    : isDarkLike
      ? isArabic
        ? 'داكن'
        : 'Dark'
      : isArabic
        ? 'فاتح'
        : 'Light';

  const handleToggleDarkMode = () => {
    updateSettings({
      followSystemTheme: false,
      theme: isDarkLike ? 'light' : 'dark',
    });
    if (settings.vibration) {
      hapticService.trigger('select');
    }
  };

  const handleToggleFollowSystemTheme = () => {
    const next = !followSystemTheme;
    updateSettings({ followSystemTheme: next });
    if (settings.vibration) {
      hapticService.trigger('select');
    }
  };

  const safeProfilePhotoUrl = ensureHttpsUrl(leaderboard.user?.photoURL);

  const handleGoogleConnect = async () => {
    if (settings.vibration) {
      hapticService.trigger('select');
    }
    try {
      const completed = await leaderboard.signInWithGoogle();
      if (completed) {
        void leaderboard.syncScore().catch(() => {});
        showToast(
          isArabic
            ? 'تم ربط حساب Google ومزامنة بياناتك بنجاح'
            : 'Google account connected and synced',
          'success'
        );
      }
    } catch (err) {
      showToast(getGoogleAuthErrorMessage(err, isArabic), 'error');
    }
  };

  const handleGoogleSyncNow = async () => {
    if (settings.vibration) {
      hapticService.trigger('select');
    }
    try {
      await leaderboard.syncScore();
      showToast(
        isArabic ? 'تمت مزامنة بياناتك مع حساب Google' : 'Synced with your Google account',
        'success'
      );
    } catch {
      showToast(
        isArabic ? 'تعذر المزامنة حالياً، تحقق من اتصال الإنترنت' : 'Unable to sync right now',
        'error'
      );
    }
  };

  const handleGoogleSignOut = () => {
    if (settings.vibration) {
      hapticService.trigger('select');
    }
    showConfirm({
      title: isArabic ? 'تسجيل الخروج' : 'Sign Out',
      message: isArabic
        ? 'هل أنت متأكد من تسجيل الخروج من حساب Google؟ ستبقى بياناتك محفوظة محلياً.'
        : 'Are you sure you want to sign out of Google? Your local data stays saved.',
      confirmText: isArabic ? 'متأكد' : 'Confirm',
      cancelText: isArabic ? 'إلغاء' : 'Cancel',
      destructive: true,
      icon: 'logout',
      onConfirm: async () => {
        try {
          await leaderboard.signOutUser();
          showToast(
            isArabic ? 'تم فصل حساب Google مع بقاء بياناتك محلياً' : 'Signed out of Google',
            'info'
          );
        } catch {
          showToast(
            isArabic ? 'تعذر تسجيل الخروج حالياً' : 'Unable to sign out right now',
            'error'
          );
        }
      },
    });
  };

  const handleShare = async () => {
    const res = await shareApp();
    if (res === 'copied') {
      showToast(t('copiedToClipboard') || 'تم نسخ رابط التطبيق للمشاركة', 'success');
    } else if (res === 'shared') {
      showToast(t('shareSuccess') || 'شكراً لمشاركة التطبيق', 'success');
    }
  };

  const handleToggleNotifications = async () => {
    const next = !settings.notifications;
    updateSettings({ notifications: next });
    if (settings.vibration) {
      hapticService.trigger('select');
    }

    if (next) {
      void registerNotificationServiceWorker();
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

  const handleResetSettings = () => {
    showConfirm({
      title: t('resetSettings') || 'إعادة ضبط الإعدادات',
      message: t('resetSettingsConfirm') || 'هل تريد استعادة الإعدادات الافتراضية؟',
      confirmText: t('resetButton') || 'استعادة',
      cancelText: t('cancel') || 'إلغاء',
      icon: 'reset',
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
      icon: 'reset',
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
      icon: 'delete',
      onConfirm: () => {
        resetAllData();
        resetAllAdhkarCounts();
        showToast(t('dataResetSuccess') || 'تم مسح جميع البيانات', 'success');
      },
    });
  };

  const switchTrackOff = isGolden
    ? '#332B18'
    : isDarkLike
      ? 'rgba(255, 255, 255, 0.16)'
      : 'rgba(27, 67, 50, 0.18)';
  const switchTrackOn = isGolden ? '#F5C451' : theme.accent;

  const perCountSetting = settings.hapticPerCountEnabled ?? true;
  const perCountActive = settings.vibration && perCountSetting;
  const currentInterval = Math.max(
    1,
    Math.min(1000, Math.round(settings.hapticCountInterval || 1))
  );
  const exitDhikrEnabled = settings.exitDhikrEnabled ?? true;
  const exitDhikrPhraseId: ExitDhikrPhraseId = settings.exitDhikrPhraseId ?? 'rotate';

  return (
    <div className="flex-1 flex flex-col pb-20">
      <UnifiedHeader
        title={t('settings') || 'الإعدادات'}
        subtitle={t('customizeApp') || 'تخصيص المظهر والتفاعل والبيانات'}
      />

      <main className="w-full max-w-4xl mx-auto px-3 sm:px-6 pt-1 flex-1 flex flex-col gap-3">
        {/* Dominant Focal Anchor: Account & Daily Progress Hero */}
        <section aria-label={isArabic ? 'الملف الشخصي' : 'Profile'}>
          <div
            className="rounded-2xl border p-3 surface-hero transition-colors relative overflow-hidden"
            style={{
              backgroundColor: cardBg,
              borderColor: theme.border,
              backgroundImage: isGolden
                ? 'radial-gradient(ellipse 85% 60% at 50% 0%, rgba(245, 196, 81, 0.12), transparent 68%)'
                : isDarkLike
                  ? 'radial-gradient(ellipse 85% 60% at 50% 0%, rgba(212, 168, 83, 0.11), transparent 68%)'
                  : 'radial-gradient(ellipse 85% 60% at 50% 0%, rgba(212, 168, 83, 0.13), transparent 70%)',
              boxShadow: isDarkLike
                ? 'inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 10px 28px rgba(0, 0, 0, 0.22)'
                : 'inset 0 1px 0 rgba(255, 255, 255, 0.85), 0 10px 24px rgba(17, 42, 33, 0.06)',
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  if (settings.vibration) {
                    hapticService.trigger('select');
                  }
                  setShowProfileModal(true);
                }}
                className="flex items-center gap-3 min-w-0 text-start cursor-pointer group flex-1 rounded-2xl focus-visible:outline-none"
                aria-label={isArabic ? 'فتح الملف الشخصي' : 'Open profile'}
              >
                <div
                  className="w-11 h-11 rounded-2xl border flex items-center justify-center overflow-hidden shrink-0 transition-transform duration-150 group-hover:scale-[1.03]"
                  style={{
                    backgroundColor: accentIconBg,
                    borderColor: leaderboard.user ? theme.accent : theme.border,
                    color: accentTextColor,
                  }}
                >
                  {safeProfilePhotoUrl && !profilePhotoError ? (
                    <img
                      src={safeProfilePhotoUrl}
                      alt={profileDisplayName}
                      referrerPolicy="no-referrer"
                      onError={() => setProfilePhotoError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={19} strokeWidth={2} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2
                      className="text-base sm:text-lg font-extrabold truncate heading-balance"
                      style={{ color: theme.text }}
                    >
                      {profileDisplayName}
                    </h2>
                    {leaderboard.myRank !== null && (
                      <span
                        className="text-xs font-extrabold tabular-nums"
                        style={{ color: accentTextColor }}
                      >
                        ·{' '}
                        {isArabic
                          ? `المرتبة #${leaderboard.myRank}`
                          : `Rank #${leaderboard.myRank}`}
                      </span>
                    )}
                  </div>

                  <p className="text-xs truncate mt-0.5" style={{ color: theme.textSecondary }}>
                    {leaderboard.user
                      ? isArabic
                        ? 'المزامنة السحابية مفعّلة'
                        : 'Cloud sync active'
                      : isArabic
                        ? 'ملف محلي · اربط حساب Google لحفظ التقدم سحابياً'
                        : 'Local profile · Connect Google for cloud sync'}
                  </p>

                  {/* Clean unboxed stat line with typographic separators */}
                  <div
                    className="flex items-center gap-2.5 flex-wrap mt-2 text-xs font-bold tabular-nums"
                    style={{ color: theme.textSecondary }}
                  >
                    <span>
                      {isArabic ? 'اليوم:' : 'Today:'}{' '}
                      <strong style={{ color: theme.text }}>
                        {todayStats.count} / {dailyGoal}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Flame size={13} style={{ color: accentTextColor }} />
                      <strong style={{ color: theme.text }}>{streak}</strong>{' '}
                      {t('days') || 'يوم'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isArabic ? 'الإجمالي:' : 'Total:'}{' '}
                      <strong style={{ color: theme.text }}>
                        {totalCount.toLocaleString('en-US')}
                      </strong>
                    </span>
                  </div>
                </div>
              </button>

              {/* Quick contextual actions in natural 1-line row */}
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => {
                    if (settings.vibration) {
                      hapticService.trigger('select');
                    }
                    setShowLeaderboardModal(true);
                    if (leaderboard.user) {
                      void leaderboard.syncScore().catch(() => {});
                    }
                  }}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${rowHoverClass} cursor-pointer whitespace-nowrap shrink-0`}
                  style={{
                    borderColor: theme.border,
                    color: theme.text,
                    backgroundColor: neutralIconBg,
                  }}
                >
                  <Trophy size={14} style={{ color: accentTextColor }} />
                  <span>{isArabic ? 'المتصدرون' : 'Leaderboard'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (settings.vibration) {
                      hapticService.trigger('select');
                    }
                    setShowProfileModal(true);
                  }}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: activeSegmentBg,
                    color: activeSegmentText,
                  }}
                >
                  <span>{isArabic ? 'الملف الشخصي' : 'Profile'}</span>
                  <ChevronIcon size={14} />
                </button>
              </div>
            </div>

            {/* Subtle integrated daily goal progress hairline */}
            <div className="mt-3 pt-2.5 border-t flex items-center gap-2.5" style={{ borderColor: theme.border }}>
              <span
                className="text-[10.5px] font-bold shrink-0 whitespace-nowrap"
                style={{ color: theme.textSecondary }}
              >
                {isArabic ? 'الهدف اليومي' : 'Daily Goal'}
              </span>
              <div
                className="flex-1 h-1.5 rounded-full overflow-hidden"
                style={{ backgroundColor: segmentedBg }}
                role="progressbar"
                aria-valuenow={goalPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${goalPct}%`,
                    backgroundColor: theme.accent,
                  }}
                />
              </div>
              <span
                className="text-[10.5px] font-extrabold tabular-nums shrink-0"
                style={{ color: accentTextColor }}
              >
                {goalPct}%
              </span>
            </div>

            {/* Direct Google Account Link & Cloud Sync Bar */}
            {leaderboard.authReady && (
              <div
                className="mt-2.5 pt-2.5 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                style={{ borderColor: theme.border }}
              >
                {leaderboard.user ? (
                  <div className="flex items-center justify-between gap-2 w-full flex-wrap">
                    <div
                      className="w-8 h-8 rounded-xl border inline-flex items-center justify-center shrink-0"
                      style={{
                        borderColor: theme.border,
                        backgroundColor: neutralIconBg,
                      }}
                      aria-label={isArabic ? 'حساب Google' : 'Google Account'}
                      title={isArabic ? 'حساب Google' : 'Google Account'}
                    >
                      <GoogleMarkIcon size={15} />
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleGoogleSyncNow()}
                        disabled={leaderboard.isSyncing}
                        className={`w-8 h-8 rounded-xl border inline-flex items-center justify-center transition-colors ${rowHoverClass} disabled:opacity-50 cursor-pointer shrink-0`}
                        style={{
                          borderColor: theme.border,
                          color: theme.text,
                          backgroundColor: neutralIconBg,
                        }}
                        aria-label={isArabic ? 'مزامنة' : 'Sync'}
                        title={isArabic ? 'مزامنة' : 'Sync'}
                      >
                        <RefreshCw
                          size={14}
                          className={leaderboard.isSyncing ? 'animate-spin' : undefined}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleGoogleConnect()}
                        disabled={leaderboard.isSigningIn}
                        className={`min-h-[32px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors ${rowHoverClass} disabled:opacity-50 cursor-pointer whitespace-nowrap`}
                        style={{
                          borderColor: theme.border,
                          color: accentTextColor,
                          backgroundColor: neutralIconBg,
                        }}
                      >
                        {leaderboard.isSigningIn ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <UserPlus size={12} />
                        )}
                        <span>{isArabic ? 'تبديل الحساب' : 'Switch'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleGoogleSignOut}
                        className={`min-h-[32px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors ${rowHoverClass} cursor-pointer whitespace-nowrap`}
                        style={{
                          borderColor: theme.border,
                          color: theme.textSecondary,
                        }}
                        aria-label={isArabic ? 'تسجيل الخروج' : 'Sign Out'}
                        title={isArabic ? 'تسجيل الخروج' : 'Sign Out'}
                      >
                        <LogOut size={13} />
                        <span>{isArabic ? 'خروج' : 'Sign Out'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 min-w-0">
                      <GoogleMarkIcon size={15} />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold truncate" style={{ color: theme.text }}>
                          {isArabic ? 'ربط بحساب Google' : 'Connect Google Account'}
                        </p>
                        <p className="text-[10.5px] truncate" style={{ color: theme.textSecondary }}>
                          {leaderboard.errorMessage ||
                            (isArabic
                              ? 'لحفظ تسبيحاتك وإحصائياتك في السحابة والمنافسة في المتصدرين'
                              : 'Save your stats across devices & join the leaderboard')}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleGoogleConnect()}
                      disabled={leaderboard.isSigningIn}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-xl border text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98] disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderColor: isDarkLike ? 'rgba(255,255,255,0.22)' : 'rgba(27,67,50,0.16)',
                        color: '#1F2937',
                      }}
                    >
                      {leaderboard.isSigningIn ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <GoogleMarkIcon size={15} />
                      )}
                      <span>
                        {isArabic ? 'ربط بحساب Google' : 'Sign in with Google'}
                      </span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Balanced 2-Column Desktop Grid / Single-Column Mobile Stack */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
          {/* Column 1: Appearance & Tactile Interaction */}
          <div className="flex flex-col gap-3">
            {/* Appearance Section */}
            <section>
              <div className="flex items-baseline justify-between px-1 mb-2.5">
                <h3
                  className="text-xs font-extrabold tracking-wide"
                  style={{ color: theme.textSecondary }}
                >
                  {t('appearance') || 'المظهر واللغة'}
                </h3>
                <span className="text-[11px] font-medium" style={{ color: theme.textSecondary }}>
                  {darkModeLabel} · {activeLangName}
                </span>
              </div>

              <div
                className="rounded-2xl border overflow-hidden divide-y surface-card"
                style={{
                  backgroundColor: cardBg,
                  borderColor: theme.border,
                }}
              >
                {/* Dark Mode Switch + Inset Auto-follow Device Row */}
                <div className="px-3 py-2.5 flex flex-col gap-2.5" style={{ borderColor: theme.border }}>
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AppearanceHeaderIcon
                        mode={theme.mode}
                        accent={theme.accent}
                        isDarkLike={isDarkLike}
                        size={26}
                      />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                          {isArabic ? 'الوضع الداكن' : 'Dark Mode'}
                        </p>
                        <p className="text-[11px] truncate" style={{ color: theme.textSecondary }}>
                          {followSystemTheme
                            ? isArabic
                              ? isDarkLike
                                ? 'تلقائي حسب الجهاز (داكن الآن)'
                                : 'تلقائي حسب الجهاز (فاتح الآن)'
                              : isDarkLike
                                ? 'Auto · Following device (Dark)'
                                : 'Auto · Following device (Light)'
                            : isDarkLike
                              ? isArabic
                                ? 'مفعّل — مظهر ليلي مريح للعين'
                                : 'Enabled — Restful night palette'
                              : isArabic
                                ? 'معطّل — مظهر نهاري دافئ'
                                : 'Off — Warm daylight palette'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isDarkLike}
                      aria-label={isArabic ? 'الوضع الداكن' : 'Dark Mode'}
                      onClick={handleToggleDarkMode}
                      className="min-h-[36px] flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <span
                        className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center ${
                          isDarkLike ? 'justify-end' : 'justify-start'
                        }`}
                        style={{
                          backgroundColor: isDarkLike ? switchTrackOn : switchTrackOff,
                        }}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                      </span>
                    </button>
                  </div>

                  {/* Inset Auto-follow Device Theme Sub-row */}
                  <div
                    className="ps-9 flex items-center justify-between gap-2.5 pt-2.5 border-t"
                    style={{ borderColor: theme.border }}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold" style={{ color: theme.text }}>
                        {isArabic ? 'التبديل التلقائي حسب الجهاز' : 'Auto-follow Device Theme'}
                      </p>
                      <p
                        className="text-[10.5px] leading-snug mt-0.5"
                        style={{ color: theme.textSecondary }}
                      >
                        {isArabic
                          ? 'مطابقة مظهر النظام ليلاً ونهاراً تلقائياً'
                          : 'Sync automatically with system light & dark schedule'}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={followSystemTheme}
                      aria-label={
                        isArabic ? 'التبديل التلقائي حسب الجهاز' : 'Auto-follow Device Theme'
                      }
                      onClick={handleToggleFollowSystemTheme}
                      className="min-h-[36px] flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <span
                        className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center ${
                          followSystemTheme ? 'justify-end' : 'justify-start'
                        }`}
                        style={{
                          backgroundColor: followSystemTheme ? switchTrackOn : switchTrackOff,
                        }}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                      </span>
                    </button>
                  </div>
                </div>

                {/* Color & Background Theme */}
                {(() => {
                  const activeChar = getTasbihCharacter(settings.tasbihCharacterId);
                  return (
                    <button
                      type="button"
                      onClick={() => setShowThemePicker(true)}
                      className={`w-full min-h-[48px] px-3 py-2.5 flex items-center justify-between gap-2.5 ${rowHoverClass} transition-colors cursor-pointer`}
                      style={{ borderColor: theme.border }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AppearancePaletteIcon
                          accent={theme.accent}
                          isDarkLike={isDarkLike}
                          size={30}
                        />
                        <div className="text-start min-w-0">
                          <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                            {t('colorTheme') || 'ألوان وخلفيات التطبيق'}
                          </p>
                          <p className="text-[11px] truncate" style={{ color: theme.textSecondary }}>
                            {isArabic
                              ? `الألوان والخلفية · الشخصية: ${activeChar.nameAr}`
                              : `Colors, background · Character: ${activeChar.nameEn}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <TasbihCharacterPreview
                          characterId={activeChar.id}
                          isDarkLike={isDarkLike}
                          size={30}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-full border"
                          style={{
                            backgroundColor: theme.accent,
                            borderColor: theme.border,
                          }}
                          aria-hidden="true"
                        />
                        <ChevronIcon size={16} color={theme.textSecondary} />
                      </div>
                    </button>
                  );
                })()}

                {/* Compass Style */}
                <button
                  type="button"
                  onClick={() => setShowCompassPicker(true)}
                  className={`w-full min-h-[46px] px-3 py-2.5 flex items-center justify-between gap-2.5 ${rowHoverClass} transition-colors cursor-pointer`}
                  style={{ borderColor: theme.border }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CompassAppearanceIcon isDarkLike={isDarkLike} size={30} />
                    <div className="text-start min-w-0">
                      <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                        {t('compassAppearance') || 'مظهر بوصلة القبلة'}
                      </p>
                      <p className="text-[11px] truncate" style={{ color: theme.textSecondary }}>
                        {isArabic ? 'تخصيص شكل عقرب وإطار القبلة' : 'Customize Qibla compass dial'}
                      </p>
                    </div>
                  </div>
                  <ChevronIcon size={16} color={theme.textSecondary} className="shrink-0" />
                </button>

                {/* Language */}
                <button
                  type="button"
                  onClick={() => setShowLangPicker(true)}
                  className={`w-full min-h-[46px] px-3 py-2.5 flex items-center justify-between gap-2.5 ${rowHoverClass} transition-colors cursor-pointer`}
                  style={{ borderColor: theme.border }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: neutralIconBg,
                        borderColor: neutralIconBorder,
                        color: neutralIconColor,
                      }}
                    >
                      <Globe size={16} />
                    </div>
                    <div className="text-start min-w-0">
                      <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                        {t('language') || 'اللغة'}
                      </p>
                      <p className="text-[11px] truncate" style={{ color: theme.textSecondary }}>
                        {activeLangName}
                      </p>
                    </div>
                  </div>
                  <ChevronIcon size={16} color={theme.textSecondary} className="shrink-0" />
                </button>
              </div>
            </section>

            {/* Interaction, Sound & Haptics */}
            <section>
              <div className="flex items-baseline justify-between px-1 mb-2">
                <h3
                  className="text-xs font-extrabold tracking-wide"
                  style={{ color: theme.textSecondary }}
                >
                  {t('interaction') || 'التفاعل والإحصائيات'}
                </h3>
              </div>

              <div
                className="rounded-2xl border overflow-hidden divide-y surface-card"
                style={{ backgroundColor: cardBg, borderColor: theme.border }}
              >
                {/* Statistics */}
                <button
                  type="button"
                  onClick={onOpenStatistics}
                  className={`w-full min-h-[46px] px-3 py-2.5 flex items-center justify-between gap-2.5 ${rowHoverClass} transition-colors cursor-pointer`}
                  style={{ borderColor: theme.border }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: accentIconBg,
                        borderColor: `${theme.accent}33`,
                        color: accentTextColor,
                      }}
                    >
                      <BarChart3 size={16} />
                    </div>
                    <div className="text-start min-w-0">
                      <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                        {t('statistics') || 'الإحصائيات اليومية'}
                      </p>
                      <p className="text-[11px] truncate" style={{ color: theme.textSecondary }}>
                        {isArabic ? 'سجل الأذكار والتقدم الأسبوعي' : 'Weekly dhikr history & charts'}
                      </p>
                    </div>
                  </div>
                  <ChevronIcon size={16} color={theme.textSecondary} className="shrink-0" />
                </button>

                {/* Sound Toggle */}
                <div
                  className="min-h-[46px] px-3 py-2.5 flex items-center justify-between gap-2.5"
                  style={{ borderColor: theme.border }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: neutralIconBg,
                        borderColor: neutralIconBorder,
                        color: neutralIconColor,
                      }}
                    >
                      <Volume2 size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                        {t('sound') || 'صوت التسبيح'}
                      </p>
                      <p className="text-[11px] truncate" style={{ color: theme.textSecondary }}>
                        {t('soundOnInteraction') || 'تفعيل صوت النقر عند التسبيح'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.sound}
                    aria-label={t('sound') || 'صوت التسبيح'}
                    onClick={() => updateSettings({ sound: !settings.sound })}
                    className="min-h-[36px] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <span
                      className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center ${
                        settings.sound ? 'justify-end' : 'justify-start'
                      }`}
                      style={{
                        backgroundColor: settings.sound ? switchTrackOn : switchTrackOff,
                      }}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                    </span>
                  </button>
                </div>

                {/* Speak Dhikr on App Exit */}
                <div className="px-3 py-2.5 flex flex-col gap-2.5" style={{ borderColor: theme.border }}>
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                        style={
                          exitDhikrEnabled
                            ? {
                                backgroundColor: accentIconBg,
                                borderColor: `${theme.accent}33`,
                                color: accentTextColor,
                              }
                            : {
                                backgroundColor: neutralIconBg,
                                borderColor: neutralIconBorder,
                                color: neutralIconColor,
                              }
                        }
                      >
                        <AudioLines size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                          {isArabic ? 'نطق الذكر عند الخروج من التطبيق' : 'Speak Dhikr on App Exit'}
                        </p>
                        <p className="text-[11px] truncate" style={{ color: theme.textSecondary }}>
                          {isArabic
                            ? 'ينطق الهاتف «سبحان الله» وغيرها عند مغادرة التطبيق'
                            : 'Phone speaks SubhanAllah & adhkar when leaving the app'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={exitDhikrEnabled}
                      aria-label={
                        isArabic ? 'نطق الذكر عند الخروج من التطبيق' : 'Speak Dhikr on App Exit'
                      }
                      onClick={() => {
                        const next = !exitDhikrEnabled;
                        updateSettings({ exitDhikrEnabled: next });
                        unlockExitDhikrSpeech();
                        if (settings.vibration) {
                          hapticService.trigger('select');
                        }
                        if (next) {
                          const res = speakExitDhikr({
                            enabled: true,
                            phraseId: exitDhikrPhraseId,
                            activeDhikrArabic: activeDhikr?.arabicText,
                            bypassCooldown: true,
                          });
                          if (res.text) {
                            showToast(
                              isArabic ? `سيتم النطق بـ: ${res.text}` : `Exit speech active: ${res.text}`,
                              'success'
                            );
                          }
                        }
                      }}
                      className="min-h-[36px] flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <span
                        className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center ${
                          exitDhikrEnabled ? 'justify-end' : 'justify-start'
                        }`}
                        style={{
                          backgroundColor: exitDhikrEnabled ? switchTrackOn : switchTrackOff,
                        }}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                      </span>
                    </button>
                  </div>

                  {exitDhikrEnabled && (
                    <div
                      className="ps-12 flex flex-col gap-2.5 pt-3 border-t"
                      style={{ borderColor: theme.border }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-[11px] font-bold"
                          style={{ color: theme.textSecondary }}
                        >
                          {isArabic ? 'الذكر المنطوق عند المغادرة' : 'Spoken Phrase on Exit'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            unlockExitDhikrSpeech();
                            const result = speakExitDhikr({
                              enabled: true,
                              phraseId: exitDhikrPhraseId,
                              activeDhikrArabic: activeDhikr?.arabicText,
                              bypassCooldown: true,
                            });
                            if (result.spoken && result.text) {
                              showToast(
                                isArabic ? `جاري النطق: ${result.text}` : `Speaking: ${result.text}`,
                                'info'
                              );
                            } else {
                              showToast(
                                isArabic
                                  ? 'ميزة النطق الصوتي غير مدعومة في هذا المتصفح'
                                  : 'Speech synthesis is not supported on this browser',
                                'info'
                              );
                            }
                          }}
                          className="text-[11px] font-extrabold hover:underline cursor-pointer"
                          style={{ color: accentTextColor }}
                        >
                          {isArabic ? 'تجربة النطق الآن' : 'Test Exit Speech'}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        {EXIT_DHIKR_OPTIONS.map((option) => {
                          const active = exitDhikrPhraseId === option.id;
                          const isFullRow = option.id === 'rotate' || option.id === 'subhanallah_wabihamdihi';
                          return (
                            <button
                              key={option.id}
                              type="button"
                              onClick={() => {
                                updateSettings({ exitDhikrPhraseId: option.id });
                                unlockExitDhikrSpeech();
                                if (settings.vibration) {
                                  hapticService.trigger('select');
                                }
                                speakExitDhikr({
                                  enabled: true,
                                  phraseId: option.id,
                                  activeDhikrArabic: activeDhikr?.arabicText,
                                  bypassCooldown: true,
                                });
                              }}
                              className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer truncate ${
                                isFullRow ? 'col-span-2' : ''
                              }`}
                              style={
                                active
                                  ? {
                                      backgroundColor: activeSegmentBg,
                                      borderColor: activeSegmentBg,
                                      color: activeSegmentText,
                                    }
                                  : {
                                      backgroundColor: segmentedBg,
                                      borderColor: theme.border,
                                      color: theme.textSecondary,
                                    }
                              }
                            >
                              {isArabic ? option.labelAr : option.labelEn}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Vibration & Haptic Controls (flattened with clean inset hairlines) */}
                <div className="px-3 py-2.5 flex flex-col gap-2.5" style={{ borderColor: theme.border }}>
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: neutralIconBg,
                          borderColor: neutralIconBorder,
                          color: neutralIconColor,
                        }}
                      >
                        <Smartphone size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                          {t('vibration') || 'الاهتزاز'}
                        </p>
                        <p className="text-[11px] truncate" style={{ color: theme.textSecondary }}>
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
                      className="min-h-[36px] flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <span
                        className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center ${
                          settings.vibration ? 'justify-end' : 'justify-start'
                        }`}
                        style={{
                          backgroundColor: settings.vibration ? switchTrackOn : switchTrackOff,
                        }}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                      </span>
                    </button>
                  </div>

                  {/* Inset Sub-controls (no nested card box) */}
                  <div
                    className="ps-10 flex flex-col gap-2.5 pt-2.5 border-t"
                    style={{ borderColor: theme.border }}
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="min-w-0">
                        <p className="text-xs font-bold" style={{ color: theme.text }}>
                          {isArabic
                            ? 'الاهتزاز لكل عدد من التسبيحات'
                            : 'Haptic Feedback per Tasbih Count'}
                        </p>
                        <p
                          className="text-[10.5px] leading-snug mt-0.5"
                          style={{ color: theme.textSecondary }}
                        >
                          {!perCountActive
                            ? isArabic
                              ? 'معطّل أثناء العد (يهتز عند إتمام الهدف فقط)'
                              : 'Off while counting (goal completion only)'
                            : currentInterval === 1
                              ? isArabic
                                ? 'اهتزاز لمسي لطيف مع كل تسبيحة واحدة'
                                : 'Tactile feedback on every single tasbih'
                              : isArabic
                                ? `اهتزاز لمسي كل ${currentInterval} تسبيحة وعند إتمام الهدف`
                                : `Every ${currentInterval} counts and on completion`}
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
                        className="min-h-[36px] flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <span
                          className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center ${
                            perCountActive ? 'justify-end' : 'justify-start'
                          }`}
                          style={{
                            backgroundColor: perCountActive ? switchTrackOn : switchTrackOff,
                          }}
                        >
                          <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                        </span>
                      </button>
                    </div>

                    {perCountActive && (
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="text-[10.5px] font-bold"
                            style={{ color: theme.textSecondary }}
                          >
                            {isArabic ? 'التكرار كل' : 'Frequency every'}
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
                              className="w-14 h-7 px-2 rounded-lg border text-xs font-extrabold text-center tabular-nums focus:outline-none"
                              style={{
                                backgroundColor: segmentedBg,
                                borderColor: theme.border,
                                color: theme.text,
                              }}
                            />
                            <span
                              className="text-[10.5px] font-bold"
                              style={{ color: theme.textSecondary }}
                            >
                              {isArabic ? 'تسبيحة' : 'counts'}
                            </span>
                          </div>
                        </div>

                        <div
                          className="grid grid-cols-5 gap-1 p-1 rounded-xl"
                          style={{ backgroundColor: segmentedBg }}
                        >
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
                                className="min-h-[30px] rounded-lg text-[11px] font-extrabold tabular-nums transition-colors cursor-pointer whitespace-nowrap"
                                style={
                                  active
                                    ? {
                                        backgroundColor: activeSegmentBg,
                                        color: activeSegmentText,
                                      }
                                    : {
                                        color: theme.textSecondary,
                                      }
                                }
                              >
                                {preset === 1 ? (isArabic ? 'كل ١' : '1') : preset}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {settings.vibration && (
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="text-[10.5px] font-bold"
                            style={{ color: theme.textSecondary }}
                          >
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
                            className="text-[10.5px] font-extrabold hover:underline cursor-pointer"
                            style={{ color: accentTextColor }}
                          >
                            {isArabic ? 'تجربة الاهتزاز' : 'Test Haptic'}
                          </button>
                        </div>

                        <div
                          className="grid grid-cols-3 gap-1 p-1 rounded-xl"
                          style={{ backgroundColor: segmentedBg }}
                        >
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
                                className="min-h-[30px] rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap"
                                style={
                                  active
                                    ? {
                                        backgroundColor: activeSegmentBg,
                                        color: activeSegmentText,
                                      }
                                    : {
                                        color: theme.textSecondary,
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
                </div>
              </div>
            </section>
          </div>

          {/* Column 2: Reminders, Data Management & Support */}
          <div className="flex flex-col gap-3">
            {/* Dedicated Reminders & Notifications Section */}
            <section>
              <div className="flex items-baseline justify-between px-1 mb-2">
                <h3
                  className="text-xs font-extrabold tracking-wide"
                  style={{ color: theme.textSecondary }}
                >
                  {t('notifications') || 'التذكيرات والمواعيد'}
                </h3>
                <span className="text-[10.5px] font-medium" style={{ color: theme.textSecondary }}>
                  {settings.notifications
                    ? isArabic
                      ? 'مفعّلة'
                      : 'Active'
                    : isArabic
                      ? 'متوقفة'
                      : 'Paused'}
                </span>
              </div>

              <div
                className="rounded-2xl border overflow-hidden divide-y surface-card"
                style={{ backgroundColor: cardBg, borderColor: theme.border }}
              >
                {/* Adhkar Morning & Evening Notifications */}
                <div className="px-3 py-2.5 flex flex-col gap-2.5" style={{ borderColor: theme.border }}>
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                        style={
                          settings.notifications
                            ? {
                                backgroundColor: accentIconBg,
                                borderColor: `${theme.accent}33`,
                                color: accentTextColor,
                              }
                            : {
                                backgroundColor: neutralIconBg,
                                borderColor: neutralIconBorder,
                                color: theme.textSecondary,
                              }
                        }
                      >
                        {settings.notifications ? (
                          <BellRing size={15} strokeWidth={2.2} />
                        ) : (
                          <BellOff size={15} strokeWidth={2} />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                          {t('notifications') || 'تذكيرات الأذكار'}
                        </p>
                        <p className="text-[11px] truncate" style={{ color: theme.textSecondary }}>
                          {isArabic
                            ? 'تذكير يومي لأذكار الصباح والمساء'
                            : 'Daily morning & evening adhkar reminders'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.notifications}
                      aria-label={t('notifications') || 'التذكيرات'}
                      onClick={() => void handleToggleNotifications()}
                      className="min-h-[36px] flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <span
                        className={`w-10 h-6 rounded-full p-1 transition-colors flex items-center ${
                          settings.notifications ? 'justify-end' : 'justify-start'
                        }`}
                        style={{
                          backgroundColor: settings.notifications ? switchTrackOn : switchTrackOff,
                        }}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                      </span>
                    </button>
                  </div>

                  {settings.notifications && (
                    <div
                      className="ps-10 pt-2.5 border-t flex flex-col gap-2.5"
                      style={{ borderColor: theme.border }}
                    >
                      <div className="grid grid-cols-2 gap-2">
                        <label className="flex flex-col gap-1">
                          <span
                            className="text-[10.5px] font-bold flex items-center gap-1"
                            style={{ color: theme.textSecondary }}
                          >
                            <Sunrise size={12} style={{ color: accentTextColor }} />
                            <span>أذكار الصباح</span>
                          </span>
                          <input
                            type="time"
                            value={settings.morningReminderTime || '06:00'}
                            onChange={(e) => {
                              clearTodayReminderMarkers('morning');
                              updateSettings({ morningReminderTime: e.target.value || '06:00' });
                            }}
                            className="w-full min-h-[34px] px-2 py-1 rounded-xl border text-xs font-bold tabular-nums focus:outline-none"
                            style={{
                              backgroundColor: segmentedBg,
                              borderColor: theme.border,
                              color: theme.text,
                            }}
                          />
                        </label>

                        <label className="flex flex-col gap-1">
                          <span
                            className="text-[10.5px] font-bold flex items-center gap-1"
                            style={{ color: theme.textSecondary }}
                          >
                            <Moon size={12} style={{ color: accentTextColor }} />
                            <span>أذكار المساء</span>
                          </span>
                          <input
                            type="time"
                            value={settings.eveningReminderTime || '18:00'}
                            onChange={(e) => {
                              clearTodayReminderMarkers('evening');
                              updateSettings({ eveningReminderTime: e.target.value || '18:00' });
                            }}
                            className="w-full min-h-[34px] px-2 py-1 rounded-xl border text-xs font-bold tabular-nums focus:outline-none"
                            style={{
                              backgroundColor: segmentedBg,
                              borderColor: theme.border,
                              color: theme.text,
                            }}
                          />
                        </label>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[10.5px]">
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
                          <Clock size={11} />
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
                            className="px-2.5 py-1 rounded-lg font-extrabold shrink-0 cursor-pointer whitespace-nowrap"
                            style={{
                              backgroundColor: activeSegmentBg,
                              color: activeSegmentText,
                            }}
                          >
                            تفعيل الإذن
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Data Management */}
            <section>
              <div className="flex items-baseline justify-between px-1 mb-2">
                <h3
                  className="text-xs font-extrabold tracking-wide"
                  style={{ color: theme.textSecondary }}
                >
                  {t('dataManagement') || 'إدارة البيانات'}
                </h3>
              </div>

              <div
                className="rounded-2xl border overflow-hidden divide-y surface-card"
                style={{ backgroundColor: cardBg, borderColor: theme.border }}
              >
                {hasRollbackSnapshot && (
                  <button
                    type="button"
                    onClick={handleRollback}
                    className={`w-full min-h-[46px] px-3 py-2.5 flex items-center justify-between gap-2.5 ${rowHoverClass} transition-colors cursor-pointer`}
                    style={{ borderColor: theme.border }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/12 border border-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0">
                        <RotateCcw size={15} />
                      </div>
                      <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                        {isArabic ? 'التراجع عن آخر تعديل' : 'Undo Last Change (Rollback)'}
                      </p>
                    </div>
                    <ChevronIcon size={16} color={theme.textSecondary} className="shrink-0" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleResetSettings}
                  className={`w-full min-h-[46px] px-3 py-2.5 flex items-center justify-between gap-2.5 ${rowHoverClass} transition-colors cursor-pointer`}
                  style={{ borderColor: theme.border }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: neutralIconBg,
                        borderColor: neutralIconBorder,
                        color: neutralIconColor,
                      }}
                    >
                      <RotateCcw size={15} />
                    </div>
                    <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                      {t('resetSettings') || 'إعادة ضبط الإعدادات'}
                    </p>
                  </div>
                  <ChevronIcon size={16} color={theme.textSecondary} className="shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={handleDeleteAll}
                  className="w-full min-h-[46px] px-3 py-2.5 flex items-center justify-between gap-2.5 hover:bg-red-500/5 transition-colors cursor-pointer"
                  style={{ borderColor: theme.border }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-red-500/12 border border-red-500/20 text-red-500 flex items-center justify-center shrink-0">
                      <Trash2 size={15} />
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-red-500 truncate">
                      {t('deleteAllData') || 'حذف جميع البيانات'}
                    </p>
                  </div>
                  <ChevronIcon size={16} color="#C84F4F" className="shrink-0" />
                </button>
              </div>
            </section>

            {/* Support & Legal */}
            <section>
              <div className="flex items-baseline justify-between px-1 mb-2">
                <h3
                  className="text-xs font-extrabold tracking-wide"
                  style={{ color: theme.textSecondary }}
                >
                  {t('aboutSupport') || 'الدعم والمعلومات'}
                </h3>
              </div>

              <div
                className="rounded-2xl border overflow-hidden divide-y surface-card"
                style={{ backgroundColor: cardBg, borderColor: theme.border }}
              >
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className={`w-full min-h-[46px] px-3 py-2.5 flex items-center justify-between gap-2.5 ${rowHoverClass} transition-colors cursor-pointer`}
                  style={{ borderColor: theme.border }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: neutralIconBg,
                        borderColor: neutralIconBorder,
                        color: neutralIconColor,
                      }}
                    >
                      <Share2 size={15} />
                    </div>
                    <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                      {t('shareApp') || 'مشاركة التطبيق'}
                    </p>
                  </div>
                  <ChevronIcon size={16} color={theme.textSecondary} className="shrink-0" />
                </button>

                <a
                  href={getWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full min-h-[46px] px-3 py-2.5 flex items-center justify-between gap-2.5 ${rowHoverClass} transition-colors`}
                  style={{ borderColor: theme.border }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-xl bg-emerald-500/12 border border-emerald-500/20 flex items-center justify-center shrink-0"
                      style={{ color: isDarkLike ? '#34D399' : '#059669' }}
                    >
                      <MessageCircle size={15} />
                    </div>
                    <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                      {t('contactUsWhatsApp') || 'تواصل معنا عبر واتساب'}
                    </p>
                  </div>
                  <ChevronIcon size={16} color={theme.textSecondary} className="shrink-0" />
                </a>

                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className={`w-full min-h-[46px] px-3 py-2.5 flex items-center justify-between gap-2.5 ${rowHoverClass} transition-colors cursor-pointer`}
                  style={{ borderColor: theme.border }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: neutralIconBg,
                        borderColor: neutralIconBorder,
                        color: neutralIconColor,
                      }}
                    >
                      <ShieldCheck size={15} />
                    </div>
                    <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                      {t('privacy') || 'سياسة الخصوصية'}
                    </p>
                  </div>
                  <ChevronIcon size={16} color={theme.textSecondary} className="shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={onOpenTerms}
                  className={`w-full min-h-[46px] px-3 py-2.5 flex items-center justify-between gap-2.5 ${rowHoverClass} transition-colors cursor-pointer`}
                  style={{ borderColor: theme.border }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: neutralIconBg,
                        borderColor: neutralIconBorder,
                        color: neutralIconColor,
                      }}
                    >
                      <FileText size={15} />
                    </div>
                    <p className="text-xs sm:text-sm font-bold truncate" style={{ color: theme.text }}>
                      {t('terms') || 'شروط الاستخدام'}
                    </p>
                  </div>
                  <ChevronIcon size={16} color={theme.textSecondary} className="shrink-0" />
                </button>
              </div>
            </section>
          </div>
        </div>

        <p
          className="text-center text-xs font-semibold opacity-75 pb-2 tabular-nums"
          style={{ color: theme.textSecondary }}
        >
          {t('appName') || 'سبّح'} · {t('version') || 'الإصدار'} {APP_VERSION}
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
