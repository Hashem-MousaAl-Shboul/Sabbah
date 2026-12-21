import React, { useMemo } from 'react';
import { useColorScheme } from 'react-native';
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

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useTasbihStore();
  const systemScheme = useColorScheme();
  const systemPrefersDark = systemScheme === 'dark';

  const tokens = useMemo<ThemeTokens>(() => {
    const mode: ThemeMode = settings.followSystemTheme
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : settings.theme === 'golden'
        ? 'golden'
        : settings.theme === 'light'
          ? 'light'
          : 'dark';
    const isGolden = mode === 'golden';
    const isDark = mode === 'dark';
    const isDarkLike = isDark || isGolden;

    const baseColors = isGolden
      ? Colors.golden
      : isDark
        ? Colors.dark
        : Colors.light;
    const accentTheme =
      COLOR_THEMES[settings.colorTheme as keyof typeof COLOR_THEMES] || COLOR_THEMES.gold;
    const bgThemeKey: BackgroundThemeKey = settings.backgroundTheme || 'default';
    const bgTheme = BACKGROUND_THEMES[bgThemeKey] || BACKGROUND_THEMES.default;

    return {
      mode,
      isGolden,
      isDarkLike,
      primary: isGolden ? '#D4A853' : accentTheme.start,
      primaryDark: isGolden ? '#A87E2F' : accentTheme.end,
      primaryLight: isGolden
        ? 'rgba(212, 168, 83, 0.16)'
        : isDark
          ? `${accentTheme.start}22`
          : `${accentTheme.start}1A`,
      secondary: Colors.secondary,
      accent: isGolden ? '#F5C451' : Colors.secondary,
      background: baseColors.background,
      surface: baseColors.surface,
      card: isGolden ? Colors.golden.card : isDark ? Colors.dark.card : Colors.light.surface,
      cardElevated: isGolden ? Colors.golden.cardElevated : isDark ? '#1B1F2E' : '#FAF4E8',
      text: baseColors.text,
      textSecondary: baseColors.textSecondary,
      border: baseColors.border,
      tabBar: baseColors.tabBar,
      progressTrack: isGolden ? '#2A2414' : isDark ? '#353B4E' : '#EFE9DD',
      buttonBg: isGolden ? '#D4A853' : isDark ? '#D4A853' : '#1B4332',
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

  return <ThemeContext.Provider value={tokens}>{children}</ThemeContext.Provider>;
}
