import React, { useCallback, useMemo, useState } from 'react';
import i18n, {
  AVAILABLE_LANGUAGES,
  ensureLocaleLoaded,
  getCurrentLanguage,
  normalizeLanguageCode,
} from '@/constants/translations';
import { LanguageContext, type LanguageContextValue } from '@/hooks/useLanguageStore';
import { storage } from '@/utils/storage';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [currentLanguage, setCurrentLanguage] = useState<string>(() => {
    const saved = storage.getItem('app_language');
    const norm = saved ? normalizeLanguageCode(saved) : getCurrentLanguage();
    i18n.locale = norm;
    return norm;
  });

  const changeLanguage = useCallback((languageCode: string) => {
    const code = normalizeLanguageCode(languageCode);
    void ensureLocaleLoaded(code).then(() => {
      i18n.locale = code;
      storage.setItem('app_language', code);
      setCurrentLanguage(code);
    });
  }, []);

  const t = useCallback(
    (key: string, options?: Record<string, unknown>): string => {
      const value = i18n.t(key, options);
      return typeof value === 'string' ? value : key;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentLanguage]
  );

  const isRTL = currentLanguage === 'ar' || currentLanguage === 'ur';

  const value = useMemo<LanguageContextValue>(
    () => ({
      currentLanguage,
      isRTL,
      changeLanguage,
      t,
      availableLanguages: AVAILABLE_LANGUAGES,
    }),
    [currentLanguage, isRTL, changeLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
