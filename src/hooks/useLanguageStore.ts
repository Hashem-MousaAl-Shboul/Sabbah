import { createContext, useContext } from 'react';
import type { AVAILABLE_LANGUAGES } from '@/constants/translations';

export interface LanguageContextValue {
  currentLanguage: string;
  isRTL: boolean;
  isLoaded: boolean;
  changeLanguage: (languageCode: string) => void;
  t: (key: string, options?: Record<string, unknown>) => string;
  availableLanguages: typeof AVAILABLE_LANGUAGES;
}

export const LanguageContext = createContext<LanguageContextValue | null>(null);

export function useLanguageStore(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguageStore must be used inside LanguageProvider');
  }
  return ctx;
}
