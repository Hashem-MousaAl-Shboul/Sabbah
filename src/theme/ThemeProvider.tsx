import React, { createContext, useContext, useMemo } from 'react';
import { Colors } from '@/constants/colors';
import { useTasbihStore } from '@/hooks/useTasbihStore';

export type ThemeMode = 'light' | 'dark' | 'golden';

export type BackgroundThemeKey =
  | 'default'
  | 'gold'
  | 'blue'
  | 'green'
  | 'purple'
  | 'teal'
  | 'rose'
  | 'warm'
  | 'cool'
  | 'dark'
  | 'custom';

export interface ThemeTokens {
  mode: ThemeMode;
  isGolden: boolean;
  isDarkLike: boolean;
  primary: string;
  primaryDark: string;
  primaryLight: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  card: string;
  cardElevated: string;
  text: string;
  textSecondary: string;
  border: string;
  tabBar: string;
  progressTrack: string;
  buttonBg: string;
  buttonText: string;
  backgroundTheme: {
    key: BackgroundThemeKey;
    nameKey: string;
    colors: string[];
    customUri?: string;
  };
}

export const COLOR_THEMES = {
  gold: Colors.accent.gold,
  blue: Colors.accent.blue,
  green: Colors.accent.green,
  purple: Colors.accent.purple,
  teal: Colors.accent.teal,
  rose: Colors.accent.rose,
};

export const BACKGROUND_THEMES: Record<
  BackgroundThemeKey,
  { key: BackgroundThemeKey; nameKey: string; colors: string[] }
> = {
  default: {
    key: 'default',
    nameKey: 'defaultBackground',
    colors: ['#F7F4EE', '#EFE9DD'],
  },
  gold: {
    key: 'gold',
    nameKey: 'warmGold',
    colors: ['#FDFBF7', '#F9F3E6'],
  },
  blue: {
    key: 'blue',
    nameKey: 'calmBlue',
    colors: ['#F8FAFE', '#EEF4FC'],
  },
  green: {
    key: 'green',
    nameKey: 'softGreen',
    colors: ['#F8FBF9', '#ECF7F1'],
  },
  purple: {
    key: 'purple',
    nameKey: 'lightPurple',
    colors: ['#FAF8FC', '#F2EDF8'],
  },
  teal: {
    key: 'teal',
    nameKey: 'freshTeal',
    colors: ['#F7FBFA', '#E9F5F3'],
  },
  rose: {
    key: 'rose',
    nameKey: 'gentleRose',
    colors: ['#FCF8F9', '#F8EDF0'],
  },
  warm: {
    key: 'warm',
    nameKey: 'warmSunset',
    colors: ['#FFF8F3', '#FFEDE2'],
  },
  cool: {
    key: 'cool',
    nameKey: 'coolOcean',
    colors: ['#F4F9FD', '#E4F0FA'],
  },
  dark: {
    key: 'dark',
    nameKey: 'deepNight',
    colors: ['#16213E', '#0F172A'],
  },
  custom: {
    key: 'custom',
    nameKey: 'customImage',
    colors: ['#F7F4EE', '#EFE9DD'],
  },
};

const ThemeContext = createContext<ThemeTokens | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useTasbihStore();

  const tokens = useMemo<ThemeTokens>(() => {
    const mode: ThemeMode =
      settings.theme === 'light'
        ? 'light'
        : settings.theme === 'golden'
          ? 'golden'
          : 'dark';
    const isGolden = mode === 'golden';
    const isDark = mode === 'dark';
    const isDarkLike = isDark || isGolden;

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
    settings.colorTheme,
    settings.backgroundTheme,
    settings.customBackgroundUri,
  ]);

  return <ThemeContext.Provider value={tokens}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeTokens {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
