import { useContext } from 'react';
import { ThemeContext, type ThemeTokens } from '@/theme/themeTokens';

export function useTheme(): ThemeTokens {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
