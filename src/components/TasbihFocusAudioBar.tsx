import { useEffect, useState } from 'react';
import {
  AudioLines,
  ChevronDown,
  ChevronUp,
  Headphones,
  Pause,
  Play,
  Volume1,
  Volume2,
  X,
} from 'lucide-react';
import { useTheme } from '@/theme/useTheme';
import { hapticService } from '@/utils/hapticService';
import {
  TASBIH_CHANT_OPTIONS,
  tasbihLoopService,
  type TasbihLoopMode,
  type TasbihLoopPace,
  type TasbihLoopState,
} from '@/utils/tasbihLoopService';

interface TasbihFocusAudioBarProps {
  activeDhikrArabic: string;
  activeDhikrTransliteration?: string;
  isArabic: boolean;
  vibrationEnabled: boolean;
  fullWidth?: boolean;
}

export function TasbihFocusAudioBar({
  activeDhikrArabic,
  activeDhikrTransliteration,
  isArabic,
  vibrationEnabled,
  fullWidth = false,
}: TasbihFocusAudioBarProps) {
  const theme = useTheme();
  const isGolden = theme.isGolden;
  const isDark = theme.mode === 'dark';

  const [loopState, setLoopState] = useState<TasbihLoopState>(() =>
    tasbihLoopService.getState()
  );
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    return tasbihLoopService.subscribe(setLoopState);
  }, []);

  useEffect(() => {
    tasbihLoopService.setActiveDhikrContext(
      activeDhikrArabic,
      activeDhikrTransliteration
    );
  }, [activeDhikrArabic, activeDhikrTransliteration]);

  // Stop the session loop cleanly when leaving the Tasbih screen
  useEffect(() => {
    return () => {
      tasbihLoopService.stop();
    };
  }, []);

  const surfaceStyle: React.CSSProperties = isGolden
    ? {
        backgroundColor: 'rgba(18, 15, 8, 0.84)',
        borderColor: 'rgba(245, 196, 81, 0.42)',
        color: '#FFF7DF',
      }
    : isDark
      ? {
          backgroundColor: 'rgba(23, 28, 41, 0.86)',
          borderColor: 'rgba(212, 168, 83, 0.30)',
          color: '#FFFFFF',
        }
      : {
          backgroundColor: 'rgba(255, 250, 244, 0.86)',
          borderColor: 'rgba(130, 88, 58, 0.26)',
          color: '#341D13',
        };

  const accentBg = isGolden ? '#F5C451' : isDark ? '#D4A853' : '#B95729';
  const accentText = isGolden || isDark ? '#0B0A07' : '#FFFDF9';
  const mutedText = isGolden
    ? 'rgba(255, 240, 200, 0.72)'
    : isDark
      ? 'rgba(226, 232, 240, 0.72)'
      : 'rgba(85, 50, 32, 0.72)';

  const subtleBtnBg = isGolden
    ? 'rgba(245, 196, 81, 0.14)'
    : isDark
      ? 'rgba(255, 255, 255, 0.08)'
      : 'rgba(185, 87, 41, 0.10)';

  const subtleBorder = isGolden
    ? 'rgba(245, 196, 81, 0.25)'
    : isDark
      ? 'rgba(212, 168, 83, 0.22)'
      : 'rgba(130, 88, 58, 0.18)';

  const volumePct = Math.round(loopState.volume * 100);
  const currentOption = TASBIH_CHANT_OPTIONS.find(
    (c) => c.id === loopState.chantId
  );

  const displayTitle =
    loopState.chantId === 'tasbih_cycle' && loopState.isPlaying
      ? isArabic
        ? loopState.currentPhraseAr
        : loopState.currentPhraseEn
      : isArabic
        ? loopState.chantId === 'active'
          ? loopState.currentPhraseAr
          : currentOption?.labelAr || loopState.currentPhraseAr
        : loopState.chantId === 'active'
          ? loopState.currentPhraseEn
          : currentOption?.labelEn || loopState.currentPhraseEn;

  const modeLabel = (mode: TasbihLoopMode) => {
    if (mode === 'voice_ambient') {
      return isArabic ? 'صوت + خلفية هادئة' : 'Voice & Calm Tone';
    }
    if (mode === 'voice') {
      return isArabic ? 'ترديد صوتي خافت' : 'Soft Voice Only';
    }
    return isArabic ? 'نغمة تأملية هادئة' : 'Ambient Calm Only';
  };

  const paceLabel = (pace: TasbihLoopPace) => {
    if (pace === 'slow') return isArabic ? 'بطيء' : 'Slow';
    if (pace === 'calm') return isArabic ? 'هادئ' : 'Calm';
    return isArabic ? 'منتظم' : 'Steady';
  };

  const triggerHaptic = () => {
    if (vibrationEnabled) {
      hapticService.trigger('select');
    }
  };

  return (
    <div
      className={
        fullWidth
          ? 'w-full relative z-20'
          : 'w-full max-w-[360px] mx-auto px-2.5 sm:px-3 relative z-20'
      }
    >
      {/* Expandable Relaxing Chant Controls Popover */}
      {isExpanded && (
        <div
          className="mb-1.5 rounded-xl border backdrop-blur-xl p-3 shadow-xl surface-card"
          style={surfaceStyle}
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: subtleBtnBg, color: accentBg }}
              >
                <Headphones size={16} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold truncate">
                  {isArabic ? 'التكرار الصوتي الهادئ للتركيز' : 'Focus Chant Audio Loop'}
                </p>
                <p className="text-[11px] truncate" style={{ color: mutedText }}>
                  {isArabic
                    ? 'صوت خافت ومريح يعينك على الخشوع أثناء التسبيح'
                    : 'Low-volume relaxing chant loop to deepen session focus'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:opacity-75 cursor-pointer shrink-0"
              aria-label={isArabic ? 'إغلاق لوحة الصوت' : 'Close audio panel'}
            >
              <X size={16} />
            </button>
          </div>

          {/* Chant Phrases */}
          <div className="mb-3">
            <p className="text-[11px] font-bold mb-1.5" style={{ color: mutedText }}>
              {isArabic ? 'اختر الذكر المتكرر' : 'Select Chant'}
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {TASBIH_CHANT_OPTIONS.map((option) => {
                const selected = loopState.chantId === option.id;
                const isWide = option.id === 'tasbih_cycle';
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic();
                      tasbihLoopService.setChant(option.id);
                    }}
                    className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer truncate ${
                      isWide ? 'col-span-2' : ''
                    }`}
                    style={
                      selected
                        ? {
                            backgroundColor: accentBg,
                            borderColor: accentBg,
                            color: accentText,
                          }
                        : {
                            backgroundColor: subtleBtnBg,
                            borderColor: subtleBorder,
                            color: 'inherit',
                          }
                    }
                  >
                    {isArabic ? option.labelAr : option.labelEn}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Audio Style Mode */}
          <div className="mb-3">
            <p className="text-[11px] font-bold mb-1.5" style={{ color: mutedText }}>
              {isArabic ? 'نمط الصوت' : 'Audio Style'}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {(['voice_ambient', 'voice', 'ambient'] as TasbihLoopMode[]).map((mode) => {
                const selected = loopState.mode === mode;
                const disabled = mode === 'voice' && !loopState.isSpeechSupported;
                return (
                  <button
                    key={mode}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      triggerHaptic();
                      tasbihLoopService.setMode(mode);
                    }}
                    className="min-h-[36px] px-2 py-1 rounded-xl border text-[11px] font-bold transition-all cursor-pointer disabled:opacity-40"
                    style={
                      selected
                        ? {
                            backgroundColor: accentBg,
                            borderColor: accentBg,
                            color: accentText,
                          }
                        : {
                            backgroundColor: subtleBtnBg,
                            borderColor: subtleBorder,
                            color: 'inherit',
                          }
                    }
                  >
                    {modeLabel(mode)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Low Volume & Cadence Pace */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t" style={{ borderColor: subtleBorder }}>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span style={{ color: mutedText }}>
                  {isArabic ? 'مستوى الصوت (هادئ)' : 'Volume (Low)'}
                </span>
                <span className="tabular-nums font-extrabold" style={{ color: accentBg }}>
                  {volumePct}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Volume1 size={14} style={{ color: mutedText }} />
                <input
                  type="range"
                  min={5}
                  max={85}
                  step={1}
                  value={volumePct}
                  onChange={(e) => {
                    tasbihLoopService.setVolume(Number(e.target.value) / 100);
                  }}
                  aria-label={isArabic ? 'مستوى صوت التكرار' : 'Focus chant volume'}
                  className="w-full h-1.5 rounded-full cursor-pointer accent-[#D4A853]"
                />
                <Volume2 size={14} style={{ color: mutedText }} />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold" style={{ color: mutedText }}>
                {isArabic ? 'إيقاع التكرار' : 'Breath Pace'}
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(['slow', 'calm', 'steady'] as TasbihLoopPace[]).map((pace) => {
                  const selected = loopState.pace === pace;
                  return (
                    <button
                      key={pace}
                      type="button"
                      onClick={() => {
                        triggerHaptic();
                        tasbihLoopService.setPace(pace);
                      }}
                      className="min-h-[32px] rounded-lg border text-[11px] font-bold transition-colors cursor-pointer"
                      style={
                        selected
                          ? {
                              backgroundColor: accentBg,
                              borderColor: accentBg,
                              color: accentText,
                            }
                          : {
                              backgroundColor: subtleBtnBg,
                              borderColor: subtleBorder,
                              color: 'inherit',
                            }
                      }
                    >
                      {paceLabel(pace)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slim Single-Row Focus Audio Strip above the Utility Bar */}
      <div
        className="mb-1 rounded-xl border backdrop-blur-xl px-2 py-0.5 flex items-center justify-between gap-1.5 surface-card"
        style={surfaceStyle}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              tasbihLoopService.toggle();
            }}
            className="w-8 h-8 rounded-lg flex items-center justify-center transition-transform active:scale-95 cursor-pointer shrink-0"
            style={
              loopState.isPlaying
                ? { backgroundColor: accentBg, color: accentText }
                : { backgroundColor: subtleBtnBg, color: accentBg }
            }
            aria-label={
              loopState.isPlaying
                ? isArabic
                  ? 'إيقاف صوت الذكر المتكرر'
                  : 'Pause chant audio loop'
                : isArabic
                  ? 'تشغيل صوت ذكر هادئ للتركيز'
                  : 'Play relaxing chant audio loop'
            }
          >
            {loopState.isPlaying ? (
              <Pause size={15} fill="currentColor" />
            ) : (
              <Play size={15} fill="currentColor" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              setIsExpanded((prev) => !prev);
            }}
            className="min-w-0 flex items-center gap-2 text-start cursor-pointer py-1"
          >
            <AudioLines
              size={15}
              className={loopState.isPlaying ? 'animate-pulse shrink-0' : 'shrink-0 opacity-65'}
              style={{ color: loopState.isPlaying ? accentBg : 'currentColor' }}
            />
            <div className="min-w-0 leading-tight">
              <p className="text-xs font-extrabold truncate">
                {loopState.isPlaying
                  ? displayTitle
                  : isArabic
                    ? 'صوت ذكر هادئ للتركيز'
                    : 'Relaxing Focus Chant'}
              </p>
              <p className="text-[10.5px] truncate" style={{ color: mutedText }}>
                {loopState.isPlaying
                  ? `${modeLabel(loopState.mode)} · ${volumePct}%`
                  : isArabic
                    ? `${displayTitle} · صوت خافت ${volumePct}%`
                    : `${displayTitle} · Low ${volumePct}%`}
              </p>
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic();
            setIsExpanded((prev) => !prev);
          }}
          className="h-7 px-2 rounded-lg border flex items-center gap-1 text-[10px] font-bold transition-colors cursor-pointer shrink-0"
          style={{
            backgroundColor: isExpanded ? subtleBtnBg : 'transparent',
            borderColor: subtleBorder,
          }}
          aria-expanded={isExpanded}
          aria-label={isArabic ? 'تخصيص صوت التركيز' : 'Customize focus chant'}
        >
          <span>{isArabic ? 'تخصيص' : 'Options'}</span>
          {isExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </button>
      </div>
    </div>
  );
}
