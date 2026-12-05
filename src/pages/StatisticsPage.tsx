import { useMemo } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Flame,
  Loader2,
  LogIn,
  RefreshCw,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { UnifiedHeader } from '@/components/UnifiedHeader';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useFirestoreDailyStats } from '@/hooks/useFirestoreDailyStats';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useDialog } from '@/hooks/useDialog';
import { useTheme } from '@/theme/useTheme';
import { getLocalDateKey } from '@/utils/notificationService';

interface StatisticsPageProps {
  onBack: () => void;
}

interface DayChartPoint {
  date: string;
  label: string;
  fullDateLabel: string;
  count: number;
  completed: number;
}

export function StatisticsPage({ onBack }: StatisticsPageProps) {
  const {
    dhikrList,
    stats,
    settings,
    getTodayStats,
    getTotalCount,
    getStreak,
    resetAllStats,
  } = useTasbihStore();
  const { t, currentLanguage } = useLanguageStore();
  const { showToast, showConfirm } = useDialog();
  const theme = useTheme();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';

  const {
    user,
    authReady,
    effectiveStats,
    hasSnapshotLoaded,
    isLoading,
    isSyncing,
    isSigningIn,
    errorMessage,
    signInWithGoogle,
    syncStatsToFirestore,
    clearRemoteDailyStats,
  } = useFirestoreDailyStats({
    localStats: stats,
    autoSync: true,
  });

  const todayStats = getTodayStats();
  const totalCount = getTotalCount();
  const streak = getStreak();
  const goal = settings.dailyGoal || 100;
  const goalPct = Math.min(100, Math.round((todayStats.count / goal) * 100));

  const dateLocale =
    currentLanguage === 'ar'
      ? 'ar-SA'
      : currentLanguage === 'ur'
        ? 'ur-PK'
        : currentLanguage === 'fr'
          ? 'fr-FR'
          : 'en-US';

  // Pull live Firestore records (merged seamlessly with any pending local taps)
  const chartSourceStats = effectiveStats;

  const last7Days = useMemo<DayChartPoint[]>(() => {
    const mapByDate = new Map(chartSourceStats.map((s) => [s.date, s]));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const iso = getLocalDateKey(d);
      const found = mapByDate.get(iso);
      return {
        date: iso,
        label: d.toLocaleDateString(dateLocale, { weekday: 'short' }),
        fullDateLabel: d.toLocaleDateString(dateLocale, {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
        }),
        count: found?.count ?? 0,
        completed: found?.dhikrCompleted ?? 0,
      };
    });
  }, [chartSourceStats, dateLocale]);

  const weekSummary = useMemo(() => {
    const weekTotal = last7Days.reduce((acc, day) => acc + day.count, 0);
    const weekAverage = Math.round(weekTotal / 7);
    const peakDay = last7Days.reduce<DayChartPoint>(
      (best, cur) => (cur.count > best.count ? cur : best),
      last7Days[0]
    );
    return { weekTotal, weekAverage, peakDay };
  }, [last7Days]);

  const handleResetStats = () => {
    showConfirm({
      title: t('resetStats') || 'تصفير الإحصائيات',
      message: t('resetStatsConfirm') || 'هل تريد مسح سجل الإحصائيات اليومية؟',
      confirmText: t('reset') || 'تصفير',
      cancelText: t('cancel') || 'إلغاء',
      destructive: true,
      onConfirm: () => {
        resetAllStats();
        if (user) {
          void clearRemoteDailyStats().catch(() => {});
        }
        showToast(t('statsResetSuccess') || 'تم تصفير الإحصائيات', 'success');
      },
    });
  };

  const handleManualSync = () => {
    void syncStatsToFirestore(stats)
      .then(() => {
        showToast(
          isArabic ? 'تمت مزامنة السجل اليومي مع Firestore' : 'Daily stats synced with Firestore',
          'success'
        );
      })
      .catch(() => {
        showToast(
          isArabic ? 'تعذر المزامنة مع Firestore حالياً' : 'Unable to sync with Firestore right now',
          'error'
        );
      });
  };

  const handleSignInClick = () => {
    void signInWithGoogle().catch(() => {
      showToast(isArabic ? 'تعذر تسجيل الدخول عبر Google' : 'Google sign-in failed', 'error');
    });
  };

  const goalFillColor = theme.isGolden ? '#F5C451' : '#2D8B6F';
  const trendStrokeColor = theme.isGolden
    ? '#F5C451'
    : theme.isDarkLike
      ? '#D4A853'
      : '#2D8B6F';
  const gridStrokeColor = theme.isDarkLike
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(27, 67, 50, 0.09)';

  return (
    <div className="flex-1 flex flex-col pb-12">
      <UnifiedHeader
        title={t('statistics') || 'الإحصائيات'}
        subtitle={t('dailyStats') || 'متابعة وردك اليومي وإنجازاتك'}
        onBack={onBack}
        rightAction={
          <button
            type="button"
            onClick={handleResetStats}
            className="w-11 h-11 rounded-2xl border bg-red-500/10 border-red-500/20 text-red-500 flex items-center justify-center cursor-pointer transition-transform active:scale-95"
            aria-label={t('resetStats') || 'تصفير الإحصائيات'}
          >
            <RotateCcw size={18} />
          </button>
        }
      />

      <main className="w-full max-w-[1040px] mx-auto px-4 flex-1 flex flex-col gap-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Daily Goal Card */}
            <section
              className="rounded-[24px] border p-5 surface-card"
              style={{
                backgroundColor: theme.card,
                borderColor: theme.border,
                color: theme.text,
              }}
            >
              <div className="flex items-center justify-between mb-3.5">
                <div>
                  <p className="text-xs font-bold" style={{ color: theme.textSecondary }}>
                    {t('dailyGoal') || 'الهدف اليومي'}
                  </p>
                  <p className="text-3xl font-extrabold mt-0.5 tabular-nums tracking-tight">
                    {todayStats.count}
                    <span className="text-base font-bold opacity-55 ms-1.5">/ {goal}</span>
                  </p>
                </div>
                <div
                  className="w-13 h-13 rounded-2xl flex items-center justify-center font-extrabold text-sm tabular-nums"
                  style={{
                    backgroundColor: theme.primaryLight,
                    color: theme.isGolden ? theme.accent : theme.text,
                    border: theme.isGolden ? `1px solid ${theme.border}` : undefined,
                  }}
                >
                  {goalPct}%
                </div>
              </div>
              <div
                className="w-full h-2.5 rounded-full overflow-hidden"
                style={{ backgroundColor: theme.progressTrack }}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${goalPct}%`, backgroundColor: goalFillColor }}
                />
              </div>
            </section>

            {/* 4 Summary KPI Tiles */}
            <section className="grid grid-cols-2 gap-3">
              <div
                className="rounded-2xl border p-4 surface-card"
                style={{ backgroundColor: theme.card, borderColor: theme.border, color: theme.text }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center mb-3"
                  style={{
                    backgroundColor: theme.isGolden ? 'rgba(245, 196, 81, 0.14)' : 'rgba(45, 139, 111, 0.12)',
                    color: theme.isGolden ? theme.accent : '#2D8B6F',
                  }}
                >
                  <TrendingUp size={18} />
                </div>
                <p className="text-2xl font-extrabold tabular-nums">{todayStats.count}</p>
                <p className="text-xs font-semibold mt-0.5" style={{ color: theme.textSecondary }}>
                  {t('today') || 'اليوم'}
                </p>
              </div>

              <div
                className="rounded-2xl border p-4 surface-card"
                style={{ backgroundColor: theme.card, borderColor: theme.border, color: theme.text }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center mb-3"
                  style={{
                    backgroundColor: 'rgba(212, 168, 83, 0.14)',
                    color: theme.accent,
                  }}
                >
                  <Award size={18} />
                </div>
                <p className="text-2xl font-extrabold tabular-nums">{totalCount}</p>
                <p className="text-xs font-semibold mt-0.5" style={{ color: theme.textSecondary }}>
                  {t('totalDhikr') || 'الإجمالي'}
                </p>
              </div>

              <div
                className="rounded-2xl border p-4 surface-card"
                style={{ backgroundColor: theme.card, borderColor: theme.border, color: theme.text }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center mb-3"
                  style={{
                    backgroundColor: 'rgba(217, 119, 6, 0.14)',
                    color: theme.isGolden ? '#FFD166' : '#D97706',
                  }}
                >
                  <Flame size={18} />
                </div>
                <p className="text-2xl font-extrabold tabular-nums">{streak}</p>
                <p className="text-xs font-semibold mt-0.5" style={{ color: theme.textSecondary }}>
                  {t('streakDays') || 'أيام متتالية'}
                </p>
              </div>

              <div
                className="rounded-2xl border p-4 surface-card"
                style={{ backgroundColor: theme.card, borderColor: theme.border, color: theme.text }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center mb-3"
                  style={{
                    backgroundColor: theme.isGolden ? 'rgba(245, 196, 81, 0.14)' : 'rgba(55, 119, 168, 0.12)',
                    color: theme.isGolden ? theme.accent : '#3777A8',
                  }}
                >
                  <CheckCircle2 size={18} />
                </div>
                <p className="text-2xl font-extrabold tabular-nums">{todayStats.dhikrCompleted}</p>
                <p className="text-xs font-semibold mt-0.5" style={{ color: theme.textSecondary }}>
                  {t('completed') || 'مكتمل'}
                </p>
              </div>
            </section>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Last 7 Days Recharts Trend Line Chart (Firestore Synced) */}
            <section
              className="rounded-[24px] border p-5 surface-card"
              style={{ backgroundColor: theme.card, borderColor: theme.border, color: theme.text }}
            >
              <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold flex items-center gap-2">
                    <Calendar size={17} style={{ color: theme.accent }} />
                    <span>{t('dailyProgress') || 'منحنى نشاط آخر 7 أيام'}</span>
                  </h3>
                  <p
                    className="text-xs mt-1 tabular-nums flex items-center gap-1.5 flex-wrap"
                    style={{ color: theme.textSecondary }}
                  >
                    <span>
                      {user
                        ? isArabic
                          ? 'مزامنة مباشرة من Firestore'
                          : 'Live from Firestore'
                        : isArabic
                          ? 'سجل محلي · سجّل الدخول للمزامنة السحابية'
                          : 'Local history · Sign in for Firestore sync'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {isArabic ? `الهدف ${goal}` : `Goal ${goal}`}
                    </span>
                  </p>
                </div>

                {authReady &&
                  (user ? (
                    <button
                      type="button"
                      onClick={handleManualSync}
                      disabled={isSyncing}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-85 disabled:opacity-50 whitespace-nowrap shrink-0"
                      style={{
                        backgroundColor: theme.cardElevated,
                        borderColor: theme.border,
                        color: theme.text,
                      }}
                    >
                      <RefreshCw size={14} className={isSyncing ? 'animate-spin' : undefined} />
                      <span>{isArabic ? 'مزامنة' : 'Sync'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSignInClick}
                      disabled={isSigningIn}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
                      style={{
                        backgroundColor: theme.buttonBg,
                        color: theme.buttonText,
                      }}
                    >
                      {isSigningIn ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <LogIn size={14} />
                      )}
                      <span>{isArabic ? 'ربط Firestore' : 'Sync with Google'}</span>
                    </button>
                  ))}
              </div>

              {errorMessage && (
                <div
                  className="mb-3 px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs"
                  style={{ borderColor: theme.border, color: '#EF4444' }}
                >
                  <span className="font-bold">{errorMessage}</span>
                  <button
                    type="button"
                    onClick={handleManualSync}
                    className="font-extrabold underline cursor-pointer shrink-0"
                  >
                    {isArabic ? 'إعادة المحاولة' : 'Retry'}
                  </button>
                </div>
              )}

              {user && isLoading && !hasSnapshotLoaded ? (
                <div className="h-56 w-full flex flex-col items-center justify-center gap-2">
                  <Loader2 size={24} className="animate-spin" style={{ color: theme.accent }} />
                  <p className="text-xs font-semibold" style={{ color: theme.textSecondary }}>
                    {isArabic ? 'جارٍ جلب بيانات آخر 7 أيام من Firestore...' : 'Loading 7-day trend from Firestore...'}
                  </p>
                </div>
              ) : (
                <div dir="ltr" className="w-full h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={last7Days}
                      margin={{ top: 10, right: 12, left: -12, bottom: 2 }}
                    >
                      <defs>
                        <linearGradient id="tasbihTrendFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={trendStrokeColor} stopOpacity={0.34} />
                          <stop offset="95%" stopColor={trendStrokeColor} stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke={gridStrokeColor}
                      />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{
                          fill: theme.textSecondary,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                        dy={6}
                      />
                      <YAxis
                        allowDecimals={false}
                        axisLine={false}
                        tickLine={false}
                        width={42}
                        tick={{
                          fill: theme.textSecondary,
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      />
                      <ReferenceLine
                        y={goal}
                        stroke={theme.accent}
                        strokeDasharray="4 4"
                        strokeOpacity={0.55}
                      />
                      <Tooltip
                        cursor={{
                          stroke: trendStrokeColor,
                          strokeWidth: 1,
                          strokeDasharray: '3 3',
                        }}
                        content={({ active, payload }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const item = payload[0].payload as DayChartPoint;
                          return (
                            <div
                              dir={isArabic ? 'rtl' : 'ltr'}
                              className="rounded-xl border px-3 py-2 shadow-lg text-xs space-y-0.5"
                              style={{
                                backgroundColor: theme.cardElevated,
                                borderColor: theme.border,
                                color: theme.text,
                              }}
                            >
                              <p className="font-extrabold">{item.fullDateLabel}</p>
                              <p className="tabular-nums font-bold" style={{ color: trendStrokeColor }}>
                                {item.count.toLocaleString('en-US')}{' '}
                                {isArabic ? 'تسبيحة' : 'tasbih'}
                              </p>
                              {item.completed > 0 && (
                                <p className="tabular-nums" style={{ color: theme.textSecondary }}>
                                  {isArabic
                                    ? `أهداف مكتملة: ${item.completed}`
                                    : `Completed targets: ${item.completed}`}
                                </p>
                              )}
                            </div>
                          );
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="count"
                        stroke={trendStrokeColor}
                        strokeWidth={2.75}
                        fill="url(#tasbihTrendFill)"
                        dot={{
                          r: 4,
                          fill: theme.card,
                          stroke: trendStrokeColor,
                          strokeWidth: 2,
                        }}
                        activeDot={{
                          r: 6,
                          fill: trendStrokeColor,
                          stroke: theme.card,
                          strokeWidth: 2,
                        }}
                        isAnimationActive={settings.animationsEnabled}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* 7-day quantitative summary separated by hairline divider */}
              <div
                className="mt-4 pt-3.5 border-t grid grid-cols-3 gap-3 text-center"
                style={{ borderColor: theme.border }}
              >
                <div>
                  <p className="text-base font-extrabold tabular-nums">
                    {weekSummary.weekTotal.toLocaleString('en-US')}
                  </p>
                  <p className="text-[11px] font-semibold" style={{ color: theme.textSecondary }}>
                    {isArabic ? 'مجموع 7 أيام' : '7-Day Total'}
                  </p>
                </div>
                <div>
                  <p className="text-base font-extrabold tabular-nums">
                    {weekSummary.weekAverage.toLocaleString('en-US')}
                  </p>
                  <p className="text-[11px] font-semibold" style={{ color: theme.textSecondary }}>
                    {isArabic ? 'المتوسط اليومي' : 'Daily Avg'}
                  </p>
                </div>
                <div>
                  <p className="text-base font-extrabold tabular-nums" style={{ color: theme.accent }}>
                    {weekSummary.peakDay ? weekSummary.peakDay.count.toLocaleString('en-US') : 0}
                  </p>
                  <p className="text-[11px] font-semibold truncate" style={{ color: theme.textSecondary }}>
                    {isArabic
                      ? `أعلى يوم (${weekSummary.peakDay?.label ?? ''})`
                      : `Peak (${weekSummary.peakDay?.label ?? ''})`}
                  </p>
                </div>
              </div>
            </section>

            {/* Dhikr Breakdown — sleek hairline rows inside single card */}
            <section
              className="rounded-[24px] border p-5 surface-card"
              style={{ backgroundColor: theme.card, borderColor: theme.border, color: theme.text }}
            >
              <h3 className="text-sm font-extrabold mb-3">{t('dhikrDetails') || 'تفاصيل الأذكار'}</h3>
              <div className="divide-y" style={{ borderColor: theme.border }}>
                {dhikrList.map((d) => {
                  const pct =
                    d.targetCount > 0 ? Math.min(100, Math.round((d.count / d.targetCount) * 100)) : 0;
                  return (
                    <div
                      key={d.id}
                      className="py-3 first:pt-1 last:pb-1"
                      style={{ borderColor: theme.border }}
                    >
                      <div className="flex items-center justify-between text-xs font-bold mb-2">
                        <span className="font-quran text-base font-bold">{d.arabicText}</span>
                        <span
                          className="tabular-nums"
                          style={{ color: theme.isGolden ? theme.accent : theme.text }}
                        >
                          {d.count} / {d.targetCount}
                        </span>
                      </div>
                      <div
                        className="w-full h-1.5 rounded-full overflow-hidden"
                        style={{ backgroundColor: theme.progressTrack }}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: theme.isGolden ? '#F5C451' : d.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
