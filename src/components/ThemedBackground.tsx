import React from 'react';
import { useTheme } from '@/theme/ThemeProvider';

interface ThemedBackgroundProps {
  children: React.ReactNode;
  className?: string;
}

export function ThemedBackground({ children, className = '' }: ThemedBackgroundProps) {
  const theme = useTheme();
  const { backgroundTheme, mode, isGolden, isDarkLike } = theme;

  const isCustom = backgroundTheme.key === 'custom' && Boolean(backgroundTheme.customUri);

  const gradientStyle = (() => {
    if (isCustom) return undefined;
    if (isGolden) {
      return { background: 'linear-gradient(180deg, #131008 0%, #070604 100%)' };
    }
    if (mode === 'dark') {
      return { background: 'linear-gradient(180deg, #141C33 0%, #0D1322 100%)' };
    }
    const [c1, c2] = backgroundTheme.colors;
    return { background: `linear-gradient(180deg, ${c1} 0%, ${c2} 100%)` };
  })();

  const ambientGlow = isGolden
    ? 'radial-gradient(60% 35% at 50% 0%, rgba(245, 196, 81, 0.1) 0%, transparent 100%)'
    : isDarkLike
      ? 'radial-gradient(60% 35% at 50% 0%, rgba(212, 168, 83, 0.08) 0%, transparent 100%)'
      : 'radial-gradient(65% 38% at 50% 0%, rgba(255, 255, 255, 0.75) 0%, transparent 100%)';

  return (
    <div
      className={`min-h-screen w-full relative flex flex-col transition-colors duration-200 ${className}`}
      style={gradientStyle}
    >
      {!isCustom && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0"
          style={{ background: ambientGlow }}
        />
      )}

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
                  ? 'rgba(15, 23, 42, 0.72)'
                  : 'rgba(247, 244, 238, 0.72)',
            }}
          />
        </>
      )}
      <div className="relative z-10 flex-1 flex flex-col">{children}</div>
    </div>
  );
}
