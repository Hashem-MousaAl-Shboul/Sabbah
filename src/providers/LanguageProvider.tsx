import React, { useCallback, useEffect, useState } from 'react';
import i18n, {
  AVAILABLE_LANGUAGES,
  ensureLocaleLoaded,
  getCurrentLanguage,
  isRTL as checkRTL,
  normalizeLanguageCode,
} from '@/constants/translations';
import { LanguageContext } from '@/hooks/useLanguageStore';
import { storage } from '@/utils/storage';

const LANGUAGE_KEY = 'app_language';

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
  const [localeRevision, setLocaleRevision] = useState(0);

  useEffect(() => {
    applyDocumentDirection(currentLanguage);
    let cancelled = false;
    void ensureLocaleLoaded(currentLanguage).then((loadedNow) => {
      if (!cancelled && loadedNow) {
        setLocaleRevision((r) => r + 1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [currentLanguage]);

  const changeLanguage = useCallback((languageCode: string) => {
    const normalized = normalizeLanguageCode(languageCode);
    storage.setItem(LANGUAGE_KEY, normalized);

    void ensureLocaleLoaded(normalized).then(() => {
      i18n.locale = normalized;
      setCurrentLanguage(normalized);
      setLocaleRevision((r) => r + 1);
      applyDocumentDirection(normalized);
    });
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
    [currentLanguage, localeRevision]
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
