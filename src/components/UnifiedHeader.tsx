import React, { memo } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useTheme } from '@/theme/ThemeProvider';
import { useLanguageStore } from '@/hooks/useLanguageStore';

interface UnifiedHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  leftAction?: React.ReactNode;
  rightAction?: React.ReactNode;
  darkSurface?: boolean;
}

export const UnifiedHeader = memo(function UnifiedHeader({
  title,
  subtitle,
  onBack,
  leftAction,
  rightAction,
  darkSurface,
}: UnifiedHeaderProps) {
  const theme = useTheme();
  const { isRTL } = useLanguageStore();

  const isGolden = theme.isGolden;
  const isDark = darkSurface ?? theme.isDarkLike;

  const textColor = isGolden ? '#FFF7DF' : isDark ? '#FFFFFF' : '#1B4332';
  const subtitleColor = isGolden ? '#F5C451' : isDark ? '#B9C3BD' : '#5D6F66';
  const iconBg = isGolden
    ? 'rgba(245, 196, 81, 0.14)'
    : isDark
      ? 'rgba(255,255,255,0.08)'
      : 'rgba(27,67,50,0.07)';

  return (
    <header className="w-full max-w-[1080px] mx-auto px-4 pt-3.5 pb-3 flex items-center justify-between gap-3">
      <div className="min-w-[44px] flex items-center justify-start">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="w-11 h-11 rounded-full flex items-center justify-center transition-transform duration-150 active:scale-95 cursor-pointer border"
            style={{
              backgroundColor: iconBg,
              color: isGolden ? '#F5C451' : textColor,
              borderColor: isGolden
                ? 'rgba(245, 196, 81, 0.4)'
                : isDark
                  ? 'rgba(255,255,255,0.08)'
                  : 'rgba(27,67,50,0.08)',
            }}
            aria-label="Back"
          >
            {isRTL ? <ArrowRight size={20} /> : <ArrowLeft size={20} />}
          </button>
        ) : (
          leftAction
        )}
      </div>

      <div className="flex-1 text-center min-w-0">
        <h1
          className="text-[20px] sm:text-[22px] font-extrabold tracking-tight truncate"
          style={{ color: textColor }}
        >
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs font-medium truncate mt-0.5" style={{ color: subtitleColor }}>
            {subtitle}
          </p>
        )}
      </div>

      <div className="min-w-[44px] flex items-center justify-end gap-1.5">
        {rightAction}
      </div>
    </header>
  );
});
