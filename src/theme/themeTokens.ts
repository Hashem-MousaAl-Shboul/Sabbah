import { createContext } from 'react';
import { Colors } from '@/constants/colors';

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

export const ThemeContext = createContext<ThemeTokens | null>(null);
