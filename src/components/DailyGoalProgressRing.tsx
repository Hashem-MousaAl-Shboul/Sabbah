import React, { memo, useId, useState } from 'react';
import { Check, Target, X } from 'lucide-react';
import { useTheme } from '@/theme/ThemeProvider';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { hapticService } from '@/utils/hapticService';

export interface DailyGoalMetrics {
  safeToday: number;
  safeGoal: number;
  ratio: number;
  percentage: number;
  remaining: number;
  isCompleted: boolean;
}

export function computeDailyGoalMetrics(
  todayCount: number,
  dailyGoal: number
): DailyGoalMetrics {
  const safeGoal =
    Number.isFinite(dailyGoal) && dailyGoal > 0
      ? Math.max(1, Math.min(100_000, Math.round(dailyGoal)))
      : 100;
  const safeToday =
    Number.isFinite(todayCount) && todayCount > 0 ? Math.round(todayCount) : 0;
  const ratio = Math.min(1, safeToday / safeGoal);
  const percentage = Math.min(100, Math.round(ratio * 100));
  const remaining = Math.max(0, safeGoal - safeToday);
  return {
    safeToday,
    safeGoal,
    ratio,
    percentage,
    remaining,
    isCompleted: safeToday >= safeGoal,
  };
}

const DAILY_GOAL_PRESETS = [33, 100, 300, 500, 1000] as const;

interface DailyGoalProgressRingProps {
  todayCount: number;
  dailyGoal: number;
  vibrationEnabled: boolean;
  onUpdateDailyGoal: (nextGoal: number) => void;
  onOpenStatistics: () => void;
}

export const DailyGoalProgressRing = memo(function DailyGoalProgressRing({
  todayCount,
  dailyGoal,
  vibrationEnabled,
  onUpdateDailyGoal,
  onOpenStatistics,
}: DailyGoalProgressRingProps) {
  const theme = useTheme();
  const { t, currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const isGolden = theme.isGolden;
  const isDark = theme.mode === 'dark';
  const gradId = useId();

  const [showGoalModal, setShowGoalModal] = useState(false);
  const [draftGoal, setDraftGoal] = useState<number>(dailyGoal || 100);

  const metrics = computeDailyGoalMetrics(todayCount, dailyGoal);

  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - metrics.ratio);

  const surfaceStyle: React.CSSProperties = isGolden
    ? {
        backgroundColor: 'rgba(18, 15, 8, 0.78)',
        borderColor: metrics.isCompleted
          ? 'rgba(255, 209, 102, 0.72)'
          : 'rgba(245, 196, 81, 0.36)',
        color: '#FFF7DF',
      }
    : isDark
      ? {
          backgroundColor: 'rgba(23, 28, 41, 0.82)',
          borderColor: metrics.isCompleted
            ? 'rgba(56, 178, 139, 0.55)'
            : 'rgba(212, 168, 83, 0.28)',
          color: '#FFFFFF',
        }
      : {
          backgroundColor: 'rgba(255, 250, 244, 0.8)',
          borderColor: metrics.isCompleted
            ? 'rgba(45, 139, 111, 0.48)'
            : 'rgba(130, 88, 58, 0.24)',
          color: '#341D13',
        };

  const trackStroke = isGolden
    ? 'rgba(245, 196, 81, 0.2)'
    : isDark
      ? 'rgba(212, 168, 83, 0.18)'
      : 'rgba(185, 87, 41, 0.14)';

  const ringStartColor = metrics.isCompleted
    ? isGolden
      ? '#FFD166'
      : '#38B28B'
    : isGolden
      ? '#F5C451'
      : isDark
        ? '#D4A853'
        : '#B95729';

  const ringEndColor = metrics.isCompleted
    ? isGolden
      ? '#FFE79E'
      : '#2D8B6F'
    : isGolden
      ? '#FFD166'
      : isDark
        ? '#F5C451'
        : '#D4A853';

  const accentColor = metrics.isCompleted
    ? isGolden
      ? '#FFD166'
      : '#2D8B6F'
    : isGolden
      ? '#F5C451'
      : isDark
        ? '#D4A853'
        : '#B95729';

  const mutedColor = isGolden
    ? 'rgba(255, 247, 223, 0.72)'
    : isDark
      ? 'rgba(255, 255, 255, 0.68)'
      : 'rgba(52, 29, 19, 0.68)';

  const dailyGoalLabel = t('dailyGoal') || (isArabic ? 'الهدف اليومي' : 'Daily Goal');
  const numberLocale = isArabic ? 'ar-SA' : 'en-US';

  const handleOpenGoalEditor = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (vibrationEnabled) hapticService.trigger('select');
    setDraftGoal(metrics.safeGoal);
    setShowGoalModal(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const clamped = Math.max(1, Math.min(100_000, Math.round(draftGoal || 100)));
    if (vibrationEnabled) hapticService.trigger('complete');
    onUpdateDailyGoal(clamped);
    setShowGoalModal(false);
  };

  return (
    <>
      <div className="w-full max-w-[500px] mx-auto px-4 pt-1 relative z-20">
        <div
          className="rounded-2xl border backdrop-blur-xl px-3 py-2 flex items-center justify-between gap-3 surface-card transition-colors duration-200"
          style={surfaceStyle}
        >
          <button
            type="button"
            onClick={onOpenStatistics}
            className="flex items-center gap-3 flex-1 min-w-0 text-start cursor-pointer group"
            aria-label={`${dailyGoalLabel}: ${metrics.safeToday} / ${metrics.safeGoal} (${metrics.percentage}%)`}
          >
            {/* Circular Progress Ring Visualizer */}
            <div
              role="progressbar"
              aria-valuenow={metrics.percentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={dailyGoalLabel}
              className="relative w-12 h-12 shrink-0 flex items-center justify-center"
            >
              <svg
                width={48}
                height={48}
                viewBox="0 0 56 56"
                className="-rotate-90"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={ringStartColor} />
                    <stop offset="100%" stopColor={ringEndColor} />
                  </linearGradient>
                </defs>
                <circle
                  cx={28}
                  cy={28}
                  r={radius}
                  fill="none"
                  stroke={trackStroke}
                  strokeWidth={4.5}
                />
                <circle
                  cx={28}
                  cy={28}
                  r={radius}
                  fill="none"
                  stroke={`url(#${gradId})`}
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-300 ease-out"
                />
              </svg>
              <span
                className="absolute inset-0 flex items-center justify-center text-[11px] font-extrabold tabular-nums"
                style={{ color: accentColor }}
              >
                {metrics.percentage}%
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold truncate">{dailyGoalLabel}</span>
                {metrics.isCompleted && (
                  <span
                    className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shrink-0"
                    style={{
                      backgroundColor: isGolden
                        ? 'rgba(255, 209, 102, 0.18)'
                        : 'rgba(45, 139, 111, 0.18)',
                      color: accentColor,
                    }}
                  >
                    <Check size={10} strokeWidth={3} />
                    <span>{isArabic ? 'مكتمل' : 'Done'}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-bold tabular-nums mt-0.5">
                <span style={{ color: accentColor }}>
                  {metrics.safeToday.toLocaleString(numberLocale)}
                </span>
                <span style={{ color: mutedColor }}>
                  / {metrics.safeGoal.toLocaleString(numberLocale)}
                </span>
                <span style={{ color: mutedColor }} aria-hidden="true">
                  ·
                </span>
                <span className="truncate" style={{ color: mutedColor }}>
                  {metrics.isCompleted
                    ? isArabic
                      ? 'تقبل الله طاعتكم'
                      : 'Target reached'
                    : isArabic
                      ? `متبقي ${metrics.remaining.toLocaleString(numberLocale)}`
                      : `${metrics.remaining.toLocaleString(numberLocale)} left`}
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={handleOpenGoalEditor}
            className="min-h-[38px] px-2.5 rounded-xl border text-[11px] font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer transition-transform active:scale-95"
            style={{
              borderColor: isGolden
                ? 'rgba(245, 196, 81, 0.35)'
                : isDark
                  ? 'rgba(212, 168, 83, 0.25)'
                  : 'rgba(130, 88, 58, 0.22)',
              color: accentColor,
              backgroundColor: isGolden
                ? 'rgba(245, 196, 81, 0.1)'
                : isDark
                  ? 'rgba(212, 168, 83, 0.1)'
                  : 'rgba(185, 87, 41, 0.08)',
            }}
            aria-label={isArabic ? 'تعديل الهدف اليومي' : 'Edit daily goal'}
            title={isArabic ? 'تعديل الهدف اليومي' : 'Edit daily goal'}
          >
            <Target size={13} strokeWidth={2.3} />
            <span>{isArabic ? 'الهدف' : 'Goal'}</span>
          </button>
        </div>
      </div>

      {/* Daily Goal Quick Editor Modal */}
      {showGoalModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowGoalModal(false)}
        >
          <form
            onSubmit={handleSaveGoal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl border"
            style={{
              backgroundColor: theme.card,
              color: theme.text,
              borderColor: theme.border,
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Target size={18} style={{ color: theme.accent }} />
                <span>{isArabic ? 'تحديد الهدف اليومي للتسبيح' : 'Set Daily Tasbih Target'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowGoalModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                aria-label={t('cancel') || 'إلغاء'}
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1.5 mb-3">
              {DAILY_GOAL_PRESETS.map((preset) => {
                const active = draftGoal === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setDraftGoal(preset);
                      if (vibrationEnabled) hapticService.trigger('select');
                    }}
                    className="min-h-[38px] rounded-xl border text-xs font-extrabold tabular-nums cursor-pointer transition-colors"
                    style={
                      active
                        ? {
                            backgroundColor: theme.accent,
                            borderColor: theme.accent,
                            color: isGolden ? '#0B0A07' : '#173B2D',
                          }
                        : {
                            borderColor: theme.border,
                            color: theme.text,
                          }
                    }
                  >
                    {preset}
                  </button>
                );
              })}
            </div>

            <label className="block mb-4">
              <span className="block text-xs font-bold mb-1.5" style={{ color: theme.textSecondary }}>
                {isArabic ? 'هدف مخصص (١ – ١٠٠,٠٠٠)' : 'Custom target (1 - 100,000)'}
              </span>
              <input
                type="number"
                min={1}
                max={100000}
                value={draftGoal}
                onChange={(e) => setDraftGoal(Number(e.target.value) || 100)}
                className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm font-bold tabular-nums focus:outline-none"
                style={{ borderColor: theme.border, color: theme.text }}
              />
            </label>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowGoalModal(false)}
                className="flex-1 py-2.5 rounded-xl border text-sm font-bold cursor-pointer"
                style={{ borderColor: theme.border, color: theme.text }}
              >
                {t('cancel') || 'إلغاء'}
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition-opacity cursor-pointer"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
              >
                {t('save') || 'حفظ'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
});
