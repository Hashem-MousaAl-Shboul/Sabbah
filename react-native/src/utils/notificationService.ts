import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export function getLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('sabbah-reminders', {
      name: 'تذكير الأذكار والتسبيح',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#D4A853',
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  if (existing.status === 'granted') return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === 'granted';
}

export async function scheduleDailyReminders(options: {
  enabled: boolean;
  morningTime: string;
  eveningTime: string;
  dailyTasbihEnabled?: boolean;
  dailyTasbihTime?: string;
  title: string;
  morningBody: string;
  eveningBody: string;
}): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!options.enabled) return;

  const granted = await requestNotificationPermission();
  if (!granted) return;

  const scheduleAt = async (hhmm: string, body: string) => {
    const [hStr, mStr] = hhmm.split(':');
    const hour = Number(hStr);
    const minute = Number(mStr);
    if (!Number.isFinite(hour) || !Number.isFinite(minute)) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: options.title,
        body,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });
  };

  await scheduleAt(options.morningTime || '06:00', options.morningBody);
  await scheduleAt(options.eveningTime || '18:00', options.eveningBody);

  if (options.dailyTasbihEnabled && options.dailyTasbihTime) {
    await scheduleAt(options.dailyTasbihTime, 'لا تنسَ وردك اليومي من التسبيح والاستغفار');
  }
}

export async function sendAppNotification(options: {
  title: string;
  body: string;
}): Promise<void> {
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status !== 'granted') return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: options.title,
        body: options.body,
        sound: true,
      },
      trigger: null,
    });
  } catch {
    // Ignore local notification failures in simulators
  }
}
