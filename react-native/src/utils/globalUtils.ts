import { Linking, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';

export const APP_VERSION = '2.0.0';
export const SUPPORT_WHATSAPP_NUMBER = '213659348653';

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await Clipboard.setStringAsync(text);
    return true;
  } catch {
    return false;
  }
}

export async function shareText(title: string, message: string): Promise<boolean> {
  try {
    await Share.share({ title, message });
    return true;
  } catch {
    return false;
  }
}

export async function shareApp(isArabic: boolean): Promise<boolean> {
  const title = isArabic ? 'سبّح — Sabbah' : 'Sabbah — سبّح';
  const message = isArabic
    ? 'تطبيق سبّح — مسبحة إلكترونية وقرآن كريم وأذكار ومواقيت الصلاة والقبلة.'
    : 'Sabbah — Electronic Tasbih, Holy Quran, Adhkar, Prayer Times & Qibla.';
  return shareText(title, message);
}

export function getWhatsAppUrl(isArabic: boolean): string {
  const text = isArabic
    ? 'السلام عليكم، أتواصل معكم بخصوص تطبيق سبّح'
    : 'Assalamu Alaikum, I am reaching out regarding the Sabbah app';
  return `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export async function openWhatsAppSupport(isArabic: boolean): Promise<boolean> {
  const url = getWhatsAppUrl(isArabic);
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
      return true;
    }
  } catch {
    // Fallback below
  }
  return false;
}
