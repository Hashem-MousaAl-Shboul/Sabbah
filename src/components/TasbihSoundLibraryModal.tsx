import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Droplets,
  Gem,
  ListMusic,
  Play,
  Radio,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import { useTheme } from '@/theme/ThemeProvider';
import { hapticService } from '@/utils/hapticService';
import {
  TASBIH_SOUND_LIBRARY,
  soundService,
  type TasbihSoundId,
} from '@/utils/soundService';

interface TasbihSoundLibraryModalProps {
  open: boolean;
  onClose: () => void;
  selectedSoundId: TasbihSoundId;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  isArabic: boolean;
  onSelectSound: (soundId: TasbihSoundId) => void;
  onToggleSound: () => void;
}

function renderPresetIcon(id: TasbihSoundId) {
  switch (id) {
    case 'wood_misbaha':
      return <Trees size={18} />;
    case 'crystal_chime':
      return <Sparkles size={18} />;
    case 'water_drop':
      return <Droplets size={18} />;
    case 'amber_resonance':
      return <Gem size={18} />;
    case 'soft_digital':
      return <Radio size={18} />;
    case 'classic_bead':
    default:
      return <Waves size={18} />;
  }
}

export function TasbihSoundLibraryModal({
  open,
  onClose,
  selectedSoundId,
  soundEnabled,
  vibrationEnabled,
  isArabic,
  onSelectSound,
  onToggleSound,
}: TasbihSoundLibraryModalProps) {
  const theme = useTheme();
  const [previewingId, setPreviewingId] = useState<TasbihSoundId | 'completion' | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (!open) return null;

  const isGolden = theme.isGolden;

  const flashPreview = (id: TasbihSoundId | 'completion') => {
    setPreviewingId(id);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setPreviewingId(null);
    }, 320);
  };

  const handlePreviewTap = (
    e: React.MouseEvent,
    id: TasbihSoundId
  ) => {
    e.stopPropagation();
    soundService.previewSound(id);
    if (vibrationEnabled) {
      hapticService.trigger('tap');
    }
    flashPreview(id);
  };

  const handleSelectPreset = (id: TasbihSoundId) => {
    soundService.setTapSound(id);
    soundService.previewSound(id);
    if (vibrationEnabled) {
      hapticService.trigger('select');
    }
    flashPreview(id);
    onSelectSound(id);
  };

  const handlePreviewCompletion = () => {
    soundService.setTapSound(selectedSoundId);
    soundService.playCompletionSync();
    if (vibrationEnabled) {
      hapticService.trigger('milestone');
    }
    flashPreview('completion');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isArabic ? 'مكتبة أصوات التسبيح' : 'Tasbih Sound Library'}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] max-h-[88vh] flex flex-col rounded-t-[28px] sm:rounded-[28px] shadow-2xl border overflow-hidden"
        style={{
          backgroundColor: theme.card,
          color: theme.text,
          borderColor: theme.border,
        }}
      >
        {/* Modal Header */}
        <div
          className="px-5 pt-5 pb-3.5 border-b flex items-start justify-between gap-3"
          style={{ borderColor: theme.border }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: isGolden
                  ? 'rgba(245, 196, 81, 0.16)'
                  : 'rgba(212, 168, 83, 0.16)',
                color: theme.accent,
              }}
            >
              <ListMusic size={20} />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-extrabold leading-tight truncate">
                {isArabic ? 'مكتبة أصوات التسبيح' : 'Tasbih Sound Library'}
              </h3>
              <p
                className="text-xs mt-0.5 leading-snug"
                style={{ color: theme.textSecondary }}
              >
                {isArabic
                  ? 'اختر نغمة النقرة المفضلة أو استمع للمعاينة قبل الاعتماد'
                  : 'Choose your preferred tap tone or preview any sound'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer shrink-0"
            aria-label={isArabic ? 'إغلاق' : 'Close'}
          >
            <X size={18} />
          </button>
        </div>

        {/* Master Sound Status Strip */}
        <div
          className="px-5 py-2.5 border-b flex items-center justify-between gap-3"
          style={{
            borderColor: theme.border,
            backgroundColor: theme.cardElevated,
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {soundEnabled ? (
              <Volume2 size={16} style={{ color: theme.accent }} />
            ) : (
              <VolumeX size={16} style={{ color: theme.textSecondary }} />
            )}
            <span className="text-xs font-bold truncate">
              {soundEnabled
                ? isArabic
                  ? 'صوت النقرة مفعّل أثناء التسبيح'
                  : 'Tap sound is active while counting'
                : isArabic
                  ? 'صوت التسبيح مكتوم حالياً'
                  : 'Tap sound is currently muted'}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            className="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer shrink-0"
            style={
              soundEnabled
                ? {
                    backgroundColor: theme.accent,
                    borderColor: theme.accent,
                    color: isGolden ? '#0B0A07' : '#171C29',
                  }
                : {
                    borderColor: theme.border,
                    color: theme.text,
                  }
            }
          >
            {soundEnabled
              ? isArabic
                ? 'مفعّل'
                : 'On'
              : isArabic
                ? 'تشغيل'
                : 'Enable'}
          </button>
        </div>

        {/* Preset List */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-2.5">
          {TASBIH_SOUND_LIBRARY.map((preset) => {
            const isSelected = selectedSoundId === preset.id;
            const isPreviewing = previewingId === preset.id;

            return (
              <div
                key={preset.id}
                role="button"
                tabIndex={0}
                onClick={() => handleSelectPreset(preset.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectPreset(preset.id);
                  }
                }}
                aria-pressed={isSelected}
                className="w-full rounded-2xl border p-3 flex items-center gap-3 transition-all duration-150 cursor-pointer text-start"
                style={{
                  backgroundColor: isSelected
                    ? isGolden
                      ? 'rgba(245, 196, 81, 0.14)'
                      : 'rgba(212, 168, 83, 0.14)'
                    : theme.cardElevated,
                  borderColor: isSelected ? theme.accent : theme.border,
                }}
              >
                {/* Icon */}
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150"
                  style={{
                    backgroundColor: isSelected
                      ? theme.accent
                      : 'rgba(148, 163, 184, 0.14)',
                    color: isSelected
                      ? isGolden
                        ? '#0B0A07'
                        : '#171C29'
                      : theme.accent,
                    transform: isPreviewing ? 'scale(1.08)' : 'scale(1)',
                  }}
                >
                  {renderPresetIcon(preset.id)}
                </div>

                {/* Title & Description */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold truncate">
                      {isArabic ? preset.nameAr : preset.nameEn}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0"
                      style={{
                        backgroundColor: isSelected
                          ? 'rgba(212, 168, 83, 0.24)'
                          : 'rgba(148, 163, 184, 0.15)',
                        color: isSelected ? theme.accent : theme.textSecondary,
                      }}
                    >
                      {isArabic ? preset.badgeAr : preset.badgeEn}
                    </span>
                  </div>
                  <p
                    className="text-[11px] mt-0.5 leading-snug line-clamp-2"
                    style={{ color: theme.textSecondary }}
                  >
                    {isArabic ? preset.descriptionAr : preset.descriptionEn}
                  </p>
                </div>

                {/* Preview & Selected Check */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => handlePreviewTap(e, preset.id)}
                    className="w-9 h-9 rounded-xl border flex items-center justify-center transition-transform duration-150 active:scale-90 cursor-pointer"
                    style={{
                      borderColor: isPreviewing ? theme.accent : theme.border,
                      backgroundColor: isPreviewing
                        ? 'rgba(212, 168, 83, 0.2)'
                        : 'transparent',
                      color: isPreviewing ? theme.accent : theme.text,
                    }}
                    aria-label={
                      isArabic
                        ? `معاينة ${preset.nameAr}`
                        : `Preview ${preset.nameEn}`
                    }
                    title={isArabic ? 'استماع للمعاينة' : 'Preview sound'}
                  >
                    {isPreviewing ? <Volume2 size={15} /> : <Play size={14} />}
                  </button>

                  {isSelected && (
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center"
                      style={{
                        backgroundColor: theme.accent,
                        color: isGolden ? '#0B0A07' : '#171C29',
                      }}
                      aria-hidden="true"
                    >
                      <Check size={14} strokeWidth={3} />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div
          className="px-4 py-3.5 border-t flex items-center gap-2.5"
          style={{ borderColor: theme.border }}
        >
          <button
            type="button"
            onClick={handlePreviewCompletion}
            className="px-3.5 py-2.5 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer"
            style={{
              borderColor:
                previewingId === 'completion' ? theme.accent : theme.border,
              color:
                previewingId === 'completion' ? theme.accent : theme.text,
            }}
          >
            <Sparkles size={14} style={{ color: theme.accent }} />
            <span>
              {isArabic ? 'تجربة نغمة الإتمام' : 'Test Completion Chime'}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm font-extrabold hover:opacity-90 transition-opacity cursor-pointer"
            style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
          >
            {isArabic ? 'تم' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}
