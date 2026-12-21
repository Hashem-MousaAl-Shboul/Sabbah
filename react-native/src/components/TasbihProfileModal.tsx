import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Edit3,
  Flame,
  LogIn,
  LogOut,
  RefreshCw,
  Sparkles,
  Target,
  Trophy,
  User as UserIcon,
  UserPlus,
  Users,
  X,
} from 'lucide-react-native';
import type { User } from 'firebase/auth';
import { getGoogleAuthErrorMessage } from '@/lib/firebase';
import { useTheme } from '@/theme/useTheme';
import { useDialog } from '@/providers/DialogProvider';
import { PROFILE_DAILY_GOAL_PRESETS } from '@/utils/dailyGoal';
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

  const effectiveTotal = useMemo(() => {
    if (localUsers.length > 1) return activeLocalUser.totalCount;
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
    if (localUsers.length > 1) return activeLocalUser.name;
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

  const accentTintBg = isGolden
    ? 'rgba(245, 196, 81, 0.16)'
    : isDarkLike
      ? 'rgba(212, 168, 83, 0.16)'
      : 'rgba(185, 87, 41, 0.12)';

  const handleSaveName = async () => {
    const cleaned = sanitizeLocalUserName(nameInput, '');
    if (!cleaned) {
      showToast(isArabic ? 'يرجى إدخال اسم صالح' : 'Please enter a valid name', 'error');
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
      showToast(isArabic ? 'تم تحديث اسم الملف الشخصي' : 'Profile name updated', 'success');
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

  const handleApplyCustomGoal = () => {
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

  const handleAddUserSubmit = () => {
    const cleaned = sanitizeLocalUserName(newUserName, '');
    if (!cleaned) {
      showToast(isArabic ? 'يرجى إدخال اسم المستخدم' : 'Please enter a name', 'error');
      return;
    }
    try {
      const added = onAddLocalUser(cleaned);
      setNewUserName('');
      setShowAddUser(false);
      showToast(
        isArabic ? `تمت إضافة وتفعيل "${added.name}"` : `Added "${added.name}"`,
        'success'
      );
    } catch {
      showToast(isArabic ? 'تعذر إضافة المستخدم' : 'Could not add user', 'error');
    }
  };

  const handleSignInClick = async () => {
    try {
      const completed = await onSignIn();
      if (completed) {
        showToast(isArabic ? 'تم ربط حساب Google بنجاح' : 'Google account connected', 'success');
      }
    } catch (err) {
      showToast(getGoogleAuthErrorMessage(err, isArabic), 'error');
    }
  };

  const handleSyncClick = async () => {
    try {
      await onSyncNow();
      showToast(isArabic ? 'تمت مزامنة ملفك الشخصي بنجاح' : 'Profile synced', 'success');
    } catch {
      showToast(isArabic ? 'تعذر المزامنة حالياً' : 'Sync failed right now', 'error');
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
      onConfirm: async () => {
        await onSignOut();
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
              <View style={[styles.headerIcon, { backgroundColor: accentTintBg }]}>
                <UserIcon size={17} color={theme.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                  {isArabic ? 'الملف الشخصي' : 'My Profile'}
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]} numberOfLines={1}>
                  {isArabic
                    ? 'بيانات المسبّح والهدف اليومي والإنجازات'
                    : 'Profile summary, daily goal & milestones'}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={17} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.scrollBody}>
            {/* Identity Card */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.cardElevated, borderColor: theme.border },
              ]}
            >
              <View style={styles.identityRow}>
                <View
                  style={[
                    styles.avatar,
                    { backgroundColor: accentTintBg, borderColor: theme.accent },
                  ]}
                >
                  {user?.photoURL && user.photoURL.startsWith('https://') && !photoFailed ? (
                    <Image
                      source={{ uri: user.photoURL }}
                      style={styles.avatarImg}
                      onError={() => setPhotoFailed(true)}
                    />
                  ) : (
                    <Text style={[styles.avatarInitials, { color: theme.accent }]}>
                      {getInitials(displayName)}
                    </Text>
                  )}
                </View>

                <View style={{ flex: 1 }}>
                  {isEditingName ? (
                    <View style={styles.inlineEdit}>
                      <TextInput
                        value={nameInput}
                        maxLength={Math.min(
                          LEADERBOARD_LIMITS.DISPLAY_NAME_MAX,
                          TASBIH_USER_LIMITS.NAME_MAX
                        )}
                        onChangeText={setNameInput}
                        placeholder={isArabic ? 'اكتب اسمك...' : 'Your name...'}
                        placeholderTextColor={theme.textSecondary}
                        style={[
                          styles.nameInput,
                          { borderColor: theme.accent, color: theme.text },
                        ]}
                      />
                      <Pressable
                        onPress={() => void handleSaveName()}
                        disabled={savingName}
                        style={[styles.squareBtn, { backgroundColor: theme.buttonBg }]}
                      >
                        {savingName ? (
                          <ActivityIndicator size="small" color={theme.buttonText} />
                        ) : (
                          <Check size={16} color={theme.buttonText} />
                        )}
                      </Pressable>
                      <Pressable
                        onPress={() => setIsEditingName(false)}
                        style={[styles.squareBtn, { borderColor: theme.border, borderWidth: 1 }]}
                      >
                        <X size={16} color={theme.textSecondary} />
                      </Pressable>
                    </View>
                  ) : (
                    <View style={styles.nameRow}>
                      <Text style={[styles.displayName, { color: theme.text }]} numberOfLines={1}>
                        {displayName}
                      </Text>
                      <Pressable
                        onPress={() => {
                          setNameInput(displayName);
                          setIsEditingName(true);
                        }}
                        style={styles.editIconBtn}
                      >
                        <Edit3 size={14} color={theme.textSecondary} />
                      </Pressable>
                    </View>
                  )}

                  <View style={styles.metaRow}>
                    <Text style={[styles.metaText, { color: theme.textSecondary }]} numberOfLines={1}>
                      {user?.email
                        ? user.email
                        : isArabic
                          ? 'ملف محلي على الجهاز'
                          : 'Local device profile'}
                    </Text>
                    {myRank !== null && (
                      <Text style={[styles.metaRank, { color: theme.accent }]}>
                        · {isArabic ? `الترتيب #${myRank}` : `Rank #${myRank}`}
                      </Text>
                    )}
                  </View>
                </View>
              </View>

              {authReady && (
                <View style={[styles.authRow, { borderTopColor: theme.border }]}>
                  {user ? (
                    <View style={styles.authBtnsWrap}>
                      <Pressable
                        onPress={() => void handleSyncClick()}
                        disabled={isSyncing}
                        style={[styles.authBtn, { borderColor: theme.border }]}
                      >
                        <RefreshCw size={14} color={theme.text} />
                        <Text style={[styles.authBtnText, { color: theme.text }]}>
                          {isArabic ? 'مزامنة السحابة' : 'Sync Cloud'}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => void onSwitchGoogleAccount()}
                        disabled={isSigningIn}
                        style={[styles.authBtn, { borderColor: theme.border }]}
                      >
                        <UserPlus size={14} color={theme.accent} />
                        <Text style={[styles.authBtnText, { color: theme.accent }]}>
                          {isArabic ? 'تبديل الحساب' : 'Switch'}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={handleSignOutClick}
                        style={[styles.authBtn, { borderColor: theme.border }]}
                      >
                        <LogOut size={14} color={theme.textSecondary} />
                        <Text style={[styles.authBtnText, { color: theme.textSecondary }]}>
                          {isArabic ? 'خروج' : 'Sign Out'}
                        </Text>
                      </Pressable>
                    </View>
                  ) : (
                    <View style={styles.signInBox}>
                      <Text style={[styles.signInNote, { color: theme.textSecondary }]}>
                        {isArabic
                          ? 'سجّل الدخول لحفظ إحصائياتك في السحابة'
                          : 'Sign in with Google to sync stats'}
                      </Text>
                      <Pressable
                        onPress={() => void handleSignInClick()}
                        disabled={isSigningIn}
                        style={[styles.googleBtn, { backgroundColor: theme.buttonBg }]}
                      >
                        {isSigningIn ? (
                          <ActivityIndicator size="small" color={theme.buttonText} />
                        ) : (
                          <LogIn size={15} color={theme.buttonText} />
                        )}
                        <Text style={[styles.googleBtnText, { color: theme.buttonText }]}>
                          {isArabic ? 'ربط بحساب Google' : 'Sign in with Google'}
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* 4-Card Metrics Overview */}
            <View style={styles.metricsGrid}>
              <View
                style={[
                  styles.metricBox,
                  { backgroundColor: theme.cardElevated, borderColor: theme.border },
                ]}
              >
                <Sparkles size={16} color={theme.accent} />
                <Text style={[styles.metricNum, { color: theme.text }]}>
                  {formatNumber(effectiveToday)}
                </Text>
                <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
                  {isArabic ? 'اليوم' : 'Today'}
                </Text>
              </View>

              <View
                style={[
                  styles.metricBox,
                  { backgroundColor: theme.cardElevated, borderColor: theme.border },
                ]}
              >
                <Award size={16} color={theme.accent} />
                <Text style={[styles.metricNum, { color: theme.accent }]}>
                  {formatNumber(effectiveTotal)}
                </Text>
                <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
                  {isArabic ? 'الإجمالي' : 'Total'}
                </Text>
              </View>

              <View
                style={[
                  styles.metricBox,
                  { backgroundColor: theme.cardElevated, borderColor: theme.border },
                ]}
              >
                <Flame size={16} color="#F59E0B" />
                <Text style={[styles.metricNum, { color: theme.text }]}>
                  {formatNumber(streak)}
                </Text>
                <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
                  {isArabic ? 'سلسلة الأيام' : 'Streak'}
                </Text>
              </View>

              <View
                style={[
                  styles.metricBox,
                  { backgroundColor: theme.cardElevated, borderColor: theme.border },
                ]}
              >
                <CheckCircle2 size={16} color={isGolden ? '#FFD166' : '#2D8B6F'} />
                <Text style={[styles.metricNum, { color: theme.text }]}>
                  {formatNumber(todayCompleted)}
                </Text>
                <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
                  {isArabic ? 'مكتملة' : 'Completed'}
                </Text>
              </View>
            </View>

            {/* Daily Goal Editor */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.cardElevated, borderColor: theme.border },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionTitleLeft}>
                  <Target size={16} color={theme.accent} />
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    {isArabic ? 'الهدف اليومي' : 'Daily Goal'}
                  </Text>
                </View>
                <Text style={[styles.goalStats, { color: theme.accent }]}>
                  {formatNumber(todayCount)} / {formatNumber(safeGoal)} ({goalPct}%)
                </Text>
              </View>

              <View style={[styles.progressTrack, { backgroundColor: theme.progressTrack }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${goalPct}%`,
                      backgroundColor: isGolden ? '#F5C451' : '#2D8B6F',
                    },
                  ]}
                />
              </View>

              <View style={styles.presetsRow}>
                {PROFILE_DAILY_GOAL_PRESETS.map((preset) => {
                  const active = safeGoal === preset;
                  return (
                    <Pressable
                      key={preset}
                      onPress={() => {
                        onUpdateDailyGoal(preset);
                        setCustomGoalInput(String(preset));
                      }}
                      style={[
                        styles.presetBtn,
                        active
                          ? { backgroundColor: theme.buttonBg, borderColor: theme.buttonBg }
                          : { borderColor: theme.border },
                      ]}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          { color: active ? theme.buttonText : theme.text },
                        ]}
                      >
                        {formatNumber(preset)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.customGoalRow}>
                <TextInput
                  keyboardType="numeric"
                  value={customGoalInput}
                  onChangeText={setCustomGoalInput}
                  style={[styles.customInput, { borderColor: theme.border, color: theme.text }]}
                />
                <Pressable
                  onPress={handleApplyCustomGoal}
                  style={[styles.setGoalBtn, { borderColor: theme.accent }]}
                >
                  <Text style={[styles.setGoalText, { color: theme.accent }]}>
                    {isArabic ? 'تعيين الهدف' : 'Set Goal'}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Milestones */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.cardElevated, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 8 }]}>
                {isArabic ? 'إنجازات الذكر' : 'Dhikr Milestones'}
              </Text>
              <View style={styles.milestonesGrid}>
                {milestones.map((m) => (
                  <View
                    key={m.id}
                    style={[
                      styles.milestoneCard,
                      {
                        borderColor: m.achieved ? theme.accent : theme.border,
                        backgroundColor: m.achieved ? accentTintBg : 'transparent',
                        opacity: m.achieved ? 1 : 0.72,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.milestoneCheck,
                        {
                          backgroundColor: m.achieved ? theme.buttonBg : theme.progressTrack,
                        },
                      ]}
                    >
                      <Check
                        size={13}
                        color={m.achieved ? theme.buttonText : theme.textSecondary}
                        strokeWidth={2.8}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.milestoneLabel, { color: theme.text }]} numberOfLines={1}>
                        {m.label}
                      </Text>
                      <Text style={[styles.milestoneTarget, { color: theme.textSecondary }]} numberOfLines={1}>
                        {m.targetText}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            {/* Local Device Profiles Switcher */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.cardElevated, borderColor: theme.border },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionTitleLeft}>
                  <Users size={16} color={theme.accent} />
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    {isArabic
                      ? `ملفات المسبّحين (${localUsers.length})`
                      : `Profiles (${localUsers.length})`}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setShowAddUser((prev) => !prev)}
                  style={[styles.addProfileBtn, { borderColor: theme.border }]}
                >
                  <UserPlus size={13} color={theme.accent} />
                  <Text style={[styles.addProfileText, { color: theme.accent }]}>
                    {isArabic ? 'إضافة ملف' : 'New Profile'}
                  </Text>
                </Pressable>
              </View>

              {showAddUser && (
                <View style={styles.addFormRow}>
                  <TextInput
                    value={newUserName}
                    maxLength={TASBIH_USER_LIMITS.NAME_MAX}
                    onChangeText={setNewUserName}
                    placeholder={isArabic ? 'اسم المسبّح الجديد...' : 'Profile name...'}
                    placeholderTextColor={theme.textSecondary}
                    style={[styles.customInput, { borderColor: theme.accent, color: theme.text }]}
                  />
                  <Pressable
                    onPress={handleAddUserSubmit}
                    style={[styles.saveUserBtn, { backgroundColor: theme.buttonBg }]}
                  >
                    <Text style={[styles.saveUserText, { color: theme.buttonText }]}>
                      {isArabic ? 'حفظ' : 'Save'}
                    </Text>
                  </Pressable>
                </View>
              )}

              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.profilesChipRow}>
                  {localUsers.map((localUser) => {
                    const isSelected = localUser.id === activeLocalUser.id;
                    return (
                      <Pressable
                        key={localUser.id}
                        onPress={() => {
                          onSwitchLocalUser(localUser.id);
                          showToast(
                            isArabic
                              ? `الملف النشط: ${localUser.name}`
                              : `Active profile: ${localUser.name}`,
                            'info'
                          );
                        }}
                        style={[
                          styles.profileChip,
                          isSelected
                            ? { backgroundColor: theme.buttonBg, borderColor: theme.buttonBg }
                            : { borderColor: theme.border },
                        ]}
                      >
                        {isSelected && <Check size={12} color={theme.buttonText} strokeWidth={2.8} />}
                        <Text
                          style={[
                            styles.profileChipText,
                            { color: isSelected ? theme.buttonText : theme.text },
                          ]}
                        >
                          {localUser.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            </View>

            {/* Navigation Shortcuts */}
            <View style={styles.navRow}>
              <Pressable
                onPress={() => {
                  onClose();
                  onOpenStatistics();
                }}
                style={[
                  styles.navCardBtn,
                  { backgroundColor: theme.cardElevated, borderColor: theme.border },
                ]}
              >
                <BarChart3 size={15} color={theme.accent} />
                <Text style={[styles.navCardText, { color: theme.text }]}>
                  {isArabic ? 'الإحصائيات' : 'Statistics'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  onClose();
                  onOpenLeaderboard();
                }}
                style={[
                  styles.navCardBtn,
                  { backgroundColor: theme.cardElevated, borderColor: theme.border },
                ]}
              >
                <Trophy size={15} color={theme.accent} />
                <Text style={[styles.navCardText, { color: theme.text }]}>
                  {isArabic ? 'المتصدرون' : 'Leaderboard'}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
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
  card: { borderRadius: 15, borderWidth: 1, padding: 11, gap: 9 },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarInitials: { fontSize: 15, fontWeight: '900' },
  inlineEdit: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  nameInput: {
    flex: 1,
    minHeight: 32,
    paddingHorizontal: 8,
    borderRadius: 9,
    borderWidth: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  squareBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  displayName: { fontSize: 13.5, fontWeight: '800', flexShrink: 1 },
  editIconBtn: { padding: 5 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 },
  metaText: { fontSize: 10, flexShrink: 1 },
  metaRank: { fontSize: 10, fontWeight: '800' },
  authRow: { paddingTop: 10, borderTopWidth: 1 },
  authBtnsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  authBtn: {
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  authBtnText: { fontSize: 11, fontWeight: '800' },
  signInBox: { gap: 8 },
  signInNote: { fontSize: 11, fontWeight: '600' },
  googleBtn: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  googleBtnText: { fontSize: 11.5, fontWeight: '800' },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  metricBox: {
    width: '23%',
    flexGrow: 1,
    borderRadius: 13,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 5,
    alignItems: 'center',
    gap: 3,
  },
  metricNum: { fontSize: 14, fontWeight: '900' },
  metricLabel: { fontSize: 9.5, fontWeight: '700' },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  sectionTitleLeft: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sectionTitle: { fontSize: 12, fontWeight: '800' },
  goalStats: { fontSize: 11, fontWeight: '800' },
  progressTrack: { height: 7, borderRadius: 99, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 99 },
  presetsRow: { flexDirection: 'row', gap: 5 },
  presetBtn: {
    flex: 1,
    minHeight: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetText: { fontSize: 10.5, fontWeight: '800' },
  customGoalRow: { flexDirection: 'row', gap: 6 },
  customInput: {
    flex: 1,
    minHeight: 34,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  setGoalBtn: {
    minHeight: 34,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setGoalText: { fontSize: 11, fontWeight: '800' },
  milestonesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  milestoneCard: {
    width: '48.5%',
    borderRadius: 11,
    borderWidth: 1,
    padding: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  milestoneCheck: {
    width: 22,
    height: 22,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneLabel: { fontSize: 11, fontWeight: '800' },
  milestoneTarget: { fontSize: 9.5, marginTop: 1 },
  addProfileBtn: {
    minHeight: 28,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addProfileText: { fontSize: 10.5, fontWeight: '800' },
  addFormRow: { flexDirection: 'row', gap: 6 },
  saveUserBtn: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveUserText: { fontSize: 11, fontWeight: '800' },
  profilesChipRow: { flexDirection: 'row', gap: 6 },
  profileChip: {
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  profileChipText: { fontSize: 11, fontWeight: '800' },
  navRow: { flexDirection: 'row', gap: 8 },
  navCardBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  navCardText: { fontSize: 11.5, fontWeight: '800' },
});
