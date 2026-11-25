import { Check, X } from 'lucide-react';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useTheme } from '@/theme/ThemeProvider';

interface LanguagePickerProps {
  visible: boolean;
  onClose: () => void;
}

export function LanguagePicker({ visible, onClose }: LanguagePickerProps) {
  const { currentLanguage, changeLanguage, availableLanguages, t } = useLanguageStore();
  const { updateSettings } = useTasbihStore();
  const theme = useTheme();

  if (!visible) return null;

  const handleSelect = (code: string) => {
    changeLanguage(code);
    updateSettings({ language: code });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] max-h-[82vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl border"
        style={{
          backgroundColor: theme.card,
          color: theme.text,
          borderColor: theme.border,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-extrabold">{t('language') || 'اللغة'}</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-2">
          {availableLanguages.map((lang) => {
            const active = currentLanguage === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => handleSelect(lang.code)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all cursor-pointer"
                style={{
                  borderColor: active ? theme.accent : theme.border,
                  backgroundColor: active ? theme.primaryLight : 'transparent',
                  fontWeight: active ? 700 : 500,
                }}
              >
                <span className="text-sm">{lang.nativeName}</span>
                {active && <Check size={16} color={theme.accent} />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
