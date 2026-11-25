import { Trash2 } from 'lucide-react';
import { useTheme } from '@/theme/ThemeProvider';
import type { Dhikr } from '@/types';

interface TasbihCardProps {
  dhikr: Dhikr;
  isSelected: boolean;
  onSelect: () => void;
  onDelete?: () => void;
}

export function TasbihCard({ dhikr, isSelected, onSelect, onDelete }: TasbihCardProps) {
  const theme = useTheme();
  const isCustom = dhikr.id.startsWith('custom-');

  const cardBg = isSelected
    ? theme.isGolden
      ? '#262012'
      : theme.mode === 'dark'
        ? '#2B3246'
        : '#FFFFFF'
    : theme.isGolden
      ? '#16130B'
      : theme.mode === 'dark'
        ? '#202534'
        : '#FAF4E8';

  const cardBorder = isSelected
    ? theme.isGolden
      ? '#FFD166'
      : theme.mode === 'dark'
        ? '#D4A853'
        : '#1B4332'
    : theme.isGolden
      ? 'rgba(212, 168, 83, 0.4)'
      : theme.mode === 'dark'
        ? '#353B4E'
        : '#E5DEC9';

  const textColor = theme.isGolden
    ? '#FFF7DF'
    : theme.mode === 'dark'
      ? '#FFFFFF'
      : '#1B4332';

  const metricColor = theme.isGolden
    ? '#FFD166'
    : theme.mode === 'dark'
      ? '#D4A853'
      : '#5D6F66';

  return (
    <div
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`relative shrink-0 w-[172px] min-h-[108px] rounded-[20px] p-3.5 text-start flex flex-col justify-between transition-all cursor-pointer select-none border ${
        isSelected ? 'shadow-md' : 'hover:opacity-95'
      }`}
      style={{
        backgroundColor: cardBg,
        borderColor: cardBorder,
      }}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span
          className="text-[11px] font-extrabold tabular-nums"
          style={{ color: isSelected ? metricColor : theme.textSecondary }}
        >
          {dhikr.count} / {dhikr.targetCount}
        </span>

        {isCustom && onDelete && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="w-7 h-7 -m-1 rounded-full text-red-500 hover:bg-red-500/15 transition-colors flex items-center justify-center cursor-pointer"
            aria-label="حذف الذكر"
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>

      <p
        className="font-quran text-[16px] font-bold line-clamp-2 leading-snug"
        style={{ color: textColor }}
      >
        {dhikr.arabicText}
      </p>

      <div
        className="mt-2 h-1 w-full rounded-full transition-opacity"
        style={{
          backgroundColor: theme.isGolden ? '#FFD166' : dhikr.color,
          opacity: isSelected ? 1 : 0.2,
        }}
      />
    </div>
  );
}
