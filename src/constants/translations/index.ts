import { I18n } from 'i18n-js';
import { ar } from './ar';
import { en } from './en';

export type { TranslationKeys } from './types';

const i18n = new I18n({
  ar,
  en,
});

const LOCALE_LOADERS: Record<string, () => Promise<Record<string, unknown>>> = {
  fr: () => import('./fr').then((m) => ({ fr: m.fr })),
  es: () => import('./es').then((m) => ({ es: m.es })),
  ur: () => import('./ur').then((m) => ({ ur: m.ur })),
  id: () => import('./id').then((m) => ({ id: m.id })),
  tr: () => import('./tr').then((m) => ({ tr: m.tr })),
  ms: () => import('./ms').then((m) => ({ ms: m.ms })),
  bn: () => import('./bn').then((m) => ({ bn: m.bn })),
};

const loadedLocales = new Set<string>(['ar', 'en']);
const pendingLoads = new Map<string, Promise<boolean>>();

export function normalizeLanguageCode(locale: string | undefined | null): string {
  if (!locale || typeof locale !== 'string') return 'ar';
  if (locale.startsWith('ar')) return 'ar';
  if (locale.startsWith('ur')) return 'ur';
  if (locale.startsWith('fr')) return 'fr';
  if (locale.startsWith('es')) return 'es';
  if (locale.startsWith('id')) return 'id';
  if (locale.startsWith('tr')) return 'tr';
  if (locale.startsWith('ms')) return 'ms';
  if (locale.startsWith('bn')) return 'bn';
  return 'en';
}

export async function ensureLocaleLoaded(locale: string): Promise<boolean> {
  const code = normalizeLanguageCode(locale);
  if (loadedLocales.has(code)) return false;

  const existing = pendingLoads.get(code);
  if (existing) return existing;

  const loader = LOCALE_LOADERS[code];
  if (!loader) return false;

  const promise = loader()
    .then((bundle) => {
      i18n.store(bundle);
      loadedLocales.add(code);
      pendingLoads.delete(code);
      return true;
    })
    .catch(() => {
      pendingLoads.delete(code);
      return false;
    });

  pendingLoads.set(code, promise);
  return promise;
}

function detectBrowserLocale(): string {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem('app_language');
      if (saved) return saved;
    }
    if (typeof navigator !== 'undefined' && navigator.language) {
      return navigator.language;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'ar';
}

i18n.locale = detectBrowserLocale();
i18n.enableFallback = true;
i18n.defaultLocale = 'en';

export default i18n;

export const getCurrentLanguage = (): string => {
  try {
    return normalizeLanguageCode(i18n.locale || 'ar');
  } catch {
    return 'ar';
  }
};

export const isRTL = (): boolean => {
  const lang = getCurrentLanguage();
  return ['ar', 'ur'].includes(lang);
};

export const AVAILABLE_LANGUAGES = [
  { code: 'ar', name: 'العربية', nativeName: 'العربية' },
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'fr', name: 'Français', nativeName: 'Français' },
  { code: 'es', name: 'Español', nativeName: 'Español' },
  { code: 'ur', name: 'اردو', nativeName: 'اردو' },
  { code: 'id', name: 'Bahasa Indonesia', nativeName: 'Bahasa Indonesia' },
  { code: 'tr', name: 'Türkçe', nativeName: 'Türkçe' },
  { code: 'ms', name: 'Bahasa Melayu', nativeName: 'Bahasa Melayu' },
  { code: 'bn', name: 'বাংলা', nativeName: 'বাংলা' },
];
