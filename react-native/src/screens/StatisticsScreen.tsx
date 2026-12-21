import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Flame,
  RefreshCw,
  Target,
  Trophy,
} from 'lucide-react-native';
import { ThemedBackground } from '@/components/ThemedBackground';
import { RecitationProgressChart } from '@/components/RecitationProgressChart';
import { useTheme } from '@/theme/useTheme';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useFirestoreDailyStats } from '@/hooks/useFirestoreDailyStats';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useDialog } from '@/providers/DialogProvider';
import { getLocalDateKey } from '@/utils/notificationService';

const GOAL_PRESETS = [33, 100, 300, 500, 1000];

export function StatisticsScreen({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const {
    dhikrList,
    stats,
    settings,
    updateSettings,
  } = useTasbihStore();
  const {
    user,
    effectiveStats,
    isSyncing,
    isSigningIn,
    errorMessage,
    signInWithGoogle,
    syncStatsToFirestore,
  } = useFirestoreDailyStats({ localStats: stats });
  const { currentLanguage } = useLanguageStore();
  const { showToast } = useDialog();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';

  const todayKey = getLocalDateKey(new Date());
  const todayStats = useMemo(
    () =>
      effectiveStats.find((s) => s.date === todayKey) ?? {
        date: todayKey,
        count: 0,
        dhikrCompleted: 0,
      },
    [effectiveStats, todayKey]
  );

  const totalCount = useMemo(
    () => effectiveStats.reduce((sum, s) => sum + s.count, 0),
    [effectiveStats]
  );

  const totalCompleted = useMemo(
    () => effectiveStats.reduce((sum, s) => sum + s.dhikrCompleted, 0),
    [effectiveStats]
  );

  const streak = useMemo(() => {
    let count = 0;
    const cursor = new Date();
    const map = new Map(effectiveStats.map((s) => [s.date, s.count]));
    while (true) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, '0');
      const d = String(cursor.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${d}`;
      if ((map.get(key) ?? 0) > 0) {
        count += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return count;
  }, [effectiveStats]);

  const last7 = effectiveStats.slice(-7);
  const maxVal = Math.max(settings.dailyGoal || 33, ...last7.map((s) => s.count), 10);
  const todayPct = Math.min(
    100,
    Math.round((todayStats.count / Math.max(1, settings.dailyGoal)) * 100)
  );

  const handleManualSync = async () => {
    try {
      await syncStatsToFirestore();
      showToast(isArabic ? 'تمت المزامنة السحابية' : 'Cloud stats synced', 'success');
    } catch {
      showToast(isArabic ? 'تعذرت المزامنة الآن' : 'Could not sync right now', 'error');
    }
  };

  return (
    <ThemedBackground>
      <View style={[styles.topBar, { borderBottomColor: theme.border }]}>
        <Pressable onPress={onBack} style={{ padding: 5 }}>
          <ArrowRight size={19} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>
          {isArabic ? 'الإحصائيات والتقدم' : 'Statistics & Progress'}
        </Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Cloud Sync Banner */}
        <View
          style={[
            styles.syncCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={styles.syncLeft}>
            <Cloud size={15} color={theme.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.syncTitle, { color: theme.text }]} numberOfLines={1}>
                {user
                  ? user.displayName || user.email || (isArabic ? 'متصل بالسحابة' : 'Cloud Connected')
                  : isArabic
                    ? 'المزامنة السحابية للإحصائيات'
                    : 'Cloud Statistics Sync'}
              </Text>
              <Text style={[styles.syncSub, { color: theme.textSecondary }]} numberOfLines={2}>
                {errorMessage ||
                  (user
                    ? isArabic
                      ? 'يتم حفظ تسبيحاتك اليومية عبر جميع أجهزتك'
                      : 'Daily dhikr records sync across your devices'
                    : isArabic
                      ? 'سجّل بحساب جوجل لحفظ إحصائياتك في السحابة'
                      : 'Sign in with Google to back up your daily stats')}
              </Text>
            </View>
          </View>

          {user ? (
            <Pressable
              onPress={() => void handleManualSync()}
              disabled={isSyncing}
              style={[styles.syncBtn, { backgroundColor: theme.primaryLight }]}
            >
              {isSyncing ? (
                <ActivityIndicator size="small" color={theme.accent} />
              ) : (
                <RefreshCw size={13} color={theme.accent} />
              )}
            </Pressable>
          ) : (
            <Pressable
              onPress={() => void signInWithGoogle()}
              disabled={isSigningIn}
              style={[styles.signInBtn, { backgroundColor: theme.buttonBg }]}
            >
              {isSigningIn ? (
                <ActivityIndicator size="small" color={theme.buttonText} />
              ) : (
                <Text style={[styles.signInText, { color: theme.buttonText }]}>
                  {isArabic ? 'ربط جوجل' : 'Sign In'}
                </Text>
              )}
            </Pressable>
          )}
        </View>

        {/* 4 Summary Cards */}
        <View style={styles.gridRow}>
          <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Target size={16} color={theme.accent} />
            <Text style={[styles.statVal, { color: theme.text }]}>
              {todayStats.count.toLocaleString()}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              {isArabic ? `اليوم (${todayPct}٪)` : `Today (${todayPct}%)`}
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Trophy size={16} color={theme.accent} />
            <Text style={[styles.statVal, { color: theme.text }]}>
              {totalCount.toLocaleString()}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              {isArabic ? 'إجمالي التسبيحات' : 'Total Tasbih'}
            </Text>
          </View>
        </View>

        <View style={styles.gridRow}>
          <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Flame size={16} color="#F59E0B" />
            <Text style={[styles.statVal, { color: theme.text }]}>{streak}</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              {isArabic ? 'سلسلة الأيام' : 'Day Streak'}
            </Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <CheckCircle2 size={16} color="#2D8B6F" />
            <Text style={[styles.statVal, { color: theme.text }]}>{totalCompleted}</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              {isArabic ? 'ختمات مكتملة' : 'Completed Rounds'}
            </Text>
          </View>
        </View>

        {/* Quick Daily Goal Editor */}
        <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.goalHeader}>
            <Text style={[styles.chartTitle, { color: theme.text }]}>
              {isArabic ? 'الهدف اليومي للذكر' : 'Daily Dhikr Goal'}
            </Text>
            <Text style={[styles.goalVal, { color: theme.accent }]}>
              {todayStats.count} / {settings.dailyGoal}
            </Text>
          </View>

          <View style={[styles.goalTrack, { backgroundColor: theme.progressTrack }]}>
            <View
              style={[
                styles.goalFill,
                { width: `${todayPct}%`, backgroundColor: theme.accent },
              ]}
            />
          </View>

          <View style={styles.goalChipsRow}>
            {GOAL_PRESETS.map((val) => {
              const active = settings.dailyGoal === val;
              return (
                <Pressable
                  key={val}
                  onPress={() => updateSettings({ dailyGoal: val })}
                  style={[
                    styles.goalChip,
                    {
                      borderColor: active ? theme.accent : theme.border,
                      backgroundColor: active ? theme.primaryLight : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.goalChipText,
                      { color: active ? theme.accent : theme.textSecondary },
                    ]}
                  >
                    {val}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 7-Day Activity Bar Chart */}
        <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.chartTitle, { color: theme.text }]}>
            {isArabic ? 'النشاط اليومي (آخر ٧ أيام)' : 'Daily Activity (Last 7 Days)'}
          </Text>
          <View style={styles.barsRow}>
            {last7.length === 0 ? (
              <Text style={{ color: theme.textSecondary, fontSize: 13 }}>
                {isArabic ? 'ابدأ التسبيح لعرض التقدم اليومي' : 'Start dhikr to view daily chart'}
              </Text>
            ) : (
              last7.map((item) => {
                const h = Math.max(10, Math.round((item.count / maxVal) * 96));
                const metGoal = item.count >= settings.dailyGoal;
                return (
                  <View key={item.date} style={styles.barCol}>
                    <Text style={[styles.barNum, { color: metGoal ? '#2D8B6F' : theme.accent }]}>
                      {item.count}
                    </Text>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: h,
                          backgroundColor: metGoal ? '#2D8B6F' : theme.accent,
                        },
                      ]}
                    />
                    <Text style={[styles.barDate, { color: theme.textSecondary }]}>
                      {item.date.slice(5)}
                    </Text>
                  </View>
                );
              })
            )}
          </View>
        </View>

        {/* Detailed Recitation Progress Chart */}
        <RecitationProgressChart />

        {/* Per-Dhikr Breakdown */}
        <View style={[styles.chartCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.chartTitle, { color: theme.text, marginBottom: 12 }]}>
            {isArabic ? 'تقدم الأذكار الحالية' : 'Dhikr Breakdown'}
          </Text>
          <View style={{ gap: 12 }}>
            {dhikrList.map((dhikr) => {
              const pct = Math.min(
                100,
                Math.round((dhikr.count / Math.max(1, dhikr.targetCount)) * 100)
              );
              return (
                <View key={dhikr.id} style={styles.dhikrRow}>
                  <View style={styles.dhikrTop}>
                    <Text style={[styles.dhikrName, { color: theme.text }]} numberOfLines={1}>
                      {dhikr.arabicText}
                    </Text>
                    <Text style={[styles.dhikrCount, { color: theme.accent }]}>
                      {dhikr.count} / {dhikr.targetCount}
                    </Text>
                  </View>
                  <View style={[styles.dhikrTrack, { backgroundColor: theme.progressTrack }]}>
                    <View
                      style={[
                        styles.dhikrFill,
                        { width: `${pct}%`, backgroundColor: dhikr.color || theme.accent },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderBottomWidth: 1,
  },
  title: { fontSize: 14, fontWeight: '900' },
  content: { padding: 10, paddingBottom: 22, gap: 8 },
  syncCard: {
    borderRadius: 13,
    borderWidth: 1,
    padding: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  syncLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7 },
  syncTitle: { fontSize: 11, fontWeight: '800' },
  syncSub: { fontSize: 9.5, marginTop: 1 },
  syncBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  signInText: { fontSize: 10, fontWeight: '800' },
  gridRow: { flexDirection: 'row', gap: 6 },
  statCard: {
    flex: 1,
    padding: 9,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    gap: 3,
  },
  statVal: { fontSize: 17, fontWeight: '900' },
  statLabel: { fontSize: 9.5, fontWeight: '700', textAlign: 'center' },
  chartCard: { padding: 10, borderRadius: 13, borderWidth: 1 },
  chartTitle: { fontSize: 11.5, fontWeight: '800', marginBottom: 4 },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  goalVal: { fontSize: 11, fontWeight: '800' },
  goalTrack: { height: 5, borderRadius: 99, overflow: 'hidden', marginBottom: 8 },
  goalFill: { height: '100%', borderRadius: 99 },
  goalChipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  goalChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  goalChipText: { fontSize: 10, fontWeight: '800' },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: 110,
    paddingTop: 6,
  },
  barCol: { alignItems: 'center', gap: 2 },
  barNum: { fontSize: 8.5, fontWeight: '800' },
  barFill: { width: 15, borderRadius: 5 },
  barDate: { fontSize: 8.5 },
  dhikrRow: { gap: 3 },
  dhikrTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },
  dhikrName: { flex: 1, fontSize: 11, fontWeight: '700', textAlign: 'right' },
  dhikrCount: { fontSize: 10, fontWeight: '800' },
  dhikrTrack: { height: 4, borderRadius: 99, overflow: 'hidden' },
  dhikrFill: { height: '100%', borderRadius: 99 },
});
