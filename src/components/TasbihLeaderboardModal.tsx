import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Crown,
  Edit3,
  Flame,
  Loader2,
  LogOut,
  Medal,
  RefreshCw,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { GoogleMarkIcon } from '@/components/GoogleMarkIcon';
import { getGoogleAuthErrorMessage } from '@/lib/firebase';
import { useTheme } from '@/theme/useTheme';
import { useDialog } from '@/hooks/useDialog';
import {
  LEADERBOARD_LIMITS,
  sanitizeDisplayName,
  type LeaderboardEntry,
  type LeaderboardSortMode,
} from '@/hooks/useTasbihLeaderboard';
import {
  computeTotalTasbihParticipants,
  sanitizeLocalUserName,
  type TasbihLocalUser,
} from '@/hooks/useTasbihUsers';
import type { User } from 'firebase/auth';

interface TasbihLeaderboardModalProps {
  open: boolean;
  initialShowAddUser?: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  entries: LeaderboardEntry[];
  myEntry: LeaderboardEntry | null;
  myRank: number | null;
  cloudActiveTodayCount: number;
  cloudTotalTasbih: number;
  isLoading: boolean;
  isSyncing: boolean;
  isSigningIn: boolean;
  errorMessage: string | null;
  currentLocalDate: string;
  localTotalCount: number;
  localTodayCount: number;
  localStreak: number;
  localUsers: TasbihLocalUser[];
  activeLocalUserId: string;
  onAddLocalUser: (name: string) => TasbihLocalUser;
  onSwitchLocalUser: (id: string) => void;
  onRemoveLocalUser: (id: string) => void;
  getSortedEntries: (mode: LeaderboardSortMode) => LeaderboardEntry[];
  onSignIn: () => Promise<unknown>;
  onSwitchGoogleAccount: () => Promise<unknown>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onUpdateDisplayName: (name: string) => Promise<void>;
  onLeaveLeaderboard: () => Promise<void>;
}

const SORT_TABS: { id: LeaderboardSortMode; labelAr: string }[] = [
  { id: 'total', labelAr: 'الإجمالي' },
  { id: 'today', labelAr: 'اليوم' },
  { id: 'streak', labelAr: 'السلسلة' },
];

function getMetricValue(
  entry: LeaderboardEntry,
  mode: LeaderboardSortMode,
  todayDate: string
): number {
  if (mode === 'today') {
    return entry.todayDate === todayDate ? entry.todayCount : 0;
  }
  if (mode === 'streak') {
    return entry.streak;
  }
  return entry.totalCount;
}

function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}

export function TasbihLeaderboardModal({
  open,
  initialShowAddUser = false,
  onClose,
  user,
  authReady,
  entries,
  myEntry,
  myRank,
  cloudActiveTodayCount,
  cloudTotalTasbih,
  isLoading,
  isSyncing,
  isSigningIn,
  errorMessage,
  currentLocalDate,
  localTotalCount,
  localTodayCount,
  localStreak,
  localUsers,
  activeLocalUserId,
  onAddLocalUser,
  onSwitchLocalUser,
  onRemoveLocalUser,
  getSortedEntries,
  onSignIn,
  onSwitchGoogleAccount,
  onSignOut,
  onSyncNow,
  onUpdateDisplayName,
  onLeaveLeaderboard,
}: TasbihLeaderboardModalProps) {
  const theme = useTheme();
  const { showToast, showConfirm } = useDialog();
  const isGolden = theme.isGolden;
  const isDarkLike = theme.isDarkLike;

  const [sortMode, setSortMode] = useState<LeaderboardSortMode>('total');
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [showAddUserForm, setShowAddUserForm] = useState(false);
  const [newUserName, setNewUserName] = useState('');

  useEffect(() => {
    if (!open) {
      setIsEditingName(false);
      setShowAddUserForm(false);
      setNewUserName('');
    } else if (initialShowAddUser) {
      setShowAddUserForm(true);
    }
  }, [open, initialShowAddUser]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const sortedEntries = useMemo(
    () => getSortedEntries(sortMode),
    [getSortedEntries, sortMode]
  );

  const activeRankForSort = useMemo(() => {
    if (!user) return null;
    const idx = sortedEntries.findIndex((e) => e.uid === user.uid);
    return idx >= 0 ? idx + 1 : null;
  }, [sortedEntries, user]);

  const topThree = useMemo(() => sortedEntries.slice(0, 3), [sortedEntries]);

  const totalTasbihParticipants = useMemo(
    () =>
      computeTotalTasbihParticipants({
        deviceUsersCount: localUsers.length,
        cloudParticipantsCount: entries.length,
        isSignedIn: Boolean(user),
      }),
    [localUsers.length, entries.length, user]
  );

  const localActiveToday = useMemo(
    () =>
      localUsers.filter(
        (u) => u.todayDate === currentLocalDate && u.todayCount > 0
      ).length,
    [localUsers, currentLocalDate]
  );

  const combinedActiveToday = useMemo(() => {
    if (user && entries.length > 0) {
      return Math.max(cloudActiveTodayCount, localActiveToday);
    }
    return localActiveToday;
  }, [user, entries.length, cloudActiveTodayCount, localActiveToday]);

  const combinedTotalCounts = useMemo(() => {
    const localSum = localUsers.reduce((sum, u) => sum + u.totalCount, 0);
    if (user && entries.length > 0) {
      return Math.max(cloudTotalTasbih, localSum);
    }
    return Math.max(localTotalCount, localSum);
  }, [user, entries.length, cloudTotalTasbih, localUsers, localTotalCount]);

  if (!open) return null;

  const handleAddLocalUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeLocalUserName(newUserName, '');
    if (!cleaned) {
      showToast('يرجى إدخال اسم المستخدم أولاً', 'error');
      return;
    }
    try {
      const added = onAddLocalUser(cleaned);
      setNewUserName('');
      setShowAddUserForm(false);
      showToast(`تمت إضافة "${added.name}" وتفعيله الآن`, 'success');
    } catch {
      showToast('تعذر إضافة المستخدم، يرجى إدخال اسم صالح', 'error');
    }
  };

  const handleStartEditName = () => {
    const fallback = myEntry?.displayName || user?.displayName || 'مسبّح';
    setNameInput(fallback);
    setIsEditingName(true);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeDisplayName(nameInput, '');
    if (!cleaned) {
      showToast('يرجى إدخال اسم لا يقل عن حرف واحد', 'error');
      return;
    }
    setSavingName(true);
    try {
      await onUpdateDisplayName(cleaned);
      setIsEditingName(false);
      showToast('تم تحديث اسمك في لوحة المتصدرين', 'success');
    } catch {
      showToast('تعذر حفظ الاسم، يرجى المحاولة مجدداً', 'error');
    } finally {
      setSavingName(false);
    }
  };

  const handleSyncClick = async () => {
    try {
      await onSyncNow();
      showToast('تمت مزامنة تسبيحاتك في لوحة المتصدرين', 'success');
    } catch {
      showToast('تعذر المزامنة حالياً، يرجى التحقق من الاتصال', 'error');
    }
  };

  const handleSignInClick = async () => {
    try {
      const completed = await onSignIn();
      if (completed) {
        showToast('تم ربط حساب Google ومزامنة تسبيحاتك بنجاح', 'success');
      }
    } catch (err) {
      showToast(getGoogleAuthErrorMessage(err, true), 'error');
    }
  };

  const handleSignOutClick = () => {
    showConfirm({
      title: 'تسجيل الخروج',
      message: 'هل أنت متأكد من تسجيل الخروج من حساب Google؟ ستبقى تسبيحاتك محفوظة محلياً.',
      confirmText: 'متأكد',
      cancelText: 'إلغاء',
      destructive: true,
      icon: 'logout',
      onConfirm: async () => {
        await onSignOut();
      },
    });
  };

  const handleLeaveClick = () => {
    showConfirm({
      title: 'مغادرة لوحة المتصدرين',
      message: 'سيتم حذف ظهورك من لوحة المتصدرين مع بقاء تسبيحاتك محفوظة محلياً على جهازك.',
      confirmText: 'مغادرة',
      cancelText: 'إلغاء',
      destructive: true,
      icon: 'delete',
      onConfirm: () => {
        void onLeaveLeaderboard()
          .then(() => {
            showToast('تمت إزالة مشاركتك من لوحة المتصدرين', 'info');
          })
          .catch(() => {
            showToast('تعذر إزالة المشاركة حالياً', 'error');
          });
      },
    });
  };

  const podiumColors = [
    {
      ring: isGolden ? '#F5C451' : '#D4A853',
      bg: isGolden
        ? 'rgba(245, 196, 81, 0.14)'
        : isDarkLike
          ? 'rgba(212, 168, 83, 0.14)'
          : 'rgba(212, 168, 83, 0.12)',
      text: isGolden ? '#FFD166' : '#B7882B',
      label: 'الأول',
    },
    {
      ring: '#94A3B8',
      bg: isDarkLike ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.14)',
      text: isDarkLike ? '#CBD5E1' : '#475569',
      label: 'الثاني',
    },
    {
      ring: '#C27C54',
      bg: isDarkLike ? 'rgba(194, 124, 84, 0.14)' : 'rgba(194, 124, 84, 0.12)',
      text: isDarkLike ? '#E3A47E' : '#9A5B37',
      label: 'الثالث',
    },
  ];

  const metricSuffix = (mode: LeaderboardSortMode) =>
    mode === 'streak' ? 'يوم' : 'تسبيحة';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="لوحة المتصدرين للتسبيح"
    >
      <div
        className="w-full sm:max-w-xl max-h-[86vh] rounded-t-3xl sm:rounded-3xl border shadow-2xl flex flex-col overflow-hidden"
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
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: isGolden
                  ? 'rgba(245, 196, 81, 0.16)'
                  : isDarkLike
                    ? 'rgba(212, 168, 83, 0.16)'
                    : 'rgba(185, 87, 41, 0.12)',
                color: theme.accent,
              }}
            >
              <Trophy size={18} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold truncate">
                المسبّحون ولوحة المتصدرين
              </h2>
              <p className="text-[11px] truncate" style={{ color: theme.textSecondary }}>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <span>عدد المسبّحين: {formatNumber(totalTasbihParticipants)}</span>
                  {activeRankForSort !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span style={{ color: theme.accent }}>
                        ترتيبك #{activeRankForSort}
                      </span>
                    </>
                  )}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer shrink-0"
            style={{ color: theme.textSecondary }}
            aria-label="إغلاق نافذة المسبّحين"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          {/* Live Tasbih Users Summary Strip */}
          <div
            className="rounded-2xl border p-2.5 grid grid-cols-3 gap-2 text-center"
            style={{
              backgroundColor: theme.cardElevated,
              borderColor: theme.border,
            }}
          >
            <div>
              <p className="text-base sm:text-lg font-black tabular-nums" style={{ color: theme.accent }}>
                {formatNumber(totalTasbihParticipants)}
              </p>
              <p className="text-[10.5px] font-bold" style={{ color: theme.textSecondary }}>
                عدد المسبّحين
              </p>
            </div>
            <div>
              <p className="text-base sm:text-lg font-black tabular-nums">
                {formatNumber(combinedActiveToday)}
              </p>
              <p className="text-[10.5px] font-bold" style={{ color: theme.textSecondary }}>
                النشطون اليوم
              </p>
            </div>
            <div>
              <p className="text-base sm:text-lg font-black tabular-nums">
                {formatNumber(combinedTotalCounts)}
              </p>
              <p className="text-[10.5px] font-bold" style={{ color: theme.textSecondary }}>
                إجمالي التسبيح
              </p>
            </div>
          </div>

          {/* On-Device Users Management (Add / Switch Users) */}
          <div
            className="rounded-2xl border p-3 space-y-2.5"
            style={{
              backgroundColor: theme.cardElevated,
              borderColor: theme.border,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-xs font-extrabold">
                  المسبّحون على هذا الجهاز ({localUsers.length})
                </h3>
                <p className="text-[10.5px]" style={{ color: theme.textSecondary }}>
                  أضف مستخدماً جديداً أو بدّل بين المستخدمين لحساب تسبيح كل شخص
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddUserForm((prev) => !prev)}
                className="min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: theme.buttonBg,
                  color: theme.buttonText,
                }}
              >
                <UserPlus size={13} />
                <span>إضافة مستخدم</span>
              </button>
            </div>

            {showAddUserForm && (
              <form
                onSubmit={handleAddLocalUserSubmit}
                className="flex items-center gap-2 pt-0.5"
              >
                <input
                  type="text"
                  value={newUserName}
                  maxLength={40}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="اكتب اسم المسبّح الجديد..."
                  className="flex-1 min-h-[36px] px-2.5 py-1.5 rounded-xl border bg-transparent text-xs font-bold focus:outline-none"
                  style={{ borderColor: theme.accent, color: theme.text }}
                  autoFocus
                />
                <button
                  type="submit"
                  className="min-h-[36px] px-3 rounded-xl text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: theme.buttonBg,
                    color: theme.buttonText,
                  }}
                >
                  حفظ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddUserForm(false);
                    setNewUserName('');
                  }}
                  className="min-h-[36px] min-w-[36px] rounded-xl border flex items-center justify-center cursor-pointer shrink-0"
                  style={{ borderColor: theme.border, color: theme.textSecondary }}
                  aria-label="إلغاء"
                >
                  <X size={14} />
                </button>
              </form>
            )}

            <div className="space-y-1.5">
              {localUsers.map((localUser) => {
                const isSelected = localUser.id === activeLocalUserId;
                const userToday =
                  localUser.todayDate === currentLocalDate ? localUser.todayCount : 0;

                return (
                  <div
                    key={localUser.id}
                    className="rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2"
                    style={{
                      borderColor: isSelected ? theme.accent : theme.border,
                      backgroundColor: isSelected
                        ? isGolden
                          ? 'rgba(245, 196, 81, 0.12)'
                          : isDarkLike
                            ? 'rgba(212, 168, 83, 0.12)'
                            : 'rgba(185, 87, 41, 0.08)'
                        : 'transparent',
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold truncate">
                        {localUser.name}
                      </p>
                      <p
                        className="text-[10.5px] tabular-nums"
                        style={{ color: theme.textSecondary }}
                      >
                        الإجمالي {formatNumber(localUser.totalCount)} · اليوم{' '}
                        {formatNumber(userToday)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onSwitchLocalUser(localUser.id);
                          showToast(`المسبّح النشط الآن: ${localUser.name}`, 'info');
                        }}
                        className="min-h-[32px] px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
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
                        {isSelected && <Check size={12} strokeWidth={2.8} />}
                        <span>{isSelected ? 'نشط' : 'تبديل'}</span>
                      </button>

                      {localUsers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveLocalUser(localUser.id)}
                          className="min-h-[32px] min-w-[32px] rounded-lg border flex items-center justify-center text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          style={{ borderColor: theme.border }}
                          aria-label={`حذف ${localUser.name}`}
                          title="حذف المستخدم"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {!authReady ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2">
              <Loader2 size={22} className="animate-spin" style={{ color: theme.accent }} />
              <p className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
                جارٍ التحقق من الجلسة...
              </p>
            </div>
          ) : !user ? (
            <div className="space-y-3">
              {/* Local Progress Summary */}
              <div
                className="rounded-2xl border p-3 space-y-2.5"
                style={{
                  backgroundColor: theme.cardElevated,
                  borderColor: theme.border,
                }}
              >
                <p className="text-[11px] font-bold" style={{ color: theme.textSecondary }}>
                  حصيلتك المحلية الحالية
                </p>
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div>
                    <p className="text-lg font-extrabold tabular-nums" style={{ color: theme.accent }}>
                      {formatNumber(localTotalCount)}
                    </p>
                    <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                      الإجمالي
                    </p>
                  </div>
                  <div>
                    <p className="text-lg font-extrabold tabular-nums">
                      {formatNumber(localTodayCount)}
                    </p>
                    <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                      اليوم
                    </p>
                  </div>
                  <div>
                    <p className="text-lg font-extrabold tabular-nums">
                      {formatNumber(localStreak)}
                    </p>
                    <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                      سلسلة الأيام
                    </p>
                  </div>
                </div>
              </div>

              {/* Sign-In Invitation */}
              <div
                className="rounded-2xl border p-4 text-center space-y-2.5"
                style={{ borderColor: theme.border }}
              >
                <div
                  className="w-10 h-10 rounded-xl mx-auto flex items-center justify-center"
                  style={{
                    backgroundColor: isGolden
                      ? 'rgba(245, 196, 81, 0.16)'
                      : 'rgba(212, 168, 83, 0.15)',
                    color: theme.accent,
                  }}
                >
                  <Users size={19} />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <h3 className="text-sm font-extrabold">
                    انضم إلى لوحة المتصدرين
                  </h3>
                  <p className="text-[11px] leading-relaxed" style={{ color: theme.textSecondary }}>
                    سجّل الدخول بحساب Google لمزامنة مجموع تسبيحاتك وعرض ترتيبك المباشر مع بقية المسبّحين بأمان.
                  </p>
                </div>

                {errorMessage && (
                  <p className="text-[11px] font-bold text-rose-500">{errorMessage}</p>
                )}

                <button
                  type="button"
                  onClick={() => void handleSignInClick()}
                  disabled={isSigningIn}
                  className="w-full sm:w-auto min-h-[38px] px-5 py-2 rounded-xl font-extrabold text-xs inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: theme.buttonBg,
                    color: theme.buttonText,
                  }}
                >
                  {isSigningIn ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <GoogleMarkIcon size={16} />
                  )}
                  <span>تسجيل الدخول عبر Google</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Current Participant Profile & Controls */}
              <div
                className="rounded-2xl border p-3 space-y-2.5"
                style={{
                  backgroundColor: theme.cardElevated,
                  borderColor: theme.border,
                }}
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="min-w-0 flex-1">
                    {isEditingName ? (
                      <form onSubmit={(e) => void handleSaveName(e)} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={nameInput}
                          maxLength={LEADERBOARD_LIMITS.DISPLAY_NAME_MAX}
                          onChange={(e) => setNameInput(e.target.value)}
                          placeholder="الاسم في اللوحة"
                          className="flex-1 min-h-[34px] px-2.5 py-1 rounded-xl border bg-transparent text-xs font-bold focus:outline-none"
                          style={{ borderColor: theme.accent, color: theme.text }}
                          autoFocus
                        />
                        <button
                          type="submit"
                          disabled={savingName}
                          className="min-h-[34px] min-w-[34px] px-2.5 rounded-xl flex items-center justify-center cursor-pointer"
                          style={{
                            backgroundColor: theme.buttonBg,
                            color: theme.buttonText,
                          }}
                          aria-label="حفظ الاسم"
                        >
                          {savingName ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingName(false)}
                          className="min-h-[34px] min-w-[34px] rounded-xl border flex items-center justify-center cursor-pointer"
                          style={{ borderColor: theme.border, color: theme.textSecondary }}
                          aria-label="إلغاء التعديل"
                        >
                          <X size={14} />
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-extrabold truncate">
                          {myEntry?.displayName || user.displayName || 'مسبّح'}
                        </p>
                        <button
                          type="button"
                          onClick={handleStartEditName}
                          className="min-h-[30px] min-w-[30px] rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                          style={{ color: theme.textSecondary }}
                          aria-label="تعديل الاسم"
                          title="تعديل الاسم الظاهر"
                        >
                          <Edit3 size={13} />
                        </button>
                      </div>
                    )}

                    <div
                      className="mt-1 flex items-center gap-1.5 text-[11px] tabular-nums flex-wrap"
                      style={{ color: theme.textSecondary }}
                    >
                      <span className="font-bold" style={{ color: theme.accent }}>
                        {myRank ? `الترتيب العام #${myRank}` : 'جارٍ التسجيل...'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>الإجمالي {formatNumber(Math.max(localTotalCount, myEntry?.totalCount ?? 0))}</span>
                      <span aria-hidden="true">·</span>
                      <span>اليوم {formatNumber(localTodayCount)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{localStreak} يوم</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => void handleSyncClick()}
                      disabled={isSyncing}
                      className="min-h-[34px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-85 disabled:opacity-50 whitespace-nowrap"
                      style={{ borderColor: theme.border, color: theme.text }}
                      title="مزامنة الآن"
                    >
                      <RefreshCw size={13} className={isSyncing ? 'animate-spin' : undefined} />
                      <span>مزامنة</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void onSwitchGoogleAccount()}
                      disabled={isSigningIn}
                      className="min-h-[34px] px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-85 disabled:opacity-50 whitespace-nowrap"
                      style={{ borderColor: theme.border, color: theme.accent }}
                      title="إضافة أو تبديل حساب Google"
                    >
                      <UserPlus size={13} />
                      <span>تبديل الحساب</span>
                    </button>

                    {myEntry && (
                      <button
                        type="button"
                        onClick={handleLeaveClick}
                        className="min-h-[34px] min-w-[34px] rounded-xl border flex items-center justify-center cursor-pointer hover:bg-rose-500/10 text-rose-500"
                        style={{ borderColor: theme.border }}
                        aria-label="مغادرة لوحة المتصدرين"
                        title="مغادرة لوحة المتصدرين"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleSignOutClick}
                      className="min-h-[34px] min-w-[34px] rounded-xl border flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                      style={{ borderColor: theme.border, color: theme.textSecondary }}
                      aria-label="تسجيل الخروج"
                      title="تسجيل الخروج"
                    >
                      <LogOut size={14} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Sort Filter Segmented Controls */}
              <div
                className="grid grid-cols-3 gap-1 p-1 rounded-2xl border"
                style={{
                  backgroundColor: theme.cardElevated,
                  borderColor: theme.border,
                }}
                role="tablist"
                aria-label="ترتيب المتصدرين"
              >
                {SORT_TABS.map((tab) => {
                  const active = sortMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSortMode(tab.id)}
                      className="min-h-[34px] px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap"
                      style={
                        active
                          ? {
                              backgroundColor: theme.buttonBg,
                              color: theme.buttonText,
                            }
                          : {
                              color: theme.textSecondary,
                            }
                      }
                    >
                      {tab.labelAr}
                    </button>
                  );
                })}
              </div>

              {/* Error / Loading / Empty / Ranked Leaderboard */}
              {errorMessage && (
                <div
                  className="rounded-2xl border p-3 text-center space-y-1.5"
                  style={{ borderColor: theme.border }}
                >
                  <p className="text-[11px] font-bold text-rose-500">{errorMessage}</p>
                </div>
              )}

              {isLoading ? (
                <div className="py-8 flex flex-col items-center justify-center gap-2">
                  <Loader2 size={22} className="animate-spin" style={{ color: theme.accent }} />
                  <p className="text-[11px] font-semibold" style={{ color: theme.textSecondary }}>
                    جارٍ تحميل الترتيب المباشر...
                  </p>
                </div>
              ) : sortedEntries.length === 0 ? (
                <div
                  className="rounded-2xl border p-5 text-center space-y-2.5"
                  style={{ borderColor: theme.border }}
                >
                  <p className="text-xs font-extrabold">لا يوجد مشاركون في اللوحة بعد</p>
                  <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                    اضغط على زر المزامنة لتكون أول المتصدرين في لوحة التسبيح.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleSyncClick()}
                    className="min-h-[36px] px-4 py-1.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
                  >
                    <RefreshCw size={13} />
                    <span>مزامنة رصيدي الآن</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Top 3 Podium */}
                  {topThree.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 items-end">
                      {topThree.map((entry, idx) => {
                        const style = podiumColors[idx] ?? podiumColors[2];
                        const isMe = entry.uid === user.uid;
                        const metric = getMetricValue(entry, sortMode, currentLocalDate);
                        return (
                          <div
                            key={entry.uid}
                            className="rounded-2xl border p-2.5 text-center flex flex-col items-center gap-1"
                            style={{
                              backgroundColor: style.bg,
                              borderColor: isMe ? theme.accent : theme.border,
                            }}
                          >
                            <div
                              className="w-7 h-7 rounded-full flex items-center justify-center"
                              style={{ color: style.text }}
                            >
                              {idx === 0 ? (
                                <Crown size={15} strokeWidth={2.2} />
                              ) : (
                                <Medal size={15} strokeWidth={2.2} />
                              )}
                            </div>
                            <span
                              className="text-[10.5px] font-extrabold tabular-nums"
                              style={{ color: style.text }}
                            >
                              #{idx + 1} · {style.label}
                            </span>
                            <p className="text-[11px] font-extrabold truncate w-full">
                              {entry.displayName}
                              {isMe ? ' (أنت)' : ''}
                            </p>
                            <p className="text-xs sm:text-sm font-black tabular-nums">
                              {formatNumber(metric)}
                            </p>
                            <span className="text-[10px]" style={{ color: theme.textSecondary }}>
                              {metricSuffix(sortMode)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Full Ranked Rows */}
                  <div
                    className="rounded-2xl border overflow-hidden divide-y"
                    style={{
                      borderColor: theme.border,
                    }}
                  >
                    {sortedEntries.map((entry, index) => {
                      const rank = index + 1;
                      const isMe = entry.uid === user.uid;
                      const primaryVal = getMetricValue(entry, sortMode, currentLocalDate);
                      const entryToday =
                        entry.todayDate === currentLocalDate ? entry.todayCount : 0;

                      return (
                        <div
                          key={entry.uid}
                          className="min-h-[46px] px-3 py-2 flex items-center justify-between gap-2.5"
                          style={{
                            borderColor: theme.border,
                            backgroundColor: isMe
                              ? isGolden
                                ? 'rgba(245, 196, 81, 0.12)'
                                : isDarkLike
                                  ? 'rgba(212, 168, 83, 0.12)'
                                  : 'rgba(185, 87, 41, 0.08)'
                              : 'transparent',
                          }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-7 text-center text-xs font-black tabular-nums shrink-0"
                              style={{
                                color: rank <= 3 ? theme.accent : theme.textSecondary,
                              }}
                            >
                              {rank}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold truncate">
                                {entry.displayName}
                                {isMe && (
                                  <span
                                    className="ms-1 text-[11px] font-bold"
                                    style={{ color: theme.accent }}
                                  >
                                    (أنت)
                                  </span>
                                )}
                              </p>
                              <p
                                className="text-[11px] flex items-center gap-1 tabular-nums truncate"
                                style={{ color: theme.textSecondary }}
                              >
                                <span>اليوم {formatNumber(entryToday)}</span>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-0.5">
                                  <Flame size={10} className="text-amber-500" />
                                  <span>{entry.streak} يوم</span>
                                </span>
                                {sortMode !== 'total' && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>الإجمالي {formatNumber(entry.totalCount)}</span>
                                  </>
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="text-end shrink-0">
                            <p className="text-xs font-black tabular-nums">
                              {formatNumber(primaryVal)}
                            </p>
                            <p className="text-[10px]" style={{ color: theme.textSecondary }}>
                              {metricSuffix(sortMode)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
