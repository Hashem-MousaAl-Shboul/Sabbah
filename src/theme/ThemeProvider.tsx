import React, { useEffect, useMemo, useState } from 'react';
import { Colors } from '@/constants/colors';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import {
  BACKGROUND_THEMES,
  COLOR_THEMES,
  ThemeContext,
  type BackgroundThemeKey,
  type ThemeMode,
  type ThemeTokens,
} from '@/theme/themeTokens';

function getSystemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useTasbihStore();
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => getSystemPrefersDark());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    setSystemPrefersDark(mql.matches);
    mql.addEventListener?.('change', onChange);
    return () => mql.removeEventListener?.('change', onChange);
  }, []);

  const tokens = useMemo<ThemeTokens>(() => {
    const mode: ThemeMode = settings.followSystemTheme
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : settings.theme === 'light'
        ? 'light'
        : 'dark';
    const isGolden = false;
    const isDark = mode === 'dark';
    const isDarkLike = isDark;

    const baseColors = isGolden
      ? Colors.golden
      : isDark
        ? Colors.dark
        : Colors.light;

    const accentTheme = isGolden
      ? { start: '#F5C451', end: '#D4A853' }
      : COLOR_THEMES[settings.colorTheme as keyof typeof COLOR_THEMES] || COLOR_THEMES.gold;

    const bgThemeKey: BackgroundThemeKey = settings.backgroundTheme || 'default';
    const bgTheme = BACKGROUND_THEMES[bgThemeKey] || BACKGROUND_THEMES.default;

    return {
      mode,
      isGolden,
      isDarkLike,
      primary: accentTheme.start,
      primaryDark: accentTheme.end,
      primaryLight: isGolden
        ? 'rgba(245, 196, 81, 0.18)'
        : isDark
          ? `${accentTheme.start}22`
          : `${accentTheme.start}1A`,
      secondary: isGolden ? '#FFD166' : Colors.secondary,
      accent: isGolden ? '#F5C451' : Colors.secondary,
      background: baseColors.background,
      surface: baseColors.surface,
      card: isGolden
        ? Colors.golden.card
        : isDark
          ? Colors.dark.card
          : Colors.light.surface,
      cardElevated: isGolden
        ? Colors.golden.cardElevated
        : isDark
          ? '#1B1F2E'
          : '#FAF4E8',
      text: baseColors.text,
      textSecondary: baseColors.textSecondary,
      border: baseColors.border,
      tabBar: baseColors.tabBar,
      progressTrack: isGolden ? '#2E2614' : isDark ? '#353B4E' : '#EFE9DD',
      buttonBg: isGolden ? '#F5C451' : isDark ? '#D4A853' : '#1B4332',
      buttonText: isGolden ? '#0B0A07' : isDark ? '#173B2D' : '#FFFFFF',
      backgroundTheme: {
        ...bgTheme,
        customUri: settings.customBackgroundUri,
      },
    };
  }, [
    settings.theme,
    settings.followSystemTheme,
    systemPrefersDark,
    settings.colorTheme,
    settings.backgroundTheme,
    settings.customBackgroundUri,
  ]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const rootBg =
      tokens.mode === 'light' &&
      tokens.backgroundTheme.key !== 'default' &&
      tokens.backgroundTheme.key !== 'custom'
        ? tokens.backgroundTheme.colors[0]
        : tokens.background;
    document.documentElement.dataset.theme = tokens.mode;
    document.documentElement.style.backgroundColor = rootBg;
    document.body.style.backgroundColor = rootBg;

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', rootBg);
    }
  }, [tokens.mode, tokens.background, tokens.backgroundTheme]);

  return <ThemeContext.Provider value={tokens}>{children}</ThemeContext.Provider>;
}
