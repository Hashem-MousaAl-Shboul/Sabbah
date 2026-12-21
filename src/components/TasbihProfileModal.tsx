import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Edit3,
  Flame,
  Loader2,
  LogOut,
  RefreshCw,
  Sparkles,
  Target,
  Trophy,
  User as UserIcon,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { GoogleMarkIcon } from '@/components/GoogleMarkIcon';
import { getGoogleAuthErrorMessage } from '@/lib/firebase';
import { useTheme } from '@/theme/useTheme';
import { useDialog } from '@/hooks/useDialog';
import { PROFILE_DAILY_GOAL_PRESETS } from '@/utils/dailyGoal';
import { ensureHttpsUrl } from '@/utils/httpsUtils';
import {
  LEADERBOARD_LIMITS,
  sanitizeDisplayName,
  type LeaderboardEntry,
} from '@/hooks/useTasbihLeaderboard';
import {
  TASBIH_USER_LIMITS,
  sanitizeLocalUserName,
  type TasbihLocalUser,
} from '@/hooks/useTasbihUsers';
import type { User } from 'firebase/auth';

interface TasbihProfileModalProps {
  open: boolean;
  onClose: () => void;
  isArabic: boolean;
  user: User | null;
  authReady: boolean;
  myEntry: LeaderboardEntry | null;
  myRank: number | null;
  isSyncing: boolean;
  isSigningIn: boolean;
  currentLocalDate: string;
  todayCount: number;
  todayCompleted: number;
  totalCount: number;
  streak: number;
  dailyGoal: number;
  localUsers: TasbihLocalUser[];
  activeLocalUser: TasbihLocalUser;
  onUpdateDailyGoal: (nextGoal: number) => void;
  onRenameLocalUser: (userId: string, name: string) => void;
  onAddLocalUser: (name: string) => TasbihLocalUser;
  onSwitchLocalUser: (userId: string) => void;
  onSignIn: () => Promise<unknown>;
  onSwitchGoogleAccount: () => Promise<unknown>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onUpdateDisplayName: (name: string) => Promise<void>;
  onOpenStatistics: () => void;
  onOpenLeaderboard: () => void;
}


function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return 'س';
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

export function TasbihProfileModal({
  open,
  onClose,
  isArabic,
  user,
  authReady,
  myEntry,
  myRank,
  isSyncing,
  isSigningIn,
  currentLocalDate,
  todayCount,
  todayCompleted,
  totalCount,
  streak,
  dailyGoal,
  localUsers,
  activeLocalUser,
  onUpdateDailyGoal,
  onRenameLocalUser,
  onAddLocalUser,
  onSwitchLocalUser,
  onSignIn,
  onSwitchGoogleAccount,
  onSignOut,
  onSyncNow,
  onUpdateDisplayName,
  onOpenStatistics,
  onOpenLeaderboard,
}: TasbihProfileModalProps) {
  const theme = useTheme();
  const { showToast, showConfirm } = useDialog();
  const isGolden = theme.isGolden;
  const isDarkLike = theme.isDarkLike;

  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [customGoalInput, setCustomGoalInput] = useState(String(dailyGoal || 100));
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => {
    setCustomGoalInput(String(dailyGoal || 100));
  }, [dailyGoal]);

  useEffect(() => {
    setPhotoFailed(false);
  }, [user?.photoURL]);

  useEffect(() => {
    if (!open) {
      setIsEditingName(false);
      setShowAddUser(false);
      setNewUserName('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const effectiveTotal = useMemo(() => {
    if (localUsers.length > 1) {
      return activeLocalUser.totalCount;
    }
    return Math.max(totalCount, myEntry?.totalCount ?? 0);
  }, [localUsers.length, activeLocalUser.totalCount, totalCount, myEntry?.totalCount]);

  const effectiveToday = useMemo(() => {
    if (localUsers.length > 1) {
      return activeLocalUser.todayDate === currentLocalDate
        ? activeLocalUser.todayCount
        : 0;
    }
    return todayCount;
  }, [localUsers.length, activeLocalUser, currentLocalDate, todayCount]);

  const displayName = useMemo(() => {
    if (localUsers.length > 1) {
      return activeLocalUser.name;
    }
    return (
      myEntry?.displayName ||
      (activeLocalUser.id === 'primary-user' && user?.displayName
        ? user.displayName
        : activeLocalUser.name)
    );
  }, [localUsers.length, activeLocalUser, myEntry?.displayName, user?.displayName]);

  const safeGoal = Math.max(1, dailyGoal || 100);
  const goalPct = Math.min(100, Math.round((todayCount / safeGoal) * 100));

  const milestones = useMemo(
    () => [
      {
        id: 'daily-goal',
        label: isArabic ? 'هدف اليوم' : 'Daily Goal',
        targetText: `${formatNumber(safeGoal)} ${isArabic ? 'اليوم' : 'today'}`,
        achieved: todayCount >= safeGoal,
      },
      {
        id: 'hundred',
        label: isArabic ? 'البداية المباركة' : 'First Hundred',
        targetText: isArabic ? '100 تسبيحة' : '100 tasbihat',
        achieved: effectiveTotal >= 100,
      },
      {
        id: 'thousand',
        label: isArabic ? 'الذاكر المثابر' : 'Consistent',
        targetText: isArabic ? '1,000 تسبيحة' : '1,000 tasbihat',
        achieved: effectiveTotal >= 1000,
      },
      {
        id: 'streak-7',
        label: isArabic ? 'أسبوع متواصل' : '7-Day Streak',
        targetText: isArabic ? '7 أيام متتالية' : '7 days streak',
        achieved: streak >= 7,
      },
    ],
    [isArabic, safeGoal, todayCount, effectiveTotal, streak]
  );

  if (!open) return null;

  const handleStartEditName = () => {
    setNameInput(displayName);
    setIsEditingName(true);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeLocalUserName(nameInput, '');
    if (!cleaned) {
      showToast(
        isArabic ? 'يرجى إدخال اسم صالح' : 'Please enter a valid name',
        'error'
      );
      return;
    }
    setSavingName(true);
    try {
      onRenameLocalUser(activeLocalUser.id, cleaned);
      if (user && user.emailVerified && localUsers.length === 1) {
        const cloudName = sanitizeDisplayName(cleaned, cleaned);
        await onUpdateDisplayName(cloudName);
      }
      setIsEditingName(false);
      showToast(
        isArabic ? 'تم تحديث اسم الملف الشخصي' : 'Profile name updated',
        'success'
      );
    } catch {
      showToast(
        isArabic ? 'تم تحديث الاسم محلياً وتعذرت المزامنة' : 'Updated locally; sync failed',
        'info'
      );
      setIsEditingName(false);
    } finally {
      setSavingName(false);
    }
  };

  const handleApplyCustomGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customGoalInput, 10);
    if (Number.isNaN(parsed) || parsed < 1) {
      showToast(
        isArabic ? 'أدخل رقماً صحيحاً أكبر من 0' : 'Enter a valid number above 0',
        'error'
      );
      return;
    }
    const clamped = Math.max(1, Math.min(100000, parsed));
    onUpdateDailyGoal(clamped);
    setCustomGoalInput(String(clamped));
    showToast(
      isArabic
        ? `تم تحديث الهدف اليومي إلى ${formatNumber(clamped)}`
        : `Daily goal updated to ${formatNumber(clamped)}`,
      'success'
    );
  };

  const handleAddUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeLocalUserName(newUserName, '');
    if (!cleaned) {
      showToast(
        isArabic ? 'يرجى إدخال اسم المستخدم' : 'Please enter a name',
        'error'
      );
      return;
    }
    try {
      const added = onAddLocalUser(cleaned);
      setNewUserName('');
      setShowAddUser(false);
      showToast(
        isArabic
          ? `تمت إضافة وتفعيل "${added.name}"`
          : `Added and activated "${added.name}"`,
        'success'
      );
    } catch {
      showToast(
        isArabic ? 'تعذر إضافة المستخدم' : 'Could not add user',
        'error'
      );
    }
  };

  const handleSignInClick = async () => {
    try {
      const completed = await onSignIn();
      if (completed) {
        showToast(
          isArabic ? 'تم ربط حساب Google بنجاح' : 'Google account connected',
          'success'
        );
      }
    } catch (err) {
      showToast(getGoogleAuthErrorMessage(err, isArabic), 'error');
    }
  };

  const handleSyncClick = async () => {
    try {
      await onSyncNow();
      showToast(
        isArabic ? 'تمت مزامنة ملفك الشخصي بنجاح' : 'Profile synced successfully',
        'success'
      );
    } catch {
      showToast(
        isArabic ? 'تعذر المزامنة حالياً' : 'Sync failed right now',
        'error'
      );
    }
  };

  const handleSignOutClick = () => {
    showConfirm({
      title: isArabic ? 'تسجيل الخروج' : 'Sign Out',
      message: isArabic
        ? 'هل أنت متأكد من تسجيل الخروج من حساب Google؟ ستبقى بياناتك محفوظة محلياً.'
        : 'Are you sure you want to sign out of Google? Your local progress stays saved.',
      confirmText: isArabic ? 'متأكد' : 'Confirm',
      cancelText: isArabic ? 'إلغاء' : 'Cancel',
      destructive: true,
      icon: 'logout',
      onConfirm: async () => {
        await onSignOut();
      },
    });
  };

  const accentTintBg = isGolden
    ? 'rgba(245, 196, 81, 0.16)'
    : isDarkLike
      ? 'rgba(212, 168, 83, 0.16)'
      : 'rgba(185, 87, 41, 0.12)';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isArabic ? 'الملف الشخصي في التسبيح' : 'Tasbih Profile'}
    >
      <div
        className="w-full sm:max-w-lg max-h-[86vh] rounded-t-3xl sm:rounded-3xl border shadow-2xl flex flex-col overflow-hidden"
        style={{
          backgroundColor: theme.card,
          color: theme.text,
          borderColor: theme.border,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden flex justify-center pt-2 pb-0.5 shrink-0">
          <div
            className="w-9 h-1 rounded-full opacity-35"
            style={{ backgroundColor: theme.textSecondary }}
          />
        </div>

        {/* Header */}
        <div
          className="px-4 py-2.5 border-b flex items-center justify-between gap-2.5 shrink-0"
          style={{ borderColor: theme.border }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: accentTintBg, color: theme.accent }}
            >
              <UserIcon size={17} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold truncate">
                {isArabic ? 'الملف الشخصي' : 'My Profile'}
              </h2>
              <p className="text-[11px] truncate" style={{ color: theme.textSecondary }}>
                {isArabic
                  ? 'بيانات المسبّح والهدف اليومي والإنجازات'
                  : 'Profile summary, daily goal & milestones'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer shrink-0"
            style={{ color: theme.textSecondary }}
            aria-label={isArabic ? 'إغلاق الملف الشخصي' : 'Close profile'}
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          {/* Identity Card */}
          <section
            className="rounded-2xl border p-3 space-y-2.5"
            style={{
              backgroundColor: theme.cardElevated,
              borderColor: theme.border,
            }}
          >
            <div className="flex items-center gap-3">
              {/* Avatar */}
              <div
                className="w-11 h-11 rounded-2xl border flex items-center justify-center overflow-hidden shrink-0 font-black text-base"
                style={{
                  backgroundColor: accentTintBg,
                  borderColor: theme.accent,
                  color: theme.accent,
                }}
              >
                {ensureHttpsUrl(user?.photoURL) && !photoFailed ? (
                  <img
                    src={ensureHttpsUrl(user?.photoURL) || undefined}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setPhotoFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{getInitials(displayName)}</span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                {isEditingName ? (
                  <form
                    onSubmit={(e) => void handleSaveName(e)}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={nameInput}
                      maxLength={Math.min(
                        LEADERBOARD_LIMITS.DISPLAY_NAME_MAX,
                        TASBIH_USER_LIMITS.NAME_MAX
                      )}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder={isArabic ? 'اكتب اسمك...' : 'Your name...'}
                      className="flex-1 min-w-0 min-h-[34px] px-2.5 py-1 rounded-xl border bg-transparent text-xs font-bold focus:outline-none"
                      style={{ borderColor: theme.accent, color: theme.text }}
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={savingName}
                      className="min-h-[34px] min-w-[34px] rounded-xl flex items-center justify-center cursor-pointer shrink-0"
                      style={{
                        backgroundColor: theme.buttonBg,
                        color: theme.buttonText,
                      }}
                      aria-label={isArabic ? 'حفظ الاسم' : 'Save name'}
                    >
                      {savingName ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Check size={14} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingName(false)}
                      className="min-h-[34px] min-w-[34px] rounded-xl border flex items-center justify-center cursor-pointer shrink-0"
                      style={{ borderColor: theme.border, color: theme.textSecondary }}
                      aria-label={isArabic ? 'إلغاء' : 'Cancel'}
                    >
                      <X size={14} />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-extrabold truncate">{displayName}</h3>
                    <button
                      type="button"
                      onClick={handleStartEditName}
                      className="min-h-[30px] min-w-[30px] rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer shrink-0"
                      style={{ color: theme.textSecondary }}
                      aria-label={isArabic ? 'تعديل الاسم' : 'Edit name'}
                      title={isArabic ? 'تعديل الاسم' : 'Edit name'}
                    >
                      <Edit3 size={13} />
                    </button>
                  </div>
                )}

                <div
                  className="mt-0.5 flex items-center gap-1.5 text-[11px] flex-wrap"
                  style={{ color: theme.textSecondary }}
                >
                  <span className="truncate max-w-[200px]">
                    {user?.email
                      ? user.email
                      : isArabic
                        ? 'ملف محلي على الجهاز'
                        : 'Local device profile'}
                  </span>
                  {myRank !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-extrabold tabular-nums" style={{ color: theme.accent }}>
                        {isArabic ? `الترتيب #${myRank}` : `Rank #${myRank}`}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Account Sync Action Row */}
            {authReady && (
              <div
                className="pt-2.5 border-t flex items-center justify-between gap-2 flex-wrap"
                style={{ borderColor: theme.border }}
              >
                {user ? (
                  <>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => void handleSyncClick()}
                        disabled={isSyncing}
                        className="min-h-[34px] px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-85 disabled:opacity-50 whitespace-nowrap"
                        style={{ borderColor: theme.border, color: theme.text }}
                      >
                        <RefreshCw
                          size={13}
                          className={isSyncing ? 'animate-spin' : undefined}
                        />
                        <span>{isArabic ? 'مزامنة السحابة' : 'Sync Cloud'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void onSwitchGoogleAccount()}
                        disabled={isSigningIn}
                        className="min-h-[34px] px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-85 disabled:opacity-50 whitespace-nowrap"
                        style={{ borderColor: theme.border, color: theme.accent }}
                      >
                        <UserPlus size={13} />
                        <span>{isArabic ? 'تبديل الحساب' : 'Switch Account'}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleSignOutClick}
                      className="min-h-[34px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 whitespace-nowrap"
                      style={{ borderColor: theme.border, color: theme.textSecondary }}
                    >
                      <LogOut size={13} />
                      <span>{isArabic ? 'خروج' : 'Sign Out'}</span>
                    </button>
                  </>
                ) : (
                  <div className="w-full flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-[11px] font-semibold" style={{ color: theme.textSecondary }}>
                      {isArabic
                        ? 'سجّل الدخول لحفظ إحصائياتك في السحابة'
                        : 'Sign in with Google to sync stats across devices'}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleSignInClick()}
                      disabled={isSigningIn}
                      className="min-h-[34px] px-3 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
                      style={{
                        backgroundColor: theme.buttonBg,
                        color: theme.buttonText,
                      }}
                    >
                      {isSigningIn ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <GoogleMarkIcon size={14} />
                      )}
                      <span>{isArabic ? 'ربط بحساب Google' : 'Sign in with Google'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 4-Card Metrics Overview */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div
              className="rounded-2xl border p-2.5 text-center"
              style={{
                backgroundColor: theme.cardElevated,
                borderColor: theme.border,
              }}
            >
              <Sparkles size={14} className="mx-auto mb-0.5" style={{ color: theme.accent }} />
              <p className="text-base font-black tabular-nums">
                {formatNumber(effectiveToday)}
              </p>
              <p className="text-[10.5px] font-bold" style={{ color: theme.textSecondary }}>
                {isArabic ? 'اليوم' : 'Today'}
              </p>
            </div>

            <div
              className="rounded-2xl border p-2.5 text-center"
              style={{
                backgroundColor: theme.cardElevated,
                borderColor: theme.border,
              }}
            >
              <Award size={14} className="mx-auto mb-0.5" style={{ color: theme.accent }} />
              <p className="text-base font-black tabular-nums" style={{ color: theme.accent }}>
                {formatNumber(effectiveTotal)}
              </p>
              <p className="text-[10.5px] font-bold" style={{ color: theme.textSecondary }}>
                {isArabic ? 'الإجمالي' : 'Total'}
              </p>
            </div>

            <div
              className="rounded-2xl border p-2.5 text-center"
              style={{
                backgroundColor: theme.cardElevated,
                borderColor: theme.border,
              }}
            >
              <Flame size={14} className="mx-auto mb-0.5 text-amber-500" />
              <p className="text-base font-black tabular-nums">{formatNumber(streak)}</p>
              <p className="text-[10.5px] font-bold" style={{ color: theme.textSecondary }}>
                {isArabic ? 'سلسلة الأيام' : 'Day Streak'}
              </p>
            </div>

            <div
              className="rounded-2xl border p-2.5 text-center"
              style={{
                backgroundColor: theme.cardElevated,
                borderColor: theme.border,
              }}
            >
              <CheckCircle2
                size={14}
                className="mx-auto mb-0.5"
                style={{ color: isGolden ? '#FFD166' : '#2D8B6F' }}
              />
              <p className="text-base font-black tabular-nums">
                {formatNumber(todayCompleted)}
              </p>
              <p className="text-[10.5px] font-bold" style={{ color: theme.textSecondary }}>
                {isArabic ? 'أذكار مكتملة' : 'Completed'}
              </p>
            </div>
          </section>

          {/* Daily Goal Editor */}
          <section
            className="rounded-2xl border p-3 space-y-2.5"
            style={{
              backgroundColor: theme.cardElevated,
              borderColor: theme.border,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Target size={15} style={{ color: theme.accent }} />
                <h3 className="text-xs font-extrabold">
                  {isArabic ? 'الهدف اليومي' : 'Daily Goal'}
                </h3>
              </div>
              <span className="text-[11px] font-extrabold tabular-nums" style={{ color: theme.accent }}>
                {formatNumber(todayCount)} / {formatNumber(safeGoal)} ({goalPct}%)
              </span>
            </div>

            <div
              className="w-full h-2 rounded-full overflow-hidden"
              style={{ backgroundColor: theme.progressTrack }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${goalPct}%`,
                  backgroundColor: isGolden ? '#F5C451' : '#2D8B6F',
                }}
              />
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {PROFILE_DAILY_GOAL_PRESETS.map((preset) => {
                const active = safeGoal === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      onUpdateDailyGoal(preset);
                      setCustomGoalInput(String(preset));
                    }}
                    className="min-h-[32px] rounded-xl border text-[11px] font-extrabold tabular-nums cursor-pointer transition-colors"
                    style={
                      active
                        ? {
                            backgroundColor: theme.buttonBg,
                            borderColor: theme.buttonBg,
                            color: theme.buttonText,
                          }
                        : {
                            borderColor: theme.border,
                            color: theme.text,
                          }
                    }
                  >
                    {formatNumber(preset)}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleApplyCustomGoal} className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={100000}
                value={customGoalInput}
                onChange={(e) => setCustomGoalInput(e.target.value)}
                aria-label={isArabic ? 'هدف يومي مخصص' : 'Custom daily goal'}
                className="flex-1 min-h-[34px] px-2.5 rounded-xl border bg-transparent text-xs font-bold tabular-nums focus:outline-none"
                style={{ borderColor: theme.border, color: theme.text }}
              />
              <button
                type="submit"
                className="min-h-[34px] px-3 rounded-xl border text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
                style={{
                  borderColor: theme.accent,
                  color: theme.accent,
                }}
              >
                {isArabic ? 'تعيين الهدف' : 'Set Goal'}
              </button>
            </form>
          </section>

          {/* Milestones */}
          <section
            className="rounded-2xl border p-3 space-y-2"
            style={{
              backgroundColor: theme.cardElevated,
              borderColor: theme.border,
            }}
          >
            <h3 className="text-xs font-extrabold">
              {isArabic ? 'إنجازات الذكر' : 'Dhikr Milestones'}
            </h3>
            <div className="grid grid-cols-2 gap-1.5">
              {milestones.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border px-2.5 py-2 flex items-center gap-2"
                  style={{
                    borderColor: m.achieved ? theme.accent : theme.border,
                    backgroundColor: m.achieved ? accentTintBg : 'transparent',
                    opacity: m.achieved ? 1 : 0.72,
                  }}
                >
                  <div
                    className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: m.achieved ? theme.buttonBg : theme.progressTrack,
                      color: m.achieved ? theme.buttonText : theme.textSecondary,
                    }}
                  >
                    <Check size={12} strokeWidth={2.8} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold truncate">{m.label}</p>
                    <p className="text-[10px] tabular-nums truncate" style={{ color: theme.textSecondary }}>
                      {m.targetText}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Local Device Profiles Switcher */}
          <section
            className="rounded-2xl border p-3 space-y-2.5"
            style={{
              backgroundColor: theme.cardElevated,
              borderColor: theme.border,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Users size={15} style={{ color: theme.accent }} />
                <h3 className="text-xs font-extrabold truncate">
                  {isArabic
                    ? `ملفات المسبّحين (${localUsers.length})`
                    : `Profiles (${localUsers.length})`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddUser((prev) => !prev)}
                className="min-h-[32px] px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                style={{ borderColor: theme.border, color: theme.accent }}
              >
                <UserPlus size={12} />
                <span>{isArabic ? 'إضافة ملف' : 'New Profile'}</span>
              </button>
            </div>

            {showAddUser && (
              <form onSubmit={handleAddUserSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={newUserName}
                  maxLength={TASBIH_USER_LIMITS.NAME_MAX}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder={isArabic ? 'اسم المسبّح الجديد...' : 'Profile name...'}
                  className="flex-1 min-h-[34px] px-2.5 rounded-xl border bg-transparent text-xs font-bold focus:outline-none"
                  style={{ borderColor: theme.accent, color: theme.text }}
                  autoFocus
                />
                <button
                  type="submit"
                  className="min-h-[34px] px-3 rounded-xl text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
                >
                  {isArabic ? 'حفظ' : 'Save'}
                </button>
              </form>
            )}

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {localUsers.map((localUser) => {
                const isSelected = localUser.id === activeLocalUser.id;
                return (
                  <button
                    key={localUser.id}
                    type="button"
                    onClick={() => {
                      onSwitchLocalUser(localUser.id);
                      showToast(
                        isArabic
                          ? `الملف النشط: ${localUser.name}`
                          : `Active profile: ${localUser.name}`,
                        'info'
                      );
                    }}
                    className="min-h-[34px] px-2.5 py-1 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    style={
                      isSelected
                        ? {
                            backgroundColor: theme.buttonBg,
                            borderColor: theme.buttonBg,
                            color: theme.buttonText,
                          }
                        : {
                            borderColor: theme.border,
                            color: theme.text,
                          }
                    }
                  >
                    {isSelected && <Check size={11} strokeWidth={2.8} />}
                    <span>{localUser.name}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Navigation Shortcuts */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenStatistics();
              }}
              className="min-h-[36px] px-2.5 py-2 rounded-2xl border text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-85 transition-opacity whitespace-nowrap"
              style={{
                backgroundColor: theme.cardElevated,
                borderColor: theme.border,
                color: theme.text,
              }}
            >
              <BarChart3 size={14} style={{ color: theme.accent }} />
              <span>{isArabic ? 'الإحصائيات التفصيلية' : 'Full Statistics'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLeaderboard();
              }}
              className="min-h-[36px] px-2.5 py-2 rounded-2xl border text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-85 transition-opacity whitespace-nowrap"
              style={{
                backgroundColor: theme.cardElevated,
                borderColor: theme.border,
                color: theme.text,
              }}
            >
              <Trophy size={14} style={{ color: theme.accent }} />
              <span>{isArabic ? 'المسبّحون والمتصدرون' : 'Leaderboard'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
