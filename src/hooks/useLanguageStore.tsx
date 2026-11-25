import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import i18n, { AVAILABLE_LANGUAGES, getCurrentLanguage, isRTL as checkRTL } from '@/constants/translations';
import { storage } from '@/utils/storage';

const LANGUAGE_KEY = 'app_language';

interface LanguageContextValue {
  currentLanguage: string;
  isRTL: boolean;
  isLoaded: boolean;
  changeLanguage: (languageCode: string) => void;
  t: (key: string, options?: Record<string, unknown>) => string;
  availableLanguages: typeof AVAILABLE_LANGUAGES;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function applyDocumentDirection(lang: string) {
  if (typeof document === 'undefined') return;
  const rtl = ['ar', 'ur'].includes(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = rtl ? 'rtl' : 'ltr';
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [currentLanguage, setCurrentLanguage] = useState<string>(() => {
    const saved = storage.getItem(LANGUAGE_KEY);
    if (saved) {
      i18n.locale = saved;
    }
    return getCurrentLanguage();
  });

  useEffect(() => {
    applyDocumentDirection(currentLanguage);
  }, [currentLanguage]);

  const changeLanguage = useCallback((languageCode: string) => {
    i18n.locale = languageCode;
    storage.setItem(LANGUAGE_KEY, languageCode);
    const normalized = getCurrentLanguage();
    setCurrentLanguage(normalized);
    applyDocumentDirection(normalized);
  }, []);

  const t = useCallback(
    (key: string, options?: Record<string, unknown>): string => {
      try {
        const result = i18n.t(key, options);
        return typeof result === 'string' ? result : key;
      } catch {
        return key;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentLanguage]
  );

  const rtl = ['ar', 'ur'].includes(currentLanguage) || checkRTL();

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        isRTL: rtl,
        isLoaded: true,
        changeLanguage,
        t,
        availableLanguages: AVAILABLE_LANGUAGES,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguageStore(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguageStore must be used inside LanguageProvider');
  }
  return ctx;
}
