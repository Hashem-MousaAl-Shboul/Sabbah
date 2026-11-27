import { describe, expect, it } from 'vitest';
import { computeDailyGoalMetrics } from '@/components/DailyGoalProgressRing';

describe('Daily Goal Circular Progress Ring Metrics', () => {
  it('computes partial progress ratio, percentage, and remaining count accurately', () => {
    const metrics = computeDailyGoalMetrics(45, 100);
    expect(metrics).toEqual({
      safeToday: 45,
      safeGoal: 100,
      ratio: 0.45,
      percentage: 45,
      remaining: 55,
      isCompleted: false,
    });
  });

  it('caps ratio and percentage at 100% when exceeding daily target', () => {
    const metrics = computeDailyGoalMetrics(250, 100);
    expect(metrics).toEqual({
      safeToday: 250,
      safeGoal: 100,
      ratio: 1,
      percentage: 100,
      remaining: 0,
      isCompleted: true,
    });
  });

  it('sanitizes invalid or out-of-bounds inputs safely', () => {
    const metrics = computeDailyGoalMetrics(-10, 0);
    expect(metrics).toEqual({
      safeToday: 0,
      safeGoal: 100,
      ratio: 0,
      percentage: 0,
      remaining: 100,
      isCompleted: false,
    });
  });
});
