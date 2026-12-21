import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkAndTriggerScheduledReminders,
  clearTodayReminderMarkers,
  getMsUntilNextLocalTime,
  getNextScheduledDelayMs,
  parseTimeToMinutes,
} from '@/utils/notificationService';

describe('Notification Scheduling & Precision', () => {
  beforeEach(() => {
    clearTodayReminderMarkers();
  });

  it('parses valid HH:MM times and rejects invalid values', () => {
    expect(parseTimeToMinutes('06:00')).toBe(360);
    expect(parseTimeToMinutes('18:30')).toBe(1110);
    expect(parseTimeToMinutes('00:00')).toBe(0);
    expect(parseTimeToMinutes('23:59')).toBe(1439);
    expect(parseTimeToMinutes('24:00')).toBeNull();
    expect(parseTimeToMinutes('12:75')).toBeNull();
    expect(parseTimeToMinutes('invalid')).toBeNull();
  });

  it('computes exact milliseconds until next local occurrence and rolls to tomorrow when passed', () => {
    const nowBefore = new Date(2026, 11, 7, 5, 59, 30, 0);
    const msBefore = getMsUntilNextLocalTime('06:00', nowBefore);
    expect(msBefore).toBe(30_050);

    const nowAfter = new Date(2026, 11, 7, 6, 1, 0, 0);
    const msAfter = getMsUntilNextLocalTime('06:00', nowAfter);
    expect(msAfter).toBe(23 * 60 * 60 * 1000 + 59 * 60 * 1000 + 50);

    const nextMs = getNextScheduledDelayMs(['06:00', '18:00'], new Date(2026, 11, 7, 17, 50, 0, 0));
    expect(nextMs).toBe(10 * 60 * 1000 + 50);
  });

  it('triggers morning and evening reminders once per day at exact scheduled time and re-arms after reset', () => {
    const onInAppReminder = vi.fn();

    // 05:59 -> before 06:00, should not trigger
    const firedEarly = checkAndTriggerScheduledReminders({
      notificationsEnabled: true,
      morningTime: '06:00',
      eveningTime: '18:00',
      title: 'سبّح',
      morningBody: 'أذكار الصباح',
      eveningBody: 'أذكار المساء',
      now: new Date(2026, 11, 7, 5, 59, 0),
      onInAppReminder,
    });
    expect(firedEarly).toBe(false);
    expect(onInAppReminder).not.toHaveBeenCalled();

    // 06:00 -> exact morning trigger
    const firedMorning = checkAndTriggerScheduledReminders({
      notificationsEnabled: true,
      morningTime: '06:00',
      eveningTime: '18:00',
      title: 'سبّح',
      morningBody: 'أذكار الصباح',
      eveningBody: 'أذكار المساء',
      now: new Date(2026, 11, 7, 6, 0, 0),
      onInAppReminder,
    });
    expect(firedMorning).toBe(true);
    expect(onInAppReminder).toHaveBeenCalledTimes(1);
    expect(onInAppReminder).toHaveBeenLastCalledWith('أذكار الصباح');

    // 06:05 same day -> should NOT duplicate
    const firedDuplicate = checkAndTriggerScheduledReminders({
      notificationsEnabled: true,
      morningTime: '06:00',
      eveningTime: '18:00',
      title: 'سبّح',
      morningBody: 'أذكار الصباح',
      eveningBody: 'أذكار المساء',
      now: new Date(2026, 11, 7, 6, 5, 0),
      onInAppReminder,
    });
    expect(firedDuplicate).toBe(false);
    expect(onInAppReminder).toHaveBeenCalledTimes(1);

    // 18:00 -> exact evening trigger
    const firedEvening = checkAndTriggerScheduledReminders({
      notificationsEnabled: true,
      morningTime: '06:00',
      eveningTime: '18:00',
      title: 'سبّح',
      morningBody: 'أذكار الصباح',
      eveningBody: 'أذكار المساء',
      now: new Date(2026, 11, 7, 18, 0, 0),
      onInAppReminder,
    });
    expect(firedEvening).toBe(true);
    expect(onInAppReminder).toHaveBeenCalledTimes(2);
    expect(onInAppReminder).toHaveBeenLastCalledWith('أذكار المساء');

    // Clearing morning marker allows re-trigger when user edits morning time
    clearTodayReminderMarkers('morning');
    const firedUpdated = checkAndTriggerScheduledReminders({
      notificationsEnabled: true,
      morningTime: '18:10',
      eveningTime: '18:00',
      title: 'سبّح',
      morningBody: 'أذكار الصباح',
      eveningBody: 'أذكار المساء',
      now: new Date(2026, 11, 7, 18, 10, 0),
      onInAppReminder,
    });
    expect(firedUpdated).toBe(true);
    expect(onInAppReminder).toHaveBeenCalledTimes(3);
  });

  it('does not trigger reminders when notificationsEnabled is false', () => {
    const onInAppReminder = vi.fn();
    const fired = checkAndTriggerScheduledReminders({
      notificationsEnabled: false,
      morningTime: '06:00',
      eveningTime: '18:00',
      title: 'سبّح',
      morningBody: 'أذكار الصباح',
      eveningBody: 'أذكار المساء',
      now: new Date(2026, 11, 7, 6, 0, 0),
      onInAppReminder,
    });
    expect(fired).toBe(false);
    expect(onInAppReminder).not.toHaveBeenCalled();
  });
});
