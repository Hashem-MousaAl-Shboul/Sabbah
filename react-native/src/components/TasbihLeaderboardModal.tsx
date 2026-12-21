import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Check,
  Crown,
  Edit3,
  Flame,
  LogIn,
  LogOut,
  Medal,
  RefreshCw,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import type { User } from 'firebase/auth';
import { getGoogleAuthErrorMessage } from '@/lib/firebase';
import { useTheme } from '@/theme/useTheme';
import { useDialog } from '@/providers/DialogProvider';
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
  if (mode === 'streak') return entry.streak;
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
      localUsers.filter((u) => u.todayDate === currentLocalDate && u.todayCount > 0)
        .length,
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

  const podiumColors = [
    {
      bg: isGolden
        ? 'rgba(245, 196, 81, 0.14)'
        : isDarkLike
          ? 'rgba(212, 168, 83, 0.14)'
          : 'rgba(212, 168, 83, 0.12)',
      text: isGolden ? '#FFD166' : '#B7882B',
      label: 'الأول',
    },
    {
      bg: isDarkLike ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.14)',
      text: isDarkLike ? '#CBD5E1' : '#475569',
      label: 'الثاني',
    },
    {
      bg: isDarkLike ? 'rgba(194, 124, 84, 0.14)' : 'rgba(194, 124, 84, 0.12)',
      text: isDarkLike ? '#E3A47E' : '#9A5B37',
      label: 'الثالث',
    },
  ];

  const metricSuffix = (mode: LeaderboardSortMode) =>
    mode === 'streak' ? 'يوم' : 'تسبيحة';

  const handleAddLocalUserSubmit = () => {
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

  const handleSaveName = async () => {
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
      message:
        'هل أنت متأكد من تسجيل الخروج من حساب Google؟ ستبقى تسبيحاتك محفوظة محلياً.',
      confirmText: 'متأكد',
      cancelText: 'إلغاء',
      destructive: true,
      onConfirm: async () => {
        await onSignOut();
      },
    });
  };

  const handleLeaveClick = () => {
    showConfirm({
      title: 'مغادرة لوحة المتصدرين',
      message:
        'سيتم حذف ظهورك من لوحة المتصدرين مع بقاء تسبيحاتك محفوظة محلياً على جهازك.',
      confirmText: 'مغادرة',
      cancelText: 'إلغاء',
      destructive: true,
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

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={() => {}}
          style={[
            styles.sheet,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: theme.textSecondary }]} />
          </View>

          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.headerIcon,
                  { backgroundColor: 'rgba(212, 168, 83, 0.16)' },
                ]}
              >
                <Trophy size={17} color={theme.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                  المسبّحون ولوحة المتصدرين
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]} numberOfLines={1}>
                  عدد المسبّحين: {formatNumber(totalTasbihParticipants)}
                  {activeRankForSort !== null ? ` · ترتيبك #${activeRankForSort}` : ''}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={17} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.scrollBody}>
            {/* Live Summary Strip */}
            <View
              style={[
                styles.summaryStrip,
                { backgroundColor: theme.cardElevated, borderColor: theme.border },
              ]}
            >
              <View style={styles.summaryCol}>
                <Text style={[styles.summaryNum, { color: theme.accent }]}>
                  {formatNumber(totalTasbihParticipants)}
                </Text>
                <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                  عدد المسبّحين
                </Text>
              </View>
              <View style={styles.summaryCol}>
                <Text style={[styles.summaryNum, { color: theme.text }]}>
                  {formatNumber(combinedActiveToday)}
                </Text>
                <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                  النشطون اليوم
                </Text>
              </View>
              <View style={styles.summaryCol}>
                <Text style={[styles.summaryNum, { color: theme.text }]}>
                  {formatNumber(combinedTotalCounts)}
                </Text>
                <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                  إجمالي التسبيح
                </Text>
              </View>
            </View>

            {/* Local Device Users */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.cardElevated, borderColor: theme.border },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    المسبّحون على هذا الجهاز ({localUsers.length})
                  </Text>
                  <Text style={[styles.sectionSub, { color: theme.textSecondary }]}>
                    أضف مستخدماً جديداً أو بدّل بين المستخدمين
                  </Text>
                </View>
                <Pressable
                  onPress={() => setShowAddUserForm((prev) => !prev)}
                  style={[styles.addBtn, { backgroundColor: theme.buttonBg }]}
                >
                  <UserPlus size={14} color={theme.buttonText} />
                  <Text style={[styles.addBtnText, { color: theme.buttonText }]}>
                    إضافة مستخدم
                  </Text>
                </Pressable>
              </View>

              {showAddUserForm && (
                <View style={styles.inlineRow}>
                  <TextInput
                    value={newUserName}
                    maxLength={40}
                    onChangeText={setNewUserName}
                    placeholder="اكتب اسم المسبّح الجديد..."
                    placeholderTextColor={theme.textSecondary}
                    style={[styles.input, { borderColor: theme.accent, color: theme.text }]}
                  />
                  <Pressable
                    onPress={handleAddLocalUserSubmit}
                    style={[styles.saveBtn, { backgroundColor: theme.buttonBg }]}
                  >
                    <Text style={[styles.saveBtnText, { color: theme.buttonText }]}>حفظ</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setShowAddUserForm(false);
                      setNewUserName('');
                    }}
                    style={[styles.iconSquare, { borderColor: theme.border }]}
                  >
                    <X size={16} color={theme.textSecondary} />
                  </Pressable>
                </View>
              )}

              <View style={{ gap: 8 }}>
                {localUsers.map((localUser) => {
                  const isSelected = localUser.id === activeLocalUserId;
                  const userToday =
                    localUser.todayDate === currentLocalDate ? localUser.todayCount : 0;
                  return (
                    <View
                      key={localUser.id}
                      style={[
                        styles.localUserRow,
                        {
                          borderColor: isSelected ? theme.accent : theme.border,
                          backgroundColor: isSelected
                            ? 'rgba(212, 168, 83, 0.12)'
                            : 'transparent',
                        },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.localUserName, { color: theme.text }]} numberOfLines={1}>
                          {localUser.name}
                        </Text>
                        <Text style={[styles.localUserSub, { color: theme.textSecondary }]}>
                          الإجمالي {formatNumber(localUser.totalCount)} · اليوم {formatNumber(userToday)}
                        </Text>
                      </View>
                      <View style={styles.localActions}>
                        <Pressable
                          onPress={() => {
                            onSwitchLocalUser(localUser.id);
                            showToast(`المسبّح النشط الآن: ${localUser.name}`, 'info');
                          }}
                          style={[
                            styles.switchBtn,
                            isSelected
                              ? { backgroundColor: theme.buttonBg, borderColor: theme.buttonBg }
                              : { borderColor: theme.border },
                          ]}
                        >
                          {isSelected && (
                            <Check size={13} color={theme.buttonText} strokeWidth={2.8} />
                          )}
                          <Text
                            style={[
                              styles.switchText,
                              { color: isSelected ? theme.buttonText : theme.text },
                            ]}
                          >
                            {isSelected ? 'نشط' : 'تبديل'}
                          </Text>
                        </Pressable>

                        {localUsers.length > 1 && (
                          <Pressable
                            onPress={() => onRemoveLocalUser(localUser.id)}
                            style={[styles.deleteUserBtn, { borderColor: theme.border }]}
                          >
                            <Trash2 size={14} color="#F43F5E" />
                          </Pressable>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Cloud Leaderboard Section */}
            {!authReady ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color={theme.accent} />
                <Text style={[styles.centerSub, { color: theme.textSecondary }]}>
                  جارٍ التحقق من الجلسة...
                </Text>
              </View>
            ) : !user ? (
              <View style={{ gap: 12 }}>
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.cardElevated, borderColor: theme.border },
                  ]}
                >
                  <Text style={[styles.sectionSub, { color: theme.textSecondary }]}>
                    حصيلتك المحلية الحالية
                  </Text>
                  <View style={styles.summaryStripInner}>
                    <View style={styles.summaryCol}>
                      <Text style={[styles.summaryNum, { color: theme.accent }]}>
                        {formatNumber(localTotalCount)}
                      </Text>
                      <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                        الإجمالي
                      </Text>
                    </View>
                    <View style={styles.summaryCol}>
                      <Text style={[styles.summaryNum, { color: theme.text }]}>
                        {formatNumber(localTodayCount)}
                      </Text>
                      <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                        اليوم
                      </Text>
                    </View>
                    <View style={styles.summaryCol}>
                      <Text style={[styles.summaryNum, { color: theme.text }]}>
                        {formatNumber(localStreak)}
                      </Text>
                      <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                        سلسلة الأيام
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.inviteBox, { borderColor: theme.border }]}>
                  <View
                    style={[
                      styles.inviteIcon,
                      { backgroundColor: 'rgba(212, 168, 83, 0.16)' },
                    ]}
                  >
                    <Users size={22} color={theme.accent} />
                  </View>
                  <Text style={[styles.inviteTitle, { color: theme.text }]}>
                    انضم إلى لوحة المتصدرين
                  </Text>
                  <Text style={[styles.inviteDesc, { color: theme.textSecondary }]}>
                    سجّل الدخول بحساب Google لمزامنة مجموع تسبيحاتك وعرض ترتيبك المباشر مع بقية المسبّحين بأمان.
                  </Text>
                  {Boolean(errorMessage) && (
                    <Text style={styles.errorText}>{errorMessage}</Text>
                  )}
                  <Pressable
                    onPress={() => void handleSignInClick()}
                    disabled={isSigningIn}
                    style={[styles.googleBtn, { backgroundColor: theme.buttonBg }]}
                  >
                    {isSigningIn ? (
                      <ActivityIndicator size="small" color={theme.buttonText} />
                    ) : (
                      <LogIn size={16} color={theme.buttonText} />
                    )}
                    <Text style={[styles.googleBtnText, { color: theme.buttonText }]}>
                      تسجيل الدخول عبر Google
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                {/* Signed-in User Card */}
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.cardElevated, borderColor: theme.border },
                  ]}
                >
                  {isEditingName ? (
                    <View style={styles.inlineRow}>
                      <TextInput
                        value={nameInput}
                        maxLength={LEADERBOARD_LIMITS.DISPLAY_NAME_MAX}
                        onChangeText={setNameInput}
                        placeholder="الاسم في اللوحة"
                        placeholderTextColor={theme.textSecondary}
                        style={[styles.input, { borderColor: theme.accent, color: theme.text }]}
                      />
                      <Pressable
                        onPress={() => void handleSaveName()}
                        disabled={savingName}
                        style={[styles.iconSquare, { backgroundColor: theme.buttonBg }]}
                      >
                        {savingName ? (
                          <ActivityIndicator size="small" color={theme.buttonText} />
                        ) : (
                          <Check size={16} color={theme.buttonText} />
                        )}
                      </Pressable>
                      <Pressable
                        onPress={() => setIsEditingName(false)}
                        style={[styles.iconSquare, { borderColor: theme.border }]}
                      >
                        <X size={16} color={theme.textSecondary} />
                      </Pressable>
                    </View>
                  ) : (
                    <View style={styles.myNameRow}>
                      <Text style={[styles.myNameText, { color: theme.text }]} numberOfLines={1}>
                        {myEntry?.displayName || user.displayName || 'مسبّح'}
                      </Text>
                      <Pressable
                        onPress={() => {
                          setNameInput(myEntry?.displayName || user.displayName || 'مسبّح');
                          setIsEditingName(true);
                        }}
                        style={styles.editIconBtn}
                      >
                        <Edit3 size={14} color={theme.textSecondary} />
                      </Pressable>
                    </View>
                  )}

                  <Text style={[styles.myStatsText, { color: theme.textSecondary }]}>
                    <Text style={{ color: theme.accent, fontWeight: '800' }}>
                      {myRank ? `الترتيب العام #${myRank}` : 'جارٍ التسجيل...'}
                    </Text>
                    {` · الإجمالي ${formatNumber(Math.max(localTotalCount, myEntry?.totalCount ?? 0))} · اليوم ${formatNumber(localTodayCount)} · ${localStreak} يوم`}
                  </Text>

                  <View style={styles.cloudActionsRow}>
                    <Pressable
                      onPress={() => void handleSyncClick()}
                      disabled={isSyncing}
                      style={[styles.cloudBtn, { borderColor: theme.border }]}
                    >
                      <RefreshCw size={14} color={theme.text} />
                      <Text style={[styles.cloudBtnText, { color: theme.text }]}>مزامنة</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => void onSwitchGoogleAccount()}
                      disabled={isSigningIn}
                      style={[styles.cloudBtn, { borderColor: theme.border }]}
                    >
                      <UserPlus size={14} color={theme.accent} />
                      <Text style={[styles.cloudBtnText, { color: theme.accent }]}>تبديل الحساب</Text>
                    </Pressable>

                    {myEntry && (
                      <Pressable
                        onPress={handleLeaveClick}
                        style={[styles.iconSquare, { borderColor: theme.border }]}
                      >
                        <Trash2 size={15} color="#F43F5E" />
                      </Pressable>
                    )}

                    <Pressable
                      onPress={handleSignOutClick}
                      style={[styles.iconSquare, { borderColor: theme.border }]}
                    >
                      <LogOut size={15} color={theme.textSecondary} />
                    </Pressable>
                  </View>
                </View>

                {/* Sort Tabs */}
                <View
                  style={[
                    styles.sortBar,
                    { backgroundColor: theme.cardElevated, borderColor: theme.border },
                  ]}
                >
                  {SORT_TABS.map((tab) => {
                    const active = sortMode === tab.id;
                    return (
                      <Pressable
                        key={tab.id}
                        onPress={() => setSortMode(tab.id)}
                        style={[
                          styles.sortTab,
                          active && { backgroundColor: theme.buttonBg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.sortTabText,
                            { color: active ? theme.buttonText : theme.textSecondary },
                          ]}
                        >
                          {tab.labelAr}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {Boolean(errorMessage) && (
                  <View style={[styles.card, { borderColor: theme.border, alignItems: 'center' }]}>
                    <Text style={styles.errorText}>{errorMessage}</Text>
                  </View>
                )}

                {isLoading ? (
                  <View style={styles.centerBox}>
                    <ActivityIndicator size="small" color={theme.accent} />
                    <Text style={[styles.centerSub, { color: theme.textSecondary }]}>
                      جارٍ تحميل الترتيب المباشر...
                    </Text>
                  </View>
                ) : sortedEntries.length === 0 ? (
                  <View style={[styles.inviteBox, { borderColor: theme.border }]}>
                    <Text style={[styles.inviteTitle, { color: theme.text }]}>
                      لا يوجد مشاركون في اللوحة بعد
                    </Text>
                    <Text style={[styles.inviteDesc, { color: theme.textSecondary }]}>
                      اضغط على زر المزامنة لتكون أول المتصدرين في لوحة التسبيح.
                    </Text>
                    <Pressable
                      onPress={() => void handleSyncClick()}
                      style={[styles.googleBtn, { backgroundColor: theme.buttonBg }]}
                    >
                      <RefreshCw size={14} color={theme.buttonText} />
                      <Text style={[styles.googleBtnText, { color: theme.buttonText }]}>
                        مزامنة رصيدي الآن
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={{ gap: 12 }}>
                    {/* Podium */}
                    <View style={styles.podiumRow}>
                      {topThree.map((entry, idx) => {
                        const style = podiumColors[idx] ?? podiumColors[2];
                        const isMe = entry.uid === user.uid;
                        const metric = getMetricValue(entry, sortMode, currentLocalDate);
                        return (
                          <View
                            key={entry.uid}
                            style={[
                              styles.podiumCard,
                              {
                                backgroundColor: style.bg,
                                borderColor: isMe ? theme.accent : theme.border,
                              },
                            ]}
                          >
                            {idx === 0 ? (
                              <Crown size={18} color={style.text} />
                            ) : (
                              <Medal size={17} color={style.text} />
                            )}
                            <Text style={[styles.podiumRank, { color: style.text }]}>
                              #{idx + 1} · {style.label}
                            </Text>
                            <Text style={[styles.podiumName, { color: theme.text }]} numberOfLines={1}>
                              {entry.displayName}
                              {isMe ? ' (أنت)' : ''}
                            </Text>
                            <Text style={[styles.podiumVal, { color: theme.text }]}>
                              {formatNumber(metric)}
                            </Text>
                            <Text style={[styles.podiumSuffix, { color: theme.textSecondary }]}>
                              {metricSuffix(sortMode)}
                            </Text>
                          </View>
                        );
                      })}
                    </View>

                    {/* Ranked List */}
                    <View style={[styles.rankList, { borderColor: theme.border }]}>
                      {sortedEntries.map((entry, index) => {
                        const rank = index + 1;
                        const isMe = entry.uid === user.uid;
                        const primaryVal = getMetricValue(entry, sortMode, currentLocalDate);
                        const entryToday =
                          entry.todayDate === currentLocalDate ? entry.todayCount : 0;
                        return (
                          <View
                            key={entry.uid}
                            style={[
                              styles.rankRow,
                              {
                                borderTopWidth: index > 0 ? 1 : 0,
                                borderTopColor: theme.border,
                                backgroundColor: isMe
                                  ? 'rgba(212, 168, 83, 0.12)'
                                  : 'transparent',
                              },
                            ]}
                          >
                            <View style={styles.rankLeft}>
                              <Text
                                style={[
                                  styles.rankNum,
                                  { color: rank <= 3 ? theme.accent : theme.textSecondary },
                                ]}
                              >
                                {rank}
                              </Text>
                              <View style={{ flex: 1 }}>
                                <Text style={[styles.rankName, { color: theme.text }]} numberOfLines={1}>
                                  {entry.displayName}
                                  {isMe ? ' (أنت)' : ''}
                                </Text>
                                <Text style={[styles.rankMeta, { color: theme.textSecondary }]}>
                                  اليوم {formatNumber(entryToday)} · {entry.streak} يوم
                                  {sortMode !== 'total'
                                    ? ` · الإجمالي ${formatNumber(entry.totalCount)}`
                                    : ''}
                                </Text>
                              </View>
                            </View>

                            <View style={styles.rankRight}>
                              <Text style={[styles.rankPrimary, { color: theme.text }]}>
                                {formatNumber(primaryVal)}
                              </Text>
                              <Text style={[styles.rankSuffix, { color: theme.textSecondary }]}>
                                {metricSuffix(sortMode)}
                              </Text>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    maxHeight: '86%',
    overflow: 'hidden',
  },
  handleWrap: { alignItems: 'center', paddingTop: 8, paddingBottom: 3 },
  handle: { width: 34, height: 4, borderRadius: 2, opacity: 0.35 },
  header: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 14, fontWeight: '800' },
  subtitle: { fontSize: 10, marginTop: 1 },
  closeBtn: { padding: 6 },
  scrollBody: { padding: 12, gap: 10, paddingBottom: 22 },
  summaryStrip: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
    flexDirection: 'row',
  },
  summaryStripInner: { flexDirection: 'row', marginTop: 5 },
  summaryCol: { flex: 1, alignItems: 'center' },
  summaryNum: { fontSize: 15, fontWeight: '900' },
  summaryLabel: { fontSize: 10, fontWeight: '700', marginTop: 1 },
  card: { borderRadius: 15, borderWidth: 1, padding: 11, gap: 8 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  sectionTitle: { fontSize: 12, fontWeight: '800' },
  sectionSub: { fontSize: 10, marginTop: 1 },
  addBtn: {
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  addBtnText: { fontSize: 11, fontWeight: '800' },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  input: {
    flex: 1,
    minHeight: 34,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 11.5,
    fontWeight: '700',
  },
  saveBtn: {
    minHeight: 34,
    paddingHorizontal: 11,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { fontSize: 11, fontWeight: '800' },
  iconSquare: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  localUserRow: {
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  localUserName: { fontSize: 11.5, fontWeight: '800' },
  localUserSub: { fontSize: 10, marginTop: 1 },
  localActions: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  switchBtn: {
    minHeight: 28,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  switchText: { fontSize: 10.5, fontWeight: '800' },
  deleteUserBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBox: { paddingVertical: 22, alignItems: 'center', gap: 8 },
  centerSub: { fontSize: 11, fontWeight: '600' },
  inviteBox: {
    borderRadius: 15,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
    gap: 8,
  },
  inviteIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteTitle: { fontSize: 13, fontWeight: '800', textAlign: 'center' },
  inviteDesc: { fontSize: 11, textAlign: 'center', lineHeight: 16 },
  errorText: { fontSize: 11, fontWeight: '700', color: '#F43F5E', textAlign: 'center' },
  googleBtn: {
    minHeight: 36,
    paddingHorizontal: 16,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  googleBtnText: { fontSize: 11.5, fontWeight: '800' },
  myNameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  myNameText: { fontSize: 12.5, fontWeight: '800', flexShrink: 1 },
  editIconBtn: { padding: 5 },
  myStatsText: { fontSize: 11, lineHeight: 16 },
  cloudActionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cloudBtn: {
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  cloudBtnText: { fontSize: 11, fontWeight: '800' },
  sortBar: {
    borderRadius: 13,
    borderWidth: 1,
    padding: 3,
    flexDirection: 'row',
    gap: 3,
  },
  sortTab: {
    flex: 1,
    minHeight: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortTabText: { fontSize: 11, fontWeight: '800' },
  podiumRow: { flexDirection: 'row', gap: 6, alignItems: 'flex-end' },
  podiumCard: {
    flex: 1,
    borderRadius: 13,
    borderWidth: 1,
    padding: 8,
    alignItems: 'center',
    gap: 3,
  },
  podiumRank: { fontSize: 10, fontWeight: '800' },
  podiumName: { fontSize: 10.5, fontWeight: '800', textAlign: 'center' },
  podiumVal: { fontSize: 12.5, fontWeight: '900' },
  podiumSuffix: { fontSize: 9.5 },
  rankList: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  rankRow: {
    minHeight: 46,
    paddingHorizontal: 11,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rankLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  rankNum: { width: 22, textAlign: 'center', fontSize: 12, fontWeight: '900' },
  rankName: { fontSize: 12, fontWeight: '800' },
  rankMeta: { fontSize: 10, marginTop: 1 },
  rankRight: { alignItems: 'flex-end' },
  rankPrimary: { fontSize: 12.5, fontWeight: '900' },
  rankSuffix: { fontSize: 9.5 },
});
