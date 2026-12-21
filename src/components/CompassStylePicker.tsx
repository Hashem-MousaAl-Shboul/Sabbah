import { Check, X } from 'lucide-react';
import { ARROW_COLOR_LIST, DIAL_STYLE_LIST } from '@/constants/compassThemes';
import { useCompassStyleStore } from '@/hooks/useCompassStyleStore';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTheme } from '@/theme/useTheme';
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
        className="w-full max-w-[340px] max-h-[82vh] overflow-y-auto rounded-t-[20px] sm:rounded-[20px] p-3 shadow-2xl border"
        style={{
          backgroundColor: theme.card,
          color: theme.text,
          borderColor: theme.border,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-base font-extrabold">{t('selectCompassStyle') || 'مظهر البوصلة'}</h3>
            <p className="text-[11px]" style={{ color: theme.textSecondary }}>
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
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-[11px] font-bold mb-2" style={{ color: theme.textSecondary }}>
          {t('dialStyle') || 'نمط القرص'}
        </p>
        <div className="grid grid-cols-2 gap-2 mb-4">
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
                className="min-h-[40px] flex items-center gap-2 p-2 rounded-xl border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                style={{
                  borderColor: active ? theme.accent : theme.border,
                  backgroundColor: active ? theme.primaryLight : 'transparent',
                  fontWeight: active ? 700 : 500,
                }}
              >
                <span
                  className="w-7 h-7 rounded-full border-2 shrink-0 flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${c1}, ${c2})`,
                    borderColor: style.ringGradient[0],
                  }}
                >
                  {active && <Check size={12} color={theme.accent} strokeWidth={3} />}
                </span>
                <span className="text-[11px] truncate">{t(style.labelKey) || style.id}</span>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] font-bold mb-2" style={{ color: theme.textSecondary }}>
          {t('arrowColor') || 'لون سهم القبلة'}
        </p>
        <div className="grid grid-cols-3 gap-2">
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
                className="min-h-[36px] flex items-center gap-1.5 p-2 rounded-xl border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                style={{
                  borderColor: active ? theme.accent : theme.border,
                  backgroundColor: active ? theme.primaryLight : 'transparent',
                  fontWeight: active ? 700 : 500,
                }}
              >
                <span
                  className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: opt.color }}
                >
                  {active && <Check size={10} color="#FFFFFF" strokeWidth={3} />}
                </span>
                <span className="text-[11px] truncate">{t(opt.labelKey) || opt.id}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
