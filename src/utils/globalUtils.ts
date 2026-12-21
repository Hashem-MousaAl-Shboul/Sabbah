import i18n from '@/constants/translations';
import {
  PRODUCTION_HTTPS_URL,
  ensureHttpsUrl,
  getAppHttpsUrl,
  getCurrentShareableHttpsUrl,
} from '@/utils/httpsUtils';

export const APP_VERSION = '1.13.2';

export const CONTACT_INFO = {
  whatsapp: '962788625580',
  email: 'support@sabbah-app.com',
  website: PRODUCTION_HTTPS_URL,
};

export function getActiveAppHttpsLink(): string {
  return getAppHttpsUrl();
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    if (typeof document !== 'undefined') {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      textarea.style.top = '-9999px';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    }
  } catch {
    // Ignore
  }

  return false;
}

export async function shareText(
  title: string,
  text: string,
  url?: string
): Promise<'shared' | 'copied' | 'failed'> {
  const safeUrl = url ? ensureHttpsUrl(url) : null;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      const shareData: ShareData = safeUrl
        ? { title, text, url: safeUrl }
        : { title, text };
      await navigator.share(shareData);
      return 'shared';
    }
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      return 'shared';
    }
  }

  const clipboardContent = safeUrl && !text.includes(safeUrl) ? `${text}\n\n${safeUrl}` : text;
  const copied = await copyToClipboard(clipboardContent);
  return copied ? 'copied' : 'failed';
}

export async function shareApp(): Promise<'shared' | 'copied' | 'failed'> {
  const shareMessage = i18n.t('shareMessage');
  const appHttpsUrl = getCurrentShareableHttpsUrl();
  const fullMessage = `${shareMessage}\n\n${appHttpsUrl}`;
  return shareText(i18n.t('appName'), fullMessage, appHttpsUrl);
}

export function getWhatsAppUrl(): string {
  const contactMessage = i18n.t('contactMessage') || 'مرحباً، أحتاج مساعدة في تطبيق التسبيح';
  const raw = `https://wa.me/${CONTACT_INFO.whatsapp}?text=${encodeURIComponent(contactMessage)}`;
  return ensureHttpsUrl(raw) || raw;
}

export function triggerWebHaptic(pattern: number | number[] = 18): boolean {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      return navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported vibration
  }
  return false;
}
