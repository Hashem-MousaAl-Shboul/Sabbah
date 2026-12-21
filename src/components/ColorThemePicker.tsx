import React, { useRef } from 'react';
import { Check, ImagePlus, X } from 'lucide-react';
import {
  BACKGROUND_THEMES,
  COLOR_THEMES,
  type BackgroundThemeKey,
} from '@/theme/themeTokens';
import { useTheme } from '@/theme/useTheme';
import { useTasbihStore, type AppSettings } from '@/hooks/useTasbihStore';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useDialog } from '@/hooks/useDialog';
import { hapticService } from '@/utils/hapticService';
import {
  DEFAULT_TASBIH_CHARACTER_ID,
  TASBIH_CHARACTERS,
} from '@/constants/tasbihCharacters';
import { TasbihCharacterPreview } from '@/components/TasbihCharacterPreview';

interface ColorThemePickerProps {
  visible: boolean;
  onClose: () => void;
}

const ACCENT_LIST: { id: AppSettings['colorTheme']; labelKey: string; color: string }[] = [
  { id: 'gold', labelKey: 'gold', color: COLOR_THEMES.gold.start },
  { id: 'blue', labelKey: 'blue', color: COLOR_THEMES.blue.start },
  { id: 'green', labelKey: 'green', color: COLOR_THEMES.green.start },
  { id: 'purple', labelKey: 'purple', color: COLOR_THEMES.purple.start },
  { id: 'teal', labelKey: 'teal', color: COLOR_THEMES.teal.start },
  { id: 'rose', labelKey: 'rose', color: COLOR_THEMES.rose.start },
];

export function ColorThemePicker({ visible, onClose }: ColorThemePickerProps) {
  const { settings, updateSettings } = useTasbihStore();
  const { t, currentLanguage } = useLanguageStore();
  const { showToast } = useDialog();
  const theme = useTheme();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!visible) return null;

  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const isDarkLike = theme.mode === 'dark' || theme.isGolden;
  const activeCharacterId = settings.tasbihCharacterId || DEFAULT_TASBIH_CHARACTER_ID;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      showToast(t('galleryPickerError') || 'يرجى اختيار صورة أصغر من 3 ميجابايت', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateSettings({
          backgroundTheme: 'custom',
          customBackgroundUri: reader.result,
        });
        showToast(t('done') || 'تم تحديث الخلفية', 'success');
      }
    };
    reader.onerror = () => {
      showToast(t('galleryPickerError') || 'تعذر قراءة الصورة', 'error');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[360px] max-h-[82vh] overflow-y-auto rounded-t-[20px] sm:rounded-[20px] p-3 shadow-2xl border"
        style={{
          backgroundColor: theme.card,
          color: theme.text,
          borderColor: theme.border,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-extrabold">{t('selectColorTheme') || 'تخصيص المظهر'}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close') || 'إغلاق'}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tasbih Cartoon Character Designs */}
        <div className="mb-4">
          <div className="flex items-baseline justify-between gap-2 mb-2">
            <p className="text-[11px] font-bold" style={{ color: theme.textSecondary }}>
              {isArabic ? 'شخصية شاشة التسبيح' : 'Tasbih Scene Character'}
            </p>
            <span className="text-[10.5px] font-semibold" style={{ color: theme.accent }}>
              {isArabic ? 'استبدال فوري' : 'Instant swap'}
            </span>
          </div>

          <div
            role="radiogroup"
            aria-label={isArabic ? 'اختيار شخصية شاشة التسبيح' : 'Select Tasbih character'}
            className="grid grid-cols-2 sm:grid-cols-3 gap-2"
          >
            {TASBIH_CHARACTERS.map((char) => {
              const active = activeCharacterId === char.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    if (settings.vibration) {
                      hapticService.trigger('select');
                    }
                    updateSettings({ tasbihCharacterId: char.id });
                  }}
                  className="relative min-h-[96px] flex flex-col items-center justify-center gap-1.5 p-2.5 rounded-2xl border transition-all duration-150 cursor-pointer text-center active:scale-[0.98]"
                  style={{
                    borderColor: active ? theme.accent : theme.border,
                    backgroundColor: active
                      ? theme.primaryLight
                      : isDarkLike
                        ? 'rgba(255, 255, 255, 0.02)'
                        : 'rgba(255, 255, 255, 0.45)',
                    boxShadow: active
                      ? `0 6px 18px -10px ${theme.accent}`
                      : undefined,
                  }}
                >
                  {active && (
                    <span
                      className="absolute top-1.5 end-1.5 w-4 h-4 rounded-full flex items-center justify-center shadow-xs"
                      style={{
                        backgroundColor: theme.accent,
                        color: theme.isGolden ? '#0B0A07' : '#FFFFFF',
                      }}
                    >
                      <Check size={10} strokeWidth={3} />
                    </span>
                  )}

                  <TasbihCharacterPreview
                    characterId={char.id}
                    isDarkLike={isDarkLike}
                    size={46}
                  />

                  <div className="min-w-0 w-full">
                    <p
                      className="text-[11px] font-extrabold truncate"
                      style={{ color: active ? theme.accent : theme.text }}
                    >
                      {isArabic ? char.nameAr : char.nameEn}
                    </p>
                    <p
                      className="text-[9.5px] leading-tight truncate mt-0.5"
                      style={{ color: theme.textSecondary }}
                    >
                      {isArabic ? char.subtitleAr : char.subtitleEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Accent Colors */}
        <p className="text-[11px] font-bold mb-2" style={{ color: theme.textSecondary }}>
          {t('accentColors') || 'اللون الرئيسي'}
        </p>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {ACCENT_LIST.map((item) => {
            const active = settings.colorTheme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (settings.vibration) {
                    hapticService.trigger('select');
                  }
                  updateSettings({ colorTheme: item.id });
                }}
                className="min-h-[36px] flex items-center gap-1.5 p-2 rounded-xl border transition-all cursor-pointer"
                style={{
                  borderColor: active ? theme.accent : theme.border,
                  backgroundColor: active ? theme.primaryLight : 'transparent',
                  fontWeight: active ? 700 : 500,
                }}
              >
                <span
                  className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: item.color }}
                >
                  {active && <Check size={10} color="#FFFFFF" strokeWidth={3} />}
                </span>
                <span className="text-[11px] truncate">{t(item.labelKey) || item.id}</span>
              </button>
            );
          })}
        </div>

        {/* Background Themes */}
        <p className="text-[11px] font-bold mb-2" style={{ color: theme.textSecondary }}>
          {t('backgroundThemes') || 'خلفية التطبيق'}
        </p>
        <div className="grid grid-cols-2 gap-2 mb-3">
          {(Object.keys(BACKGROUND_THEMES) as BackgroundThemeKey[]).map((key) => {
            if (key === 'custom') return null;
            const bg = BACKGROUND_THEMES[key];
            const active = settings.backgroundTheme === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  if (settings.vibration) {
                    hapticService.trigger('select');
                  }
                  updateSettings({ backgroundTheme: key });
                }}
                className="min-h-[36px] flex items-center justify-between p-2 rounded-xl border transition-all cursor-pointer"
                style={{
                  borderColor: active ? theme.accent : theme.border,
                  backgroundColor: active ? theme.primaryLight : 'transparent',
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-5 h-5 rounded-lg border border-black/15 shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${bg.colors[0]}, ${bg.colors[1]})`,
                    }}
                  />
                  <span className="text-[11px] font-semibold truncate">{t(bg.nameKey) || key}</span>
                </div>
                {active && <Check size={13} color={theme.accent} className="shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Custom Image Upload */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full min-h-[36px] flex items-center justify-center gap-2 p-2.5 rounded-xl border border-dashed transition-colors cursor-pointer"
          style={{
            borderColor: settings.backgroundTheme === 'custom' ? theme.accent : theme.border,
            backgroundColor:
              settings.backgroundTheme === 'custom' ? theme.primaryLight : 'transparent',
            color: settings.backgroundTheme === 'custom' ? theme.accent : theme.text,
          }}
        >
          <ImagePlus size={16} />
          <span className="text-xs font-semibold">{t('chooseFromGallery') || 'اختر صورة خلفية'}</span>
        </button>
      </div>
    </div>
  );
}

