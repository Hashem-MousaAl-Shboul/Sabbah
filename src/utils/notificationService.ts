import { storage } from '@/utils/storage';

export type BrowserNotificationPermission =
  | NotificationPermission
  | 'unsupported';

const REMINDER_STORAGE_KEYS = {
  LAST_MORNING: 'tasbih_last_morning_notif',
  LAST_EVENING: 'tasbih_last_evening_notif',
  LAST_DAILY_TASBIH: 'tasbih_last_daily_tasbih_notif',
} as const;

let swRegistrationPromise: Promise<ServiceWorkerRegistration | null> | null = null;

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

export async function registerNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (
    typeof window === 'undefined' ||
    typeof navigator === 'undefined' ||
    !('serviceWorker' in navigator)
  ) {
    return null;
  }
  if (import.meta.env?.MODE === 'test') {
    return null;
  }
  if (!swRegistrationPromise) {
    swRegistrationPromise = navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .catch(() => null);
  }
  return swRegistrationPromise;
}

export function subscribeNotificationPermissionChange(
  onChange: (perm: BrowserNotificationPermission) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const sync = () => {
    onChange(getNotificationPermission());
  };

  let permStatus: PermissionStatus | null = null;
  let active = true;

  if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
    void navigator.permissions
      .query({ name: 'notifications' as PermissionName })
      .then((status) => {
        if (!active) return;
        permStatus = status;
        status.onchange = sync;
      })
      .catch(() => {
        // Ignore Permissions API restrictions
      });
  }

  window.addEventListener('focus', sync);
  document.addEventListener('visibilitychange', sync);

  return () => {
    active = false;
    if (permStatus) {
      permStatus.onchange = null;
    }
    window.removeEventListener('focus', sync);
    document.removeEventListener('visibilitychange', sync);
  };
}

export async function requestNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    if (Notification.permission === 'granted') {
      void registerNotificationServiceWorker();
      return 'granted';
    }
    if (Notification.permission === 'denied') {
      return 'denied';
    }
    const result = await Notification.requestPermission();
    if (result === 'granted') {
      void registerNotificationServiceWorker();
    }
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

export function parseTimeToMinutes(hhmm: string): number | null {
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
 * Returns milliseconds remaining until the next occurrence of HH:MM:00 in local time.
 */
export function getMsUntilNextLocalTime(
  hhmm: string,
  now: Date = new Date()
): number | null {
  const mins = parseTimeToMinutes(hhmm);
  if (mins === null) return null;
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    Math.floor(mins / 60),
    mins % 60,
    0,
    50
  );
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }
  return Math.max(250, target.getTime() - now.getTime());
}

/**
 * Returns the shortest delay (in ms) until the next occurrence of any valid HH:MM time.
 */
export function getNextScheduledDelayMs(
  times: string[],
  now: Date = new Date()
): number | null {
  let shortest: number | null = null;
  for (const time of times) {
    const ms = getMsUntilNextLocalTime(time, now);
    if (ms !== null && (shortest === null || ms < shortest)) {
      shortest = ms;
    }
  }
  return shortest;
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

  const notifOptions: NotificationOptions = {
    body: options.body,
    tag: options.tag,
    icon: '/assets/images/icon.png',
    badge: '/assets/images/favicon.png',
    dir: 'rtl',
    lang: 'ar',
  };

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    void registerNotificationServiceWorker()
      .then((reg) => {
        if (reg && typeof reg.showNotification === 'function') {
          return reg.showNotification(options.title, notifOptions);
        }
        new Notification(options.title, notifOptions);
        return undefined;
      })
      .catch(() => {
        try {
          new Notification(options.title, notifOptions);
        } catch {
          // Ignore browser restrictions in background/iframe contexts
        }
      });
    return true;
  }

  try {
    new Notification(options.title, notifOptions);
    return true;
  } catch {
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
  now?: Date;
  onInAppReminder?: (message: string) => void;
}): boolean {
  const now = params.now ?? new Date();
  const todayKey = getLocalDateKey(now);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  let triggeredAny = false;

  if (params.notificationsEnabled) {
    const morningMinutes = parseTimeToMinutes(params.morningTime);
    if (morningMinutes !== null) {
      const lastMorning = storage.getItem(REMINDER_STORAGE_KEYS.LAST_MORNING);
      const diffMins = currentMinutes - morningMinutes;
      if (lastMorning !== todayKey && diffMins >= 0 && diffMins <= 60) {
        storage.setItem(REMINDER_STORAGE_KEYS.LAST_MORNING, todayKey);
        sendAppNotification({
          title: params.title,
          body: params.morningBody,
          tag: `sabbah-morning-${todayKey}`,
        });
        params.onInAppReminder?.(params.morningBody);
        triggeredAny = true;
      }
    }

    const eveningMinutes = parseTimeToMinutes(params.eveningTime);
    if (eveningMinutes !== null) {
      const lastEvening = storage.getItem(REMINDER_STORAGE_KEYS.LAST_EVENING);
      const diffMins = currentMinutes - eveningMinutes;
      if (lastEvening !== todayKey && diffMins >= 0 && diffMins <= 60) {
        storage.setItem(REMINDER_STORAGE_KEYS.LAST_EVENING, todayKey);
        sendAppNotification({
          title: params.title,
          body: params.eveningBody,
          tag: `sabbah-evening-${todayKey}`,
        });
        params.onInAppReminder?.(params.eveningBody);
        triggeredAny = true;
      }
    }
  }

  if (params.dailyTasbihEnabled && params.dailyTasbihTime && params.dailyTasbihBody) {
    const tasbihMinutes = parseTimeToMinutes(params.dailyTasbihTime);
    if (tasbihMinutes !== null) {
      const lastTasbih = storage.getItem(REMINDER_STORAGE_KEYS.LAST_DAILY_TASBIH);
      const diffMins = currentMinutes - tasbihMinutes;
      if (lastTasbih !== todayKey && diffMins >= 0 && diffMins <= 60) {
        storage.setItem(REMINDER_STORAGE_KEYS.LAST_DAILY_TASBIH, todayKey);
        sendAppNotification({
          title: params.title,
          body: params.dailyTasbihBody,
          tag: `sabbah-daily-tasbih-${todayKey}`,
        });
        params.onInAppReminder?.(params.dailyTasbihBody);
        triggeredAny = true;
      }
    }
  }

  return triggeredAny;
}
