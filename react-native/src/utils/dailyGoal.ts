export interface DailyGoalMetrics {
  safeToday: number;
  safeGoal: number;
  ratio: number;
  percentage: number;
  remaining: number;
  isCompleted: boolean;
}

export const DAILY_GOAL_PRESETS = [33, 99, 100, 300, 500, 1000] as const;
export const RING_DAILY_GOAL_PRESETS = [33, 100, 300, 500, 1000] as const;
export const PROFILE_DAILY_GOAL_PRESETS = [33, 99, 100, 300, 1000] as const;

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
