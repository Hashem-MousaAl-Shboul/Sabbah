import React, { memo } from 'react';
import {
  BookOpen,
  BookOpenCheck,
  CircleDot,
  Compass,
  SlidersHorizontal,
} from 'lucide-react';
import { useTheme } from '@/theme/ThemeProvider';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useQuranAudio } from '@/hooks/useQuranAudio';
import { useAdhanStore } from '@/hooks/useAdhanStore';
import { hapticService } from '@/utils/hapticService';

export type TabRoute = 'tasbih' | 'adhan' | 'qibla' | 'quran' | 'adhkar' | 'settings';

function MinaretIcon({
  size = 18,
  color = 'currentColor',
  strokeWidth = 2,
}: {
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Finial spire */}
      <path d="M12 2v2.3" />
      {/* Minaret dome */}
      <path d="M9.2 8.5c0-2.1 1.25-3.6 2.8-4.2 1.55.6 2.8 2.1 2.8 4.2" />
      {/* Upper balcony & lantern tier */}
      <path d="M8.2 8.5h7.6" />
      <path d="M9.5 8.5v2.7" />
      <path d="M14.5 8.5v2.7" />
      <path d="M7.5 11.2h9" />
      {/* Middle shaft & second balcony */}
      <path d="M9.5 11.2V15" />
      <path d="M14.5 11.2V15" />
      <path d="M12 12.6v1.2" />
      <path d="M8.2 15h7.6" />
      {/* Lower tower body, arch & base */}
      <path d="M8.8 15v6.5" />
      <path d="M15.2 15v6.5" />
      <path d="M10.8 21.5v-3c0-.75.55-1.3 1.2-1.3s1.2.55 1.2 1.3v3" />
      <path d="M5.5 21.5h13" />
    </svg>
  );
}

interface OptimizedTabBarProps {
  activeTab: TabRoute;
  onSelectTab: (tab: TabRoute) => void;
}

export const OptimizedTabBar = memo(function OptimizedTabBar({
  activeTab,
  onSelectTab,
}: OptimizedTabBarProps) {
  const theme = useTheme();
  const { t, currentLanguage, isRTL } = useLanguageStore();
  const { settings } = useTasbihStore();
  const { currentSurah, isPlaying } = useQuranAudio();
  const { isAdhanPlaying } = useAdhanStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';

  const tabs: {
    id: TabRoute;
    label: string;
    Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  }[] = [
    { id: 'tasbih', label: t('tasbih') || 'التسبيح', Icon: CircleDot },
    { id: 'adhan', label: isArabic ? 'الأذان' : 'Adhan', Icon: MinaretIcon },
    { id: 'qibla', label: t('qibla') || 'القبلة', Icon: Compass },
    { id: 'quran', label: t('quranKareem') || 'القرآن', Icon: BookOpenCheck },
    { id: 'adhkar', label: t('adhkar') || 'الأذكار', Icon: BookOpen },
    { id: 'settings', label: t('settings') || 'الإعدادات', Icon: SlidersHorizontal },
  ];

  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === activeTab)
  );

  const isGolden = theme.isGolden;
  const isDark = theme.mode === 'dark';

  const barBg = isGolden
    ? 'rgba(14, 11, 6, 0.94)'
    : isDark
      ? 'rgba(18, 22, 34, 0.92)'
      : 'rgba(255, 253, 249, 0.92)';

  const barBorder = isGolden
    ? 'rgba(245, 196, 81, 0.45)'
    : isDark
      ? 'rgba(212, 168, 83, 0.24)'
      : 'rgba(27, 67, 50, 0.12)';

  const barShadow = isGolden
    ? '0 14px 36px -6px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 220, 120, 0.14)'
    : isDark
      ? '0 14px 36px -6px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.08)'
      : '0 12px 30px -8px rgba(27, 67, 50, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.9)';

  const activePillGradient = isGolden
    ? 'linear-gradient(135deg, #FFD166 0%, #F5C451 100%)'
    : isDark
      ? 'linear-gradient(135deg, #E2B862 0%, #C89638 100%)'
      : 'linear-gradient(135deg, #1B4332 0%, #245742 100%)';

  const activePillShadow = isGolden
    ? '0 4px 14px rgba(245, 196, 81, 0.35)'
    : isDark
      ? '0 4px 14px rgba(212, 168, 83, 0.28)'
      : '0 4px 14px rgba(27, 67, 50, 0.24)';

  const activeInk = isGolden ? '#0B0A07' : isDark ? '#12181B' : '#FFFDF9';
  const inactiveInk = isGolden ? '#E6D39A' : isDark ? '#B9C3BD' : '#4A5D53';
  const focusColor = isGolden ? '#FFD166' : isDark ? '#D4A853' : '#1B4332';

  const sliderTransform = isRTL
    ? `translateX(-${activeIndex * 100}%)`
    : `translateX(${activeIndex * 100}%)`;

  const handleSelect = (id: TabRoute) => {
    if (id !== activeTab && settings.vibration) {
      hapticService.trigger('select');
    }
    onSelectTab(id);
  };

  return (
    <nav
      aria-label={isArabic ? 'التنقل الرئيسي' : 'Primary Navigation'}
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-16px)] max-w-[640px] pb-[env(safe-area-inset-bottom)]"
    >
      <div
        className="relative rounded-[26px] border backdrop-blur-2xl p-1 overflow-hidden"
        style={{
          backgroundColor: barBg,
          borderColor: barBorder,
          boxShadow: barShadow,
        }}
      >
        <div className="relative grid grid-cols-6 items-center">
          {/* Smooth gliding solid pill behind the active tab */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-1/6 rounded-[20px] will-change-transform"
            style={{
              right: isRTL ? 0 : undefined,
              left: isRTL ? undefined : 0,
              transform: sliderTransform,
              background: activePillGradient,
              boxShadow: activePillShadow,
              transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />

          {tabs.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            const color = isActive ? activeInk : inactiveInk;
            const hasActiveIndicator =
              (id === 'quran' && currentSurah !== null && isPlaying) ||
              (id === 'adhan' && isAdhanPlaying);

            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className="relative z-10 flex flex-col items-center justify-center min-h-[48px] px-0.5 py-1 rounded-[20px] transition-transform duration-150 active:scale-95 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  outlineColor: focusColor,
                }}
                aria-current={isActive ? 'page' : undefined}
                aria-label={label}
              >
                <div className="relative flex items-center justify-center">
                  <Icon
                    size={18}
                    color={color}
                    strokeWidth={isActive ? 2.25 : 1.75}
                  />
                  {hasActiveIndicator && !isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -end-1.5 w-2 h-2 rounded-full"
                      style={{
                        backgroundColor: isGolden ? '#FFD166' : '#D4A853',
                      }}
                    />
                  )}
                </div>

                <span
                  className="text-[10px] leading-tight mt-0.5 truncate max-w-full whitespace-nowrap transition-colors duration-150"
                  style={{
                    color,
                    fontWeight: isActive ? 800 : 600,
                  }}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
});
