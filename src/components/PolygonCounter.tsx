import { memo } from 'react';
import { Colors } from '@/constants/colors';
import { useTheme } from '@/theme/ThemeProvider';

interface PolygonCounterProps {
  count: number;
  target?: number;
  size?: number;
  onPress?: () => void;
}

const LOBE_COUNT = 12;
const POLYGON_POINTS = (() => {
  const cx = 50;
  const cy = 50;
  const outerR = 45;
  const innerR = 39;
  const pts: string[] = [];
  for (let i = 0; i < LOBE_COUNT * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / LOBE_COUNT - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
})();

export const PolygonCounter = memo(function PolygonCounter({
  count,
  target,
  size = 90,
  onPress,
}: PolygonCounterProps) {
  const theme = useTheme();
  const isCompleted = target ? count >= target : false;

  const strokeColor = theme.isGolden
    ? isCompleted
      ? '#FFD166'
      : '#D4A853'
    : theme.mode === 'dark'
      ? isCompleted
        ? '#38B28B'
        : '#D4A853'
      : isCompleted
        ? '#2D8B6F'
        : Colors.primary;

  const fillColor = theme.isGolden
    ? isCompleted
      ? '#2E2510'
      : '#1A160C'
    : theme.mode === 'dark'
      ? isCompleted
        ? '#1B3A30'
        : '#1B1F2E'
      : isCompleted
        ? '#ECF7F1'
        : '#FAF4E8';

  const countColor = theme.isGolden
    ? '#FFF7DF'
    : theme.mode === 'dark'
      ? '#FFFFFF'
      : isCompleted
        ? '#1B6D52'
        : '#1B4332';

  const targetColor = theme.isGolden
    ? '#F5C451'
    : theme.mode === 'dark'
      ? '#B9C3BD'
      : '#5D6F66';

  return (
    <button
      type="button"
      onClick={onPress}
      className="relative flex items-center justify-center transition-transform duration-100 active:scale-90 cursor-pointer select-none focus-visible:outline-2"
      style={{ width: size, height: size, touchAction: 'manipulation' }}
      aria-label={`عداد الذكر: ${count}`}
    >
      <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
        <polygon
          points={POLYGON_POINTS}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <circle
          cx={50}
          cy={50}
          r={32}
          fill="none"
          stroke={theme.isGolden ? '#FFD166' : Colors.secondary}
          strokeWidth={1.2}
          strokeDasharray="3 2"
          opacity={0.75}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="text-xl font-extrabold leading-none tabular-nums"
          style={{ color: countColor }}
        >
          {count.toLocaleString('ar-SA')}
        </span>
        {target !== undefined && (
          <span
            className="text-[10px] font-semibold mt-1 tabular-nums"
            style={{ color: targetColor }}
          >
            /{target.toLocaleString('ar-SA')}
          </span>
        )}
      </div>
    </button>
  );
});
