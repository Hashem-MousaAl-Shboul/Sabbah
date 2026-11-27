import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_DHIKR_LIST } from '@/constants/dhikr';
import { resetObservabilityForTests, getObservabilityHealth } from '@/utils/observability';
import {
  MAX_ROLLBACK_SNAPSHOTS,
  ROLLBACK_SNAPSHOTS_KEY,
  captureRollbackSnapshot,
  getLatestRollbackSnapshot,
  listRollbackSnapshots,
  loadJsonWithRollback,
  popLatestRollbackSnapshot,
  sanitizeDailyStats,
  sanitizeDhikrList,
  sanitizeSettingsPartial,
} from '@/utils/rollback';

describe('State Snapshot & Rollback Engine', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetObservabilityForTests();
  });

  it('captures and pops snapshots in LIFO order while enforcing max retention', () => {
    for (let i = 1; i <= MAX_ROLLBACK_SNAPSHOTS + 2; i++) {
      captureRollbackSnapshot({
        reason: 'manual',
        dhikrList: [{ ...DEFAULT_DHIKR_LIST[0], count: i }],
        activeDhikrIndex: 0,
        settings: { dailyGoal: i * 10 },
        stats: [{ date: '2026-11-26', count: i, dhikrCompleted: 1 }],
      });
    }

    const list = listRollbackSnapshots();
    expect(list).toHaveLength(MAX_ROLLBACK_SNAPSHOTS);
    expect(list[0].dhikrList[0].count).toBe(MAX_ROLLBACK_SNAPSHOTS + 2);

    const popped = popLatestRollbackSnapshot();
    expect(popped?.dhikrList[0].count).toBe(MAX_ROLLBACK_SNAPSHOTS + 2);
    expect(listRollbackSnapshots()).toHaveLength(MAX_ROLLBACK_SNAPSHOTS - 1);
    expect(getObservabilityHealth().rollbackCount).toBe(MAX_ROLLBACK_SNAPSHOTS + 3);
  });

  it('automatically rolls back corrupted storage to the latest valid snapshot', () => {
    captureRollbackSnapshot({
      reason: 'pre_reset_all',
      dhikrList: [{ ...DEFAULT_DHIKR_LIST[0], count: 99 }],
      activeDhikrIndex: 0,
      settings: { theme: 'golden' },
      stats: [{ date: '2026-11-26', count: 99, dhikrCompleted: 3 }],
    });

    window.localStorage.setItem('tasbih_dhikr_list', '{corrupted-json');

    const recovered = loadJsonWithRollback(
      'tasbih_dhikr_list',
      sanitizeDhikrList,
      (snap) => snap.dhikrList,
      DEFAULT_DHIKR_LIST
    );

    expect(recovered.rolledBack).toBe(true);
    expect(recovered.value[0].count).toBe(99);
    expect(getLatestRollbackSnapshot()?.reason).toBe('pre_reset_all');
  });

  it('sanitizes untrusted backup dhikr, stats, and settings payloads', () => {
    const cleanDhikr = sanitizeDhikrList([
      { id: 'd1', arabicText: 'سبحان الله', targetCount: -10, count: 9999999 },
      { id: '', arabicText: 'invalid' },
    ]);
    expect(cleanDhikr).toHaveLength(1);
    expect(cleanDhikr?.[0].targetCount).toBe(1);
    expect(cleanDhikr?.[0].count).toBe(100_000);

    const cleanStats = sanitizeDailyStats([
      { date: '2026-11-26', count: 50, dhikrCompleted: 2 },
      { date: '2026-11-26', count: 120, dhikrCompleted: 1 },
      { date: 'bad-date', count: 100, dhikrCompleted: 1 },
    ]);
    expect(cleanStats).toEqual([{ date: '2026-11-26', count: 120, dhikrCompleted: 2 }]);

    const cleanSettings = sanitizeSettingsPartial({
      theme: 'golden',
      dailyGoal: 500000,
      ttsSpeed: 10,
      morningReminderTime: 'invalid',
      sound: false,
    });
    expect(cleanSettings).toEqual({
      theme: 'golden',
      dailyGoal: 100_000,
      ttsSpeed: 2.0,
      sound: false,
    });
  });

  it('handles corrupted snapshot storage gracefully', () => {
    window.localStorage.setItem(ROLLBACK_SNAPSHOTS_KEY, 'not-json');
    expect(listRollbackSnapshots()).toEqual([]);
    expect(getLatestRollbackSnapshot()).toBeNull();
  });
});
