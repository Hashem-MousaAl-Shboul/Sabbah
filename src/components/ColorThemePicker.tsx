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
  const { t } = useLanguageStore();
  const { showToast } = useDialog();
  const theme = useTheme();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!visible) return null;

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
        className="w-full max-w-[460px] max-h-[85vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl border"
        style={{
          backgroundColor: theme.card,
          color: theme.text,
          borderColor: theme.border,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-extrabold">{t('selectColorTheme') || 'تخصيص المظهر'}</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Accent Colors */}
        <p className="text-xs font-bold mb-2.5" style={{ color: theme.textSecondary }}>
          {t('accentColors') || 'اللون الرئيسي'}
        </p>
        <div className="grid grid-cols-3 gap-2.5 mb-6">
          {ACCENT_LIST.map((item) => {
            const active = settings.colorTheme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => updateSettings({ colorTheme: item.id })}
                className="flex items-center gap-2 p-2.5 rounded-xl border transition-all cursor-pointer"
                style={{
                  borderColor: active ? theme.accent : theme.border,
                  backgroundColor: active ? theme.primaryLight : 'transparent',
                  fontWeight: active ? 700 : 500,
                }}
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: item.color }}
                >
                  {active && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                </span>
                <span className="text-xs truncate">{t(item.labelKey) || item.id}</span>
              </button>
            );
          })}
        </div>

        {/* Background Themes */}
        <p className="text-xs font-bold mb-2.5" style={{ color: theme.textSecondary }}>
          {t('backgroundThemes') || 'خلفية التطبيق'}
        </p>
        <div className="grid grid-cols-2 gap-2.5 mb-4">
          {(Object.keys(BACKGROUND_THEMES) as BackgroundThemeKey[]).map((key) => {
            if (key === 'custom') return null;
            const bg = BACKGROUND_THEMES[key];
            const active = settings.backgroundTheme === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => updateSettings({ backgroundTheme: key })}
                className="flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer"
                style={{
                  borderColor: active ? theme.accent : theme.border,
                  backgroundColor: active ? theme.primaryLight : 'transparent',
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-6 h-6 rounded-lg border border-black/15 shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${bg.colors[0]}, ${bg.colors[1]})`,
                    }}
                  />
                  <span className="text-xs font-semibold truncate">{t(bg.nameKey) || key}</span>
                </div>
                {active && <Check size={14} color={theme.accent} className="shrink-0" />}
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
          className="w-full flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed transition-colors cursor-pointer"
          style={{
            borderColor: settings.backgroundTheme === 'custom' ? theme.accent : theme.border,
            backgroundColor:
              settings.backgroundTheme === 'custom' ? theme.primaryLight : 'transparent',
            color: settings.backgroundTheme === 'custom' ? theme.accent : theme.text,
          }}
        >
          <ImagePlus size={18} />
          <span className="text-sm font-semibold">{t('chooseFromGallery') || 'اختر صورة خلفية'}</span>
        </button>
      </div>
    </div>
  );
}
