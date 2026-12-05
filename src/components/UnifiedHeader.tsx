import React, { memo } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useTheme } from '@/theme/useTheme';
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
  const subtitleColor = isGolden ? '#E9C46A' : isDark ? '#A7B6AF' : '#5D6F66';
  const iconBg = isGolden
    ? 'rgba(245, 196, 81, 0.12)'
    : isDark
      ? 'rgba(255, 255, 255, 0.06)'
      : 'rgba(27, 67, 50, 0.05)';
  const iconBorder = isGolden
    ? 'rgba(245, 196, 81, 0.34)'
    : isDark
      ? 'rgba(255, 255, 255, 0.1)'
      : 'rgba(27, 67, 50, 0.09)';
  const hairline = isGolden
    ? 'rgba(245, 196, 81, 0.16)'
    : isDark
      ? 'rgba(255, 255, 255, 0.07)'
      : 'rgba(27, 67, 50, 0.08)';

  return (
    <header className="w-full max-w-[1080px] mx-auto px-4 pt-3.5 pb-2.5">
      <div
        className="flex items-center justify-between gap-3 pb-3 border-b"
        style={{ borderColor: hairline }}
      >
        <div className="min-w-[44px] flex items-center justify-start">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="w-11 h-11 rounded-2xl flex items-center justify-center transition-transform duration-150 active:scale-95 cursor-pointer border"
              style={{
                backgroundColor: iconBg,
                color: isGolden ? '#F5C451' : textColor,
                borderColor: iconBorder,
              }}
              aria-label="Back"
            >
              {isRTL ? <ArrowRight size={19} /> : <ArrowLeft size={19} />}
            </button>
          ) : (
            leftAction
          )}
        </div>

        <div className="flex-1 text-center min-w-0 px-1">
          <h1
            className="text-[20px] sm:text-[22px] font-extrabold tracking-tight truncate heading-balance"
            style={{ color: textColor }}
          >
            {title}
          </h1>
          {subtitle && (
            <p
              className="text-[11.5px] font-medium truncate mt-0.5"
              style={{ color: subtitleColor }}
            >
              {subtitle}
            </p>
          )}
        </div>

        <div className="min-w-[44px] flex items-center justify-end gap-1.5">
          {rightAction}
        </div>
      </div>
    </header>
  );
});
