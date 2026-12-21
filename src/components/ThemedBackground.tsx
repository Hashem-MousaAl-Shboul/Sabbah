import React from 'react';
import { useTheme } from '@/theme/useTheme';

interface ThemedBackgroundProps {
  children: React.ReactNode;
  className?: string;
}

export function ThemedBackground({ children, className = '' }: ThemedBackgroundProps) {
  const theme = useTheme();
  const { backgroundTheme, mode, isGolden, isDarkLike } = theme;

  const isCustom = backgroundTheme.key === 'custom' && Boolean(backgroundTheme.customUri);

  const solidBackgroundColor = (() => {
    if (isCustom) return undefined;
    if (isGolden) return '#0B0A07';
    if (mode === 'dark') return '#141825';
    return backgroundTheme.key === 'default'
      ? '#FFF8F0'
      : backgroundTheme.colors[0] || '#FFF8F0';
  })();

  const hasPresetGradient =
    !isCustom &&
    !isGolden &&
    mode !== 'dark' &&
    backgroundTheme.key !== 'default' &&
    backgroundTheme.colors.length >= 2;

  const containerStyle: React.CSSProperties | undefined = hasPresetGradient
    ? {
        backgroundImage: `linear-gradient(180deg, ${backgroundTheme.colors.join(', ')})`,
      }
    : solidBackgroundColor
      ? { backgroundColor: solidBackgroundColor }
      : undefined;

  return (
    <div
      className={`min-h-screen w-full relative flex flex-col transition-colors duration-200 ${className}`}
      style={containerStyle}
    >
      {isCustom && backgroundTheme.customUri && (
        <>
          <img
            src={backgroundTheme.customUri}
            alt=""
            className="fixed inset-0 w-full h-full object-cover pointer-events-none z-0"
          />
          <div
            className="fixed inset-0 pointer-events-none z-0"
            style={{
              backgroundColor: isGolden
                ? 'rgba(11, 10, 7, 0.84)'
                : isDarkLike
                  ? 'rgba(20, 24, 37, 0.78)'
                  : 'rgba(255, 248, 240, 0.78)',
            }}
          />
        </>
      )}
      <div className="relative z-10 flex-1 flex flex-col">{children}</div>
    </div>
  );
}
