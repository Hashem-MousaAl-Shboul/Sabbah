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

  const gradientStyle = (() => {
    if (isCustom) return undefined;
    if (isGolden) {
      return { background: 'linear-gradient(180deg, #120F07 0%, #080704 100%)' };
    }
    if (mode === 'dark') {
      return { background: 'linear-gradient(180deg, #131A2E 0%, #0C111E 100%)' };
    }
    const [c1, c2] = backgroundTheme.colors;
    return { background: `linear-gradient(180deg, ${c1} 0%, ${c2} 100%)` };
  })();

  const ambientGlow = isGolden
    ? 'radial-gradient(68% 36% at 50% 0%, rgba(245, 196, 81, 0.11) 0%, transparent 100%)'
    : isDarkLike
      ? 'radial-gradient(68% 36% at 50% 0%, rgba(212, 168, 83, 0.09) 0%, transparent 100%)'
      : 'radial-gradient(72% 40% at 50% 0%, rgba(255, 255, 255, 0.85) 0%, transparent 100%)';

  const motifStroke = isGolden
    ? 'rgba(245, 196, 81, 0.045)'
    : isDarkLike
      ? 'rgba(212, 168, 83, 0.04)'
      : 'rgba(27, 67, 50, 0.035)';

  return (
    <div
      className={`min-h-screen w-full relative flex flex-col transition-colors duration-200 ${className}`}
      style={gradientStyle}
    >
      {!isCustom && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-0 pointer-events-none z-0"
            style={{ background: ambientGlow }}
          />
          <svg
            aria-hidden="true"
            className="fixed top-0 left-1/2 -translate-x-1/2 w-[560px] h-[280px] pointer-events-none z-0 opacity-90"
            viewBox="0 0 560 280"
            fill="none"
          >
            <circle cx="280" cy="0" r="190" stroke={motifStroke} strokeWidth="1" />
            <circle cx="280" cy="0" r="142" stroke={motifStroke} strokeWidth="1" strokeDasharray="4 6" />
            <polygon
              points="280,-130 372,-38 372,92 280,184 188,92 188,-38"
              stroke={motifStroke}
              strokeWidth="1"
            />
          </svg>
        </>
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
