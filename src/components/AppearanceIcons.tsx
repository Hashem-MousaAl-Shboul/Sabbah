import { memo } from 'react';

interface ThemeModeIconProps {
  mode: 'light' | 'dark' | 'golden';
  accent: string;
  isDarkLike: boolean;
  size?: number;
}

/**
 * Refined Appearance header emblem: an Islamic geometric octagram frame
 * housing either a radiant daylight sun (Light) or a serene crescent & star (Dark).
 */
export const AppearanceHeaderIcon = memo(function AppearanceHeaderIcon({
  mode,
  accent,
  isDarkLike,
  size = 34,
}: ThemeModeIconProps) {
  const isLight = mode === 'light';
  const frameBg = isLight
    ? 'linear-gradient(145deg, rgba(212, 168, 83, 0.22) 0%, rgba(185, 87, 41, 0.1) 100%)'
    : 'linear-gradient(145deg, rgba(212, 168, 83, 0.22) 0%, rgba(20, 24, 37, 0.65) 100%)';
  const frameBorder = isDarkLike
    ? 'rgba(212, 168, 83, 0.34)'
    : 'rgba(185, 87, 41, 0.24)';

  return (
    <div
      className="relative flex items-center justify-center rounded-[11px] border shrink-0 overflow-hidden"
      style={{
        width: size,
        height: size,
        background: frameBg,
        borderColor: frameBorder,
        boxShadow: isDarkLike
          ? 'inset 0 1px 0 rgba(255, 255, 255, 0.1)'
          : 'inset 0 1px 0 rgba(255, 255, 255, 0.85)',
      }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.68)}
        height={Math.round(size * 0.68)}
        viewBox="0 0 28 28"
        fill="none"
      >
        {/* Subtle Rub-el-Hizb geometric framing */}
        <rect
          x="5.5"
          y="5.5"
          width="17"
          height="17"
          rx="2.5"
          stroke={accent}
          strokeWidth="1"
          strokeOpacity="0.32"
        />
        <rect
          x="5.5"
          y="5.5"
          width="17"
          height="17"
          rx="2.5"
          transform="rotate(45 14 14)"
          stroke={accent}
          strokeWidth="1"
          strokeOpacity="0.32"
        />

        {isLight ? (
          <>
            <circle cx="14" cy="14" r="4.4" fill={accent} />
            <circle
              cx="14"
              cy="14"
              r="6.6"
              stroke={accent}
              strokeWidth="1.2"
              strokeDasharray="1.8 2.4"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <path
              d="M17.2 9.4A5.5 5.5 0 1 0 19.8 17a4.6 4.6 0 0 1-2.6-7.6Z"
              fill={accent}
            />
            <path
              d="M18.6 9.1l.45 1.15 1.15.45-1.15.45-.45 1.15-.45-1.15-1.15-.45 1.15-.45.45-1.15Z"
              fill={accent}
            />
          </>
        )}
      </svg>
    </div>
  );
});

/**
 * Illustrated theme swatch emblem inside the Light / Dark selector cards.
 */
export const ThemeCardEmblem = memo(function ThemeCardEmblem({
  variant,
  active,
}: {
  variant: 'light' | 'dark';
  active: boolean;
}) {
  const isLightCard = variant === 'light';

  return (
    <div
      className="relative w-8 h-8 rounded-xl border flex items-center justify-center transition-transform duration-200"
      style={{
        background: isLightCard
          ? 'linear-gradient(160deg, #FFFDF8 0%, #F5E6CD 100%)'
          : 'linear-gradient(160deg, #21283F 0%, #101420 100%)',
        borderColor: isLightCard
          ? active
            ? 'rgba(27, 67, 50, 0.35)'
            : 'rgba(185, 87, 41, 0.2)'
          : active
            ? 'rgba(245, 206, 115, 0.5)'
            : 'rgba(212, 168, 83, 0.2)',
        boxShadow: isLightCard
          ? 'inset 0 1px 0 rgba(255,255,255,0.9), 0 4px 10px -4px rgba(185, 87, 41, 0.25)'
          : 'inset 0 1px 0 rgba(255,255,255,0.12), 0 6px 12px -4px rgba(0, 0, 0, 0.55)',
        transform: active ? 'scale(1.04)' : 'scale(1)',
      }}
      aria-hidden="true"
    >
      {isLightCard ? (
        <svg width="19" height="19" viewBox="0 0 26 26" fill="none">
          <circle cx="13" cy="13" r="8.5" fill="#D4A853" fillOpacity="0.16" />
          <circle cx="13" cy="13" r="4.6" fill="#C9892B" />
          <g stroke="#1B4332" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.85">
            <path d="M13 3.2v2" />
            <path d="M13 20.8v2" />
            <path d="M3.2 13h2" />
            <path d="M20.8 13h2" />
            <path d="M6.1 6.1l1.4 1.4" />
            <path d="M18.5 18.5l1.4 1.4" />
            <path d="M19.9 6.1l-1.4 1.4" />
            <path d="M7.5 18.5l-1.4 1.4" />
          </g>
        </svg>
      ) : (
        <svg width="19" height="19" viewBox="0 0 26 26" fill="none">
          <circle cx="13" cy="13" r="8.5" fill="#D4A853" fillOpacity="0.14" />
          <path
            d="M15.8 6.8a6.3 6.3 0 1 0 3.7 10.6 5.3 5.3 0 0 1-3.7-10.6Z"
            fill="#F5CE73"
          />
          <path
            d="M17.8 6.4l.55 1.35 1.35.55-1.35.55-.55 1.35-.55-1.35-1.35-.55 1.35-.55.55-1.35Z"
            fill="#F5CE73"
          />
          <circle cx="9.2" cy="8.2" r="0.9" fill="#F5CE73" fillOpacity="0.7" />
        </svg>
      )}
    </div>
  );
});

/**
 * Custom jewel-rosette icon for "ألوان وخلفيات التطبيق" (Color & Background Appearance).
 */
export const AppearancePaletteIcon = memo(function AppearancePaletteIcon({
  accent,
  isDarkLike,
  size = 34,
}: {
  accent: string;
  isDarkLike: boolean;
  size?: number;
}) {
  return (
    <div
      className="relative flex items-center justify-center rounded-[11px] border shrink-0"
      style={{
        width: size,
        height: size,
        background: isDarkLike
          ? 'linear-gradient(145deg, rgba(45, 139, 111, 0.22) 0%, rgba(212, 168, 83, 0.12) 100%)'
          : 'linear-gradient(145deg, rgba(45, 139, 111, 0.14) 0%, rgba(212, 168, 83, 0.12) 100%)',
        borderColor: isDarkLike
          ? 'rgba(72, 184, 149, 0.3)'
          : 'rgba(45, 139, 111, 0.24)',
        boxShadow: isDarkLike
          ? 'inset 0 1px 0 rgba(255, 255, 255, 0.08)'
          : 'inset 0 1px 0 rgba(255, 255, 255, 0.85)',
      }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.65)}
        height={Math.round(size * 0.65)}
        viewBox="0 0 26 26"
        fill="none"
      >
        {/* Geometric petal swatches */}
        <path
          d="M13 3.2c1.8 0 3 1.4 3 3.2 0 1.4-1 2.7-3 3.8-2-1.1-3-2.4-3-3.8 0-1.8 1.2-3.2 3-3.2Z"
          fill="#D4A853"
        />
        <path
          d="M22.8 13c0 1.8-1.4 3-3.2 3-1.4 0-2.7-1-3.8-3 1.1-2 2.4-3 3.8-3 1.8 0 3.2 1.2 3.2 3Z"
          fill="#2D8B6F"
        />
        <path
          d="M13 22.8c-1.8 0-3-1.4-3-3.2 0-1.4 1-2.7 3-3.8 2 1.1 3 2.4 3 3.8 0 1.8-1.2 3.2-3 3.2Z"
          fill="#3777A8"
        />
        <path
          d="M3.2 13c0-1.8 1.4-3 3.2-3 1.4 0 2.7 1 3.8 3-1.1 2-2.4 3-3.8 3-1.8 0-3.2-1.2-3.2-3Z"
          fill="#8A64BD"
        />
        {/* Diagonal secondary facets */}
        <circle cx="7.4" cy="7.4" r="1.45" fill="#E07A5F" fillOpacity="0.9" />
        <circle cx="18.6" cy="7.4" r="1.45" fill="#3FA89E" fillOpacity="0.9" />
        <circle cx="18.6" cy="18.6" r="1.45" fill="#5294D0" fillOpacity="0.9" />
        <circle cx="7.4" cy="18.6" r="1.45" fill="#C96B8C" fillOpacity="0.9" />
        {/* Active accent core */}
        <circle
          cx="13"
          cy="13"
          r="3.2"
          fill={isDarkLike ? '#141825' : '#FFF8F0'}
          stroke={accent}
          strokeWidth="1.8"
        />
        <circle cx="13" cy="13" r="1.3" fill={accent} />
      </svg>
    </div>
  );
});

/**
 * Custom medallion icon for "مظهر بوصلة القبلة" (Compass Appearance).
 */
export const CompassAppearanceIcon = memo(function CompassAppearanceIcon({
  isDarkLike,
  size = 34,
}: {
  isDarkLike: boolean;
  size?: number;
}) {
  const ringStroke = isDarkLike ? '#62A4D8' : '#2C6A99';

  return (
    <div
      className="relative flex items-center justify-center rounded-[11px] border shrink-0"
      style={{
        width: size,
        height: size,
        background: isDarkLike
          ? 'linear-gradient(145deg, rgba(55, 119, 168, 0.24) 0%, rgba(20, 24, 37, 0.55) 100%)'
          : 'linear-gradient(145deg, rgba(55, 119, 168, 0.14) 0%, rgba(212, 168, 83, 0.08) 100%)',
        borderColor: isDarkLike
          ? 'rgba(98, 164, 216, 0.32)'
          : 'rgba(55, 119, 168, 0.24)',
        boxShadow: isDarkLike
          ? 'inset 0 1px 0 rgba(255, 255, 255, 0.08)'
          : 'inset 0 1px 0 rgba(255, 255, 255, 0.85)',
      }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.65)}
        height={Math.round(size * 0.65)}
        viewBox="0 0 26 26"
        fill="none"
      >
        <circle cx="13" cy="13" r="9.2" stroke={ringStroke} strokeWidth="1.6" />
        <circle
          cx="13"
          cy="13"
          r="6.8"
          stroke={ringStroke}
          strokeWidth="0.9"
          strokeOpacity="0.45"
          strokeDasharray="1.5 2"
        />
        {/* Cardinal ticks */}
        <path
          d="M13 3.8v1.5M13 20.7v1.5M3.8 13h1.5M20.7 13h1.5"
          stroke={ringStroke}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        {/* Qibla diamond needle */}
        <path d="M16.2 9.8L14.2 14.2L11.8 11.8L16.2 9.8Z" fill="#D4A853" />
        <path
          d="M9.8 16.2L11.8 11.8L14.2 14.2L9.8 16.2Z"
          fill={ringStroke}
          fillOpacity="0.45"
        />
        <circle cx="13" cy="13" r="1.25" fill="#D4A853" />
      </svg>
    </div>
  );
});
