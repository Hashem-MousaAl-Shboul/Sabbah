import { memo } from 'react';
import { toArabicDigits } from '@/utils/quranApi';

interface IslamicStarEmblemProps {
  accent: string;
  bg?: string;
  size?: number;
  number?: number;
  variant?: 'number' | 'ornament';
}

/**
 * Geometric 8-pointed Rub-el-Hizb Islamic medallion used for Surah numbers
 * and Mushaf Surah banner ornaments across Light, Dark, and Golden themes.
 */
export const IslamicStarEmblem = memo(function IslamicStarEmblem({
  accent,
  bg = 'transparent',
  size = 46,
  number,
  variant = 'number',
}: IslamicStarEmblemProps) {
  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="absolute inset-0 m-auto"
      >
        {/* Soft inner octagram background */}
        <rect
          x="10"
          y="10"
          width="28"
          height="28"
          rx="3.5"
          fill={bg}
          stroke={accent}
          strokeWidth="1.5"
          strokeOpacity="0.72"
        />
        <rect
          x="10"
          y="10"
          width="28"
          height="28"
          rx="3.5"
          transform="rotate(45 24 24)"
          fill={bg}
          stroke={accent}
          strokeWidth="1.5"
          strokeOpacity="0.72"
        />
        {/* Inner framing ring */}
        <circle
          cx="24"
          cy="24"
          r={variant === 'ornament' ? '9.5' : '12.5'}
          stroke={accent}
          strokeWidth="1.1"
          strokeOpacity="0.45"
        />
        {variant === 'ornament' && (
          <>
            <rect
              x="19.5"
              y="19.5"
              width="9"
              height="9"
              rx="1.5"
              transform="rotate(45 24 24)"
              fill={accent}
              fillOpacity="0.22"
              stroke={accent}
              strokeWidth="1.2"
            />
            <circle cx="24" cy="24" r="2.3" fill={accent} />
          </>
        )}
      </svg>

      {variant === 'number' && number !== undefined && (
        <span
          className="relative z-10 text-xs font-extrabold tabular-nums leading-none"
          style={{ color: accent }}
        >
          {toArabicDigits(number)}
        </span>
      )}
    </div>
  );
});
