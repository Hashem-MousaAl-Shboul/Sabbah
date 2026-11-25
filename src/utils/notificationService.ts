import { storage } from '@/utils/storage';

export type BrowserNotificationPermission =
  | NotificationPermission
  | 'unsupported';

const REMINDER_STORAGE_KEYS = {
  LAST_MORNING: 'tasbih_last_morning_notif',
  LAST_EVENING: 'tasbih_last_evening_notif',
  LAST_DAILY_TASBIH: 'tasbih_last_daily_tasbih_notif',
} as const;

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getNotificationPermission(): BrowserNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    if (Notification.permission === 'granted' || Notification.permission === 'denied') {
      return Notification.permission;
    }
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

export function clearTodayReminderMarkers(
  type?: 'morning' | 'evening' | 'dailyTasbih'
): void {
  if (!type || type === 'morning') {
    storage.removeItem(REMINDER_STORAGE_KEYS.LAST_MORNING);
  }
  if (!type || type === 'evening') {
    storage.removeItem(REMINDER_STORAGE_KEYS.LAST_EVENING);
  }
  if (!type || type === 'dailyTasbih') {
    storage.removeItem(REMINDER_STORAGE_KEYS.LAST_DAILY_TASBIH);
  }
}

function parseTimeToMinutes(hhmm: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return hours * 60 + minutes;
}

/**
 * Returns milliseconds remaining until the next occurrence of HH:MM in local time.
 */
export function getMsUntilNextLocalTime(hhmm: string): number | null {
  const mins = parseTimeToMinutes(hhmm);
  if (mins === null) return null;
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.floor(mins / 60), mins % 60, 0, 50);
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }
  return Math.max(250, target.getTime() - now.getTime());
}

export function sendAppNotification(options: {
  title: string;
  body: string;
  tag?: string;
}): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }
  try {
    new Notification(options.title, {
      body: options.body,
      tag: options.tag,
      icon: '/assets/images/favicon.png',
    });
    return true;
  } catch {
    // Fallback to Service Worker registration notification if available
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.ready
        .then((reg) =>
          reg.showNotification(options.title, {
            body: options.body,
            tag: options.tag,
            icon: '/assets/images/favicon.png',
          })
        )
        .catch(() => {});
      return true;
    }
    return false;
  }
}

export function checkAndTriggerScheduledReminders(params: {
  notificationsEnabled: boolean;
  morningTime: string;
  eveningTime: string;
  dailyTasbihEnabled?: boolean;
  dailyTasbihTime?: string;
  dailyTasbihBody?: string;
  title: string;
  morningBody: string;
  eveningBody: string;
  onInAppReminder?: (message: string) => void;
}): void {
  const now = new Date();
  const todayKey = getLocalDateKey(now);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  if (params.notificationsEnabled) {
    const morningMinutes = parseTimeToMinutes(params.morningTime);
    if (morningMinutes !== null) {
      const lastMorning = storage.getItem(REMINDER_STORAGE_KEYS.LAST_MORNING);
      if (
        lastMorning !== todayKey &&
        currentMinutes >= morningMinutes &&
        currentMinutes <= morningMinutes + 90
      ) {
        storage.setItem(REMINDER_STORAGE_KEYS.LAST_MORNING, todayKey);
        sendAppNotification({
          title: params.title,
          body: params.morningBody,
          tag: `sabbah-morning-${todayKey}`,
        });
        params.onInAppReminder?.(params.morningBody);
      }
    }

    const eveningMinutes = parseTimeToMinutes(params.eveningTime);
    if (eveningMinutes !== null) {
      const lastEvening = storage.getItem(REMINDER_STORAGE_KEYS.LAST_EVENING);
      if (
        lastEvening !== todayKey &&
        currentMinutes >= eveningMinutes &&
        currentMinutes <= eveningMinutes + 90
      ) {
        storage.setItem(REMINDER_STORAGE_KEYS.LAST_EVENING, todayKey);
        sendAppNotification({
          title: params.title,
          body: params.eveningBody,
          tag: `sabbah-evening-${todayKey}`,
        });
        params.onInAppReminder?.(params.eveningBody);
      }
    }
  }

  if (params.dailyTasbihEnabled && params.dailyTasbihTime && params.dailyTasbihBody) {
    const tasbihMinutes = parseTimeToMinutes(params.dailyTasbihTime);
    if (tasbihMinutes !== null) {
      const lastTasbih = storage.getItem(REMINDER_STORAGE_KEYS.LAST_DAILY_TASBIH);
      if (
        lastTasbih !== todayKey &&
        currentMinutes >= tasbihMinutes &&
        currentMinutes <= tasbihMinutes + 90
      ) {
        storage.setItem(REMINDER_STORAGE_KEYS.LAST_DAILY_TASBIH, todayKey);
        sendAppNotification({
          title: params.title,
          body: params.dailyTasbihBody,
          tag: `sabbah-daily-tasbih-${todayKey}`,
        });
        params.onInAppReminder?.(params.dailyTasbihBody);
      }
    }
  }
}
