import { BookOpenText, Loader2, Pause, Play, X } from 'lucide-react';
import { useQuranAudio } from '@/hooks/useQuranAudio';
import { useReciterStore } from '@/hooks/useReciterStore';
import { RECITER_NAMES } from '@/utils/ttsService';
import { toArabicDigits } from '@/utils/quranApi';
import { getSurahByNumber } from '@/utils/quranData';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTheme } from '@/theme/ThemeProvider';

interface QuranMiniPlayerProps {
  onOpenReader: (surahNumber: number) => void;
}

export function QuranMiniPlayer({ onOpenReader }: QuranMiniPlayerProps) {
  const {
    currentSurah,
    currentAyah,
    totalAyahs,
    isPlaying,
    isLoading,
    position,
    duration,
    togglePlayPause,
    stop,
  } = useQuranAudio();
  const { selectedReciter } = useReciterStore();
  const { t } = useLanguageStore();
  const theme = useTheme();

  if (!currentSurah) return null;

  const surah = getSurahByNumber(currentSurah);
  const ayahFraction = duration > 0 ? Math.min(1, position / duration) : 0;
  const progressPct =
    totalAyahs > 0 && currentAyah
      ? Math.min(100, ((currentAyah - 1 + ayahFraction) / totalAyahs) * 100)
      : duration > 0
        ? Math.min(100, (position / duration) * 100)
        : 0;
  const isGolden = theme.isGolden;
  const isDark = theme.mode === 'dark';

  const bg = isGolden
    ? 'rgba(26, 22, 12, 0.97)'
    : isDark
      ? 'rgba(27, 67, 50, 0.96)'
      : 'rgba(255, 255, 255, 0.97)';
  const borderCol = isGolden
    ? '#F5C451'
    : isDark
      ? 'rgba(212, 168, 83, 0.35)'
      : '#D9E1DC';

  return (
    <div className="fixed bottom-[86px] left-1/2 -translate-x-1/2 z-30 w-[calc(100%-24px)] max-w-[540px]">
      <div
        className="rounded-2xl shadow-xl border overflow-hidden backdrop-blur-md"
        style={{
          backgroundColor: bg,
          borderColor: borderCol,
        }}
      >
        {/* Top thin progress bar */}
        <div className="w-full h-1 bg-black/20">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundColor: isGolden ? '#FFD166' : '#D4A853',
            }}
          />
        </div>

        <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onOpenReader(currentSurah)}
            className="flex items-center gap-2.5 flex-1 min-w-0 text-start cursor-pointer"
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: isGolden
                  ? 'rgba(245, 196, 81, 0.22)'
                  : 'rgba(212, 168, 83, 0.2)',
              }}
            >
              <BookOpenText size={18} strokeWidth={2.1} color={isGolden ? '#FFD166' : '#D4A853'} />
            </div>
            <div className="min-w-0">
              <p
                className="text-sm font-bold truncate"
                style={{ color: isGolden ? '#FFF7DF' : isDark ? '#FFFFFF' : '#1B4332' }}
              >
                {t('surah')} {surah?.name ?? currentSurah}
              </p>
              <p
                className="text-[11px] truncate tabular-nums"
                style={{ color: isGolden ? '#F5C451' : isDark ? '#DCEBE4' : '#5D6F66' }}
              >
                {RECITER_NAMES[selectedReciter]}
                {currentAyah && totalAyahs > 0
                  ? ` · الآية ${toArabicDigits(currentAyah)} / ${toArabicDigits(totalAyahs)}`
                  : ''}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={togglePlayPause}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              style={{
                backgroundColor: isGolden ? '#FFD166' : '#D4A853',
                color: isGolden ? '#0B0A07' : '#173B2D',
              }}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            >
              {isLoading ? (
                <Loader2 size={17} strokeWidth={2.2} className="animate-spin" />
              ) : isPlaying ? (
                <Pause size={17} fill="currentColor" strokeWidth={1.8} />
              ) : (
                <Play size={17} fill="currentColor" strokeWidth={1.8} className="ms-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={stop}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-black/10 active:scale-95 transition-all cursor-pointer"
              style={{ color: isGolden ? '#F5C451' : isDark ? '#FFFFFF' : '#5D6F66' }}
              aria-label={t('closePlayer') || 'إغلاق المشغل'}
            >
              <X size={17} strokeWidth={2.1} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
