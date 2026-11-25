import { Check, X } from 'lucide-react';
import { ARROW_COLOR_LIST, DIAL_STYLE_LIST } from '@/constants/compassThemes';
import { useCompassStyleStore } from '@/hooks/useCompassStyleStore';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTheme } from '@/theme/ThemeProvider';
import { hapticService } from '@/utils/hapticService';

interface CompassStylePickerProps {
  visible: boolean;
  onClose: () => void;
}

export function CompassStylePicker({ visible, onClose }: CompassStylePickerProps) {
  const { dialStyle, arrowColor, setDialStyle, setArrowColor } = useCompassStyleStore();
  const { t } = useLanguageStore();
  const theme = useTheme();

  if (!visible) return null;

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
          <div>
            <h3 className="text-lg font-extrabold">{t('selectCompassStyle') || 'مظهر البوصلة'}</h3>
            <p className="text-xs" style={{ color: theme.textSecondary }}>
              {t('compassStyleDescription') || 'اختر تصميم القرص ولون مؤشر القبلة'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              hapticService.trigger('select');
              onClose();
            }}
            aria-label={t('close') || 'إغلاق'}
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
          >
            <X size={18} />
          </button>
        </div>

        <p className="text-xs font-bold mb-2.5" style={{ color: theme.textSecondary }}>
          {t('dialStyle') || 'نمط القرص'}
        </p>
        <div className="grid grid-cols-2 gap-2.5 mb-5">
          {DIAL_STYLE_LIST.map((style) => {
            const active = dialStyle === style.id;
            const [c1, c2] = theme.isDarkLike ? style.faceGradientDark : style.faceGradientLight;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => {
                  hapticService.trigger('select');
                  setDialStyle(style.id);
                }}
                className="min-h-[48px] flex items-center gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                style={{
                  borderColor: active ? theme.accent : theme.border,
                  backgroundColor: active ? theme.primaryLight : 'transparent',
                  fontWeight: active ? 700 : 500,
                }}
              >
                <span
                  className="w-8 h-8 rounded-full border-2 shrink-0 flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${c1}, ${c2})`,
                    borderColor: style.ringGradient[0],
                  }}
                >
                  {active && <Check size={14} color={theme.accent} strokeWidth={3} />}
                </span>
                <span className="text-xs truncate">{t(style.labelKey) || style.id}</span>
              </button>
            );
          })}
        </div>

        <p className="text-xs font-bold mb-2.5" style={{ color: theme.textSecondary }}>
          {t('arrowColor') || 'لون سهم القبلة'}
        </p>
        <div className="grid grid-cols-3 gap-2.5">
          {ARROW_COLOR_LIST.map((opt) => {
            const active = arrowColor === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  hapticService.trigger('select');
                  setArrowColor(opt.id);
                }}
                className="min-h-[44px] flex items-center gap-2 p-2.5 rounded-xl border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                style={{
                  borderColor: active ? theme.accent : theme.border,
                  backgroundColor: active ? theme.primaryLight : 'transparent',
                  fontWeight: active ? 700 : 500,
                }}
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: opt.color }}
                >
                  {active && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                </span>
                <span className="text-xs truncate">{t(opt.labelKey) || opt.id}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
