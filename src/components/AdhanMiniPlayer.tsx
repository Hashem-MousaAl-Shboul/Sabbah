import { BellRing, Loader2, Pause, Play, X } from 'lucide-react';
import { useAdhanStore } from '@/hooks/useAdhanStore';
import { useQuranAudio } from '@/hooks/useQuranAudio';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTheme } from '@/theme/useTheme';
import { formatAudioClock, getMuezzinById } from '@/utils/adhanAudioService';

interface AdhanMiniPlayerProps {
  onOpenAdhan: () => void;
  hidden?: boolean;
}

export function AdhanMiniPlayer({ onOpenAdhan, hidden = false }: AdhanMiniPlayerProps) {
  const {
    isAdhanPlaying,
    isAdhanPaused,
    isAdhanLoading,
    playingMuezzinId,
    adhanCurrentTime,
    adhanDuration,
    toggleMuezzinPlayback,
    stopAdhan,
  } = useAdhanStore();
  const { currentSurah } = useQuranAudio();
  const { currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const theme = useTheme();

  if (hidden || !playingMuezzinId || (!isAdhanPlaying && !isAdhanPaused && !isAdhanLoading)) {
    return null;
  }

  const muezzin = getMuezzinById(playingMuezzinId);
  const progressPct =
    adhanDuration > 0 ? Math.min(100, (adhanCurrentTime / adhanDuration) * 100) : 0;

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

  // Stack cleanly above QuranMiniPlayer if a Surah is also loaded in the bar
  const bottomOffsetClass = currentSurah ? 'bottom-[114px]' : 'bottom-[58px]';

  return (
    <div
      className={`fixed ${bottomOffsetClass} left-1/2 -translate-x-1/2 z-30 w-[calc(100%-18px)] max-w-[390px]`}
    >
      <div
        className="rounded-[15px] surface-card border overflow-hidden backdrop-blur-md"
        style={{
          backgroundColor: bg,
          borderColor: borderCol,
        }}
      >
        <div className="w-full h-0.5 bg-black/15">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundColor: isGolden ? '#FFD166' : '#D4A853',
            }}
          />
        </div>

        <div className="px-2.5 py-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenAdhan}
            className="flex items-center gap-2 flex-1 min-w-0 text-start cursor-pointer"
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{
                backgroundColor: isGolden
                  ? 'rgba(245, 196, 81, 0.22)'
                  : 'rgba(212, 168, 83, 0.2)',
              }}
            >
              <BellRing
                size={15}
                strokeWidth={2.1}
                color={isGolden ? '#FFD166' : '#D4A853'}
              />
            </div>
            <div className="min-w-0">
              <p
                className="text-xs font-bold truncate"
                style={{ color: isGolden ? '#FFF7DF' : isDark ? '#FFFFFF' : '#1B4332' }}
              >
                {isArabic ? muezzin.nameAr : muezzin.nameEn}
              </p>
              <p
                className="text-[10px] truncate tabular-nums"
                style={{ color: isGolden ? '#F5C451' : isDark ? '#DCEBE4' : '#5D6F66' }}
              >
                {isAdhanLoading
                  ? isArabic
                    ? 'جاري تحميل الأذان...'
                    : 'Loading Adhan...'
                  : adhanDuration > 0
                    ? `${formatAudioClock(adhanCurrentTime)} / ${formatAudioClock(adhanDuration)}`
                    : isArabic
                      ? muezzin.originAr
                      : muezzin.originEn}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => void toggleMuezzinPlayback(muezzin.id)}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              style={{
                backgroundColor: isGolden ? '#FFD166' : '#D4A853',
                color: isGolden ? '#0B0A07' : '#173B2D',
              }}
              aria-label={isAdhanPlaying ? (isArabic ? 'إيقاف مؤقت' : 'Pause') : isArabic ? 'تشغيل' : 'Play'}
            >
              {isAdhanLoading ? (
                <Loader2 size={15} strokeWidth={2.2} className="animate-spin" />
              ) : isAdhanPlaying ? (
                <Pause size={15} fill="currentColor" strokeWidth={1.8} />
              ) : (
                <Play size={15} fill="currentColor" strokeWidth={1.8} className="ms-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={stopAdhan}
              className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/10 active:scale-95 transition-all cursor-pointer"
              style={{ color: isGolden ? '#F5C451' : isDark ? '#FFFFFF' : '#5D6F66' }}
              aria-label={isArabic ? 'إيقاف الأذان' : 'Stop Adhan'}
            >
              <X size={15} strokeWidth={2.1} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
