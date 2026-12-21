import React, { memo, useEffect, useState } from 'react';
import {
  BookOpen,
  BookOpenCheck,
  CircleDot,
  Compass,
  SlidersHorizontal,
} from 'lucide-react';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useQuranAudio } from '@/hooks/useQuranAudio';
import { useAdhanStore } from '@/hooks/useAdhanStore';
import { hapticService } from '@/utils/hapticService';
import { ensureHttpsUrl } from '@/utils/httpsUtils';
import type { TabRoute } from '@/providers/screenRouterContext';

export type { TabRoute };

function MinaretIcon({
  size = 22,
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
      <path d="M12 2v2.3" />
      <path d="M9.2 8.5c0-2.1 1.25-3.6 2.8-4.2 1.55.6 2.8 2.1 2.8 4.2" />
      <path d="M8.2 8.5h7.6" />
      <path d="M9.5 8.5v2.7" />
      <path d="M14.5 8.5v2.7" />
      <path d="M7.5 11.2h9" />
      <path d="M9.5 11.2V15" />
      <path d="M14.5 11.2V15" />
      <path d="M12 12.6v1.2" />
      <path d="M8.2 15h7.6" />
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
  profilePhotoURL?: string | null;
}

export const OptimizedTabBar = memo(function OptimizedTabBar({
  activeTab,
  onSelectTab,
  profilePhotoURL = null,
}: OptimizedTabBarProps) {
  const theme = useTheme();
  const { t, currentLanguage, isRTL } = useLanguageStore();
  const { settings } = useTasbihStore();
  const { currentSurah, isPlaying } = useQuranAudio();
  const { isAdhanPlaying } = useAdhanStore();
  const [photoFailed, setPhotoFailed] = useState(false);
  const safeProfilePhotoUrl = ensureHttpsUrl(profilePhotoURL);
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';

  useEffect(() => {
    setPhotoFailed(false);
  }, [safeProfilePhotoUrl]);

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

  const isDark = theme.mode === 'dark';

  const dockBg = isDark
    ? 'rgba(22, 27, 43, 0.92)'
    : 'rgba(255, 252, 247, 0.94)';

  const dockBorder = isDark
    ? 'rgba(212, 168, 83, 0.24)'
    : 'rgba(130, 88, 58, 0.16)';

  const dockShadow = isDark
    ? '0 14px 36px -10px rgba(0, 0, 0, 0.72), 0 2px 10px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.08)'
    : '0 14px 34px -12px rgba(45, 24, 12, 0.18), 0 2px 10px rgba(45, 24, 12, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.96)';

  const capsuleBg = isDark
    ? 'linear-gradient(180deg, rgba(212, 168, 83, 0.2) 0%, rgba(212, 168, 83, 0.07) 100%)'
    : 'linear-gradient(180deg, rgba(27, 67, 50, 0.11) 0%, rgba(185, 87, 41, 0.06) 100%)';

  const capsuleBorder = isDark
    ? 'rgba(243, 202, 109, 0.34)'
    : 'rgba(27, 67, 50, 0.16)';

  const activeInk = isDark ? '#F5CE73' : '#1B4332';
  const inactiveInk = isDark ? '#98A4B3' : '#6A5B50';
  const accentJewel = isDark ? '#F5CE73' : '#B95729';
  const focusColor = isDark ? '#D4A853' : '#1B4332';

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
      className="md:hidden fixed bottom-[max(6px,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-16px)] max-w-[400px]"
    >
      <div
        className="relative rounded-[16px] border backdrop-blur-2xl p-0.5 overflow-hidden"
        style={{
          backgroundColor: dockBg,
          borderColor: dockBorder,
          boxShadow: dockShadow,
        }}
      >
        {/* Top Specular Hairline Trim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${accentJewel}55 50%, transparent 100%)`,
          }}
        />

        <div className="relative grid grid-cols-6 items-center">
          {/* Gliding Sculpted Active Capsule */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-1/6 p-0.5 will-change-transform"
            style={{
              right: isRTL ? 0 : undefined,
              left: isRTL ? undefined : 0,
              transform: sliderTransform,
              transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <div
              className="relative w-full h-full rounded-[15px] border flex flex-col items-center justify-between py-0.5"
              style={{
                background: capsuleBg,
                borderColor: capsuleBorder,
              }}
            >
              {/* Tapered Top Jewel Indicator */}
              <span
                className="w-5 h-[2px] rounded-full"
                style={{
                  backgroundColor: accentJewel,
                  boxShadow: `0 0 10px ${accentJewel}88`,
                }}
              />
            </div>
          </div>

          {tabs.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            const color = isActive ? activeInk : inactiveInk;
            const hasActiveAudio =
              (id === 'quran' && currentSurah !== null && isPlaying) ||
              (id === 'adhan' && isAdhanPlaying);

            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className="relative z-10 flex flex-col items-center justify-center min-h-[40px] px-0.5 pt-1 pb-0.5 rounded-[14px] transition-all duration-150 active:scale-95 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 hover:opacity-100"
                style={{
                  outlineColor: focusColor,
                  opacity: isActive ? 1 : 0.84,
                }}
                aria-current={isActive ? 'page' : undefined}
                aria-label={label}
              >
                <div
                  className="relative flex items-center justify-center transition-transform duration-200"
                  style={{
                    transform: isActive
                      ? 'translateY(-1px) scale(1.06)'
                      : 'translateY(0) scale(1)',
                  }}
                >
                  {/* Subtle Rub-el-Hizb Geometric Halo behind Active Icon */}
                  {isActive && (
                    <svg
                      aria-hidden="true"
                      width="24"
                      height="24"
                      viewBox="0 0 36 36"
                      fill="none"
                      className="pointer-events-none absolute -inset-1 m-auto"
                      style={{ opacity: isDark ? 0.2 : 0.13 }}
                    >
                      <rect
                        x="7"
                        y="7"
                        width="22"
                        height="22"
                        rx="2.5"
                        stroke={activeInk}
                        strokeWidth="1.2"
                      />
                      <rect
                        x="7"
                        y="7"
                        width="22"
                        height="22"
                        rx="2.5"
                        transform="rotate(45 18 18)"
                        stroke={activeInk}
                        strokeWidth="1.2"
                      />
                    </svg>
                  )}

                  {id === 'settings' && safeProfilePhotoUrl && !photoFailed ? (
                    <span
                      className="relative z-10 w-[20px] h-[20px] rounded-full overflow-hidden border-[1.5px] flex items-center justify-center shrink-0 transition-shadow"
                      style={{
                        borderColor: isActive ? activeInk : theme.accent,
                        boxShadow: isActive
                          ? `0 0 0 2px ${isDark ? 'rgba(245,206,115,0.22)' : 'rgba(27,67,50,0.16)'}`
                          : undefined,
                      }}
                    >
                      <img
                        src={safeProfilePhotoUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={() => setPhotoFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    </span>
                  ) : (
                    <span className="relative z-10 flex items-center justify-center">
                      <Icon
                        size={16}
                        color={color}
                        strokeWidth={isActive ? 2.25 : 1.75}
                      />
                    </span>
                  )}

                  {hasActiveAudio && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -end-2 z-20 inline-flex items-end gap-[1.5px] h-2.5"
                    >
                      <span
                        className="w-[2px] h-2 rounded-full animate-eq-bar"
                        style={{ backgroundColor: accentJewel }}
                      />
                      <span
                        className="w-[2px] h-2.5 rounded-full animate-eq-bar"
                        style={{
                          backgroundColor: accentJewel,
                          animationDelay: '140ms',
                        }}
                      />
                    </span>
                  )}
                </div>

                <span
                  className="text-[8.5px] leading-tight mt-0.5 truncate max-w-full whitespace-nowrap transition-colors duration-150"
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
