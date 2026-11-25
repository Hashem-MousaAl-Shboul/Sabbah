import { useState } from 'react';
import { useTheme } from '@/theme/ThemeProvider';

interface MisbahaCounterProps {
  onTap: () => void;
  disabled?: boolean;
  count: number;
  targetCount: number;
  accentColor?: string;
}

export function MisbahaCounter({
  onTap,
  disabled,
  count,
  targetCount,
  accentColor,
}: MisbahaCounterProps) {
  const theme = useTheme();
  const [pressed, setPressed] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);

  const ringColor = theme.isGolden
    ? '#FFD166'
    : accentColor || theme.primary || '#D4A853';
  const trackStroke = theme.isGolden
    ? 'rgba(245, 196, 81, 0.28)'
    : 'rgba(212, 168, 83, 0.2)';
  const progress = targetCount > 0 ? Math.min(1, count / targetCount) : 0;
  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const handleClick = () => {
    if (disabled) return;
    setPressed(true);
    setRippleKey((k) => k + 1);
    onTap();
    window.setTimeout(() => setPressed(false), 120);
  };

  return (
    <div className="relative flex items-center justify-center my-2 select-none">
      {/* Subtle outer glow */}
      <div
        className="absolute w-[224px] h-[224px] rounded-full blur-2xl opacity-25 pointer-events-none transition-all duration-300"
        style={{ backgroundColor: ringColor }}
      />

      {/* Tactile ripple feedback on tap */}
      {rippleKey > 0 && (
        <span
          key={rippleKey}
          className="absolute w-[184px] h-[184px] rounded-full pointer-events-none animate-ping opacity-20"
          style={{ border: `2px solid ${ringColor}` }}
          aria-hidden="true"
        />
      )}

      {/* Circular progress SVG ring */}
      <svg
        width={214}
        height={214}
        viewBox="0 0 214 214"
        className="absolute pointer-events-none -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={107}
          cy={107}
          r={radius}
          fill="none"
          stroke={trackStroke}
          strokeWidth={6}
        />
        <circle
          cx={107}
          cy={107}
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{ transition: 'stroke-dashoffset 200ms ease-out' }}
        />
      </svg>

      {/* Main tappable misbaha medallion */}
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        aria-label="سبّح - اضغط للعد"
        className={`relative w-[176px] h-[176px] rounded-full overflow-hidden shadow-2xl border-4 flex items-center justify-center transition-transform duration-100 cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-[#FFD166] ${
          pressed ? 'scale-95' : 'hover:scale-[1.02]'
        }`}
        style={{
          touchAction: 'manipulation',
          borderColor: theme.isGolden ? '#FFD166' : 'rgba(212, 168, 83, 0.6)',
          background: theme.isGolden
            ? 'radial-gradient(circle at 30% 30%, #2D2410, #0B0A07)'
            : 'radial-gradient(circle at 30% 30%, #245742, #123126)',
        }}
      >
        <img
          src="/assets/images/tasbih-misbaha-hero.png"
          alt="مسبحة إسلامية"
          className="w-full h-full object-cover opacity-90 pointer-events-none"
        />
        <div
          className="absolute inset-0 flex flex-col items-center justify-end pb-4"
          style={{
            background: theme.isGolden
              ? 'linear-gradient(to top, rgba(11, 10, 7, 0.88), transparent)'
              : 'linear-gradient(to top, rgba(15, 38, 29, 0.8), transparent)',
          }}
        >
          <span
            className="text-[28px] font-extrabold drop-shadow leading-none tabular-nums"
            style={{ color: theme.isGolden ? '#FFF7DF' : '#FFFFFF' }}
          >
            {count.toLocaleString('ar-SA')}
          </span>
          <span
            className="text-[11px] font-semibold mt-1 tabular-nums"
            style={{ color: theme.isGolden ? '#FFD166' : '#F2D99D' }}
          >
            / {targetCount.toLocaleString('ar-SA')}
          </span>
        </div>
      </button>
    </div>
  );
}
