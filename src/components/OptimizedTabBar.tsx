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

export type TabRoute = 'tasbih' | 'adhan' | 'qibla' | 'quran' | 'adhkar' | 'settings';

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
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';

  useEffect(() => {
    setPhotoFailed(false);
  }, [profilePhotoURL]);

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
    ? 'rgba(14, 11, 5, 0.95)'
    : isDark
      ? 'rgba(17, 22, 36, 0.93)'
      : 'rgba(255, 253, 249, 0.95)';

  const barBorder = isGolden
    ? 'rgba(245, 196, 81, 0.34)'
    : isDark
      ? 'rgba(212, 168, 83, 0.22)'
      : 'rgba(27, 67, 50, 0.12)';

  const barShadow = isGolden
    ? '0 -6px 28px rgba(0, 0, 0, 0.72), 0 12px 32px -10px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 220, 120, 0.14)'
    : isDark
      ? '0 -6px 28px rgba(0, 0, 0, 0.5), 0 12px 32px -10px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.07)'
      : '0 -4px 24px rgba(27, 67, 50, 0.08), 0 12px 32px -10px rgba(27, 67, 50, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.95)';

  const topRailGlow = isGolden
    ? '0 2px 12px rgba(255, 209, 102, 0.55)'
    : isDark
      ? '0 2px 10px rgba(212, 168, 83, 0.45)'
      : '0 2px 8px rgba(27, 67, 50, 0.25)';

  const activeHaloGradient = isGolden
    ? 'radial-gradient(circle at 50% 42%, rgba(245, 196, 81, 0.2) 0%, rgba(245, 196, 81, 0.04) 55%, transparent 78%)'
    : isDark
      ? 'radial-gradient(circle at 50% 42%, rgba(212, 168, 83, 0.18) 0%, rgba(212, 168, 83, 0.03) 55%, transparent 78%)'
      : 'radial-gradient(circle at 50% 42%, rgba(27, 67, 50, 0.11) 0%, rgba(212, 168, 83, 0.06) 55%, transparent 78%)';

  const activeInk = isGolden ? '#FFD166' : isDark ? '#F3CA6D' : '#1B4332';
  const inactiveInk = isGolden ? '#C8B480' : isDark ? '#9AA8A2' : '#55695F';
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

  const ornamentStroke = isGolden
    ? '#FFD166'
    : isDark
      ? '#D4A853'
      : '#1B4332';

  const latticeOpacity = isGolden ? 0.095 : isDark ? 0.08 : 0.055;

  const crownStroke = isGolden
    ? '#FFD166'
    : isDark
      ? '#F3CA6D'
      : '#1B4332';

  const crownAccent = isGolden ? '#FFF3C4' : '#D4A853';

  return (
    <nav
      aria-label={isArabic ? 'التنقل الرئيسي' : 'Primary Navigation'}
      className="fixed bottom-0 inset-x-0 sm:bottom-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-40 sm:w-[calc(100%-24px)] sm:max-w-[650px]"
    >
      <div
        className="relative border-t sm:border sm:rounded-[28px] backdrop-blur-2xl px-1.5 pb-[env(safe-area-inset-bottom)] overflow-hidden"
        style={{
          backgroundColor: barBg,
          borderColor: barBorder,
          boxShadow: barShadow,
        }}
      >
        {/* Subtle Islamic Geometric Arabesque Lattice Backdrop */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full"
          style={{ opacity: latticeOpacity }}
        >
          <defs>
            <pattern
              id="tabBarIslamicLattice"
              width="36"
              height="36"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M18 2 L22 14 L34 18 L22 22 L18 34 L14 22 L2 18 L14 14 Z"
                fill="none"
                stroke={ornamentStroke}
                strokeWidth="0.9"
              />
              <rect
                x="11"
                y="11"
                width="14"
                height="14"
                fill="none"
                stroke={ornamentStroke}
                strokeWidth="0.7"
                transform="rotate(45 18 18)"
              />
              <circle
                cx="18"
                cy="18"
                r="2.2"
                fill="none"
                stroke={ornamentStroke}
                strokeWidth="0.8"
              />
              <circle cx="0" cy="0" r="3" fill="none" stroke={ornamentStroke} strokeWidth="0.6" />
              <circle cx="36" cy="0" r="3" fill="none" stroke={ornamentStroke} strokeWidth="0.6" />
              <circle cx="0" cy="36" r="3" fill="none" stroke={ornamentStroke} strokeWidth="0.6" />
              <circle cx="36" cy="36" r="3" fill="none" stroke={ornamentStroke} strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#tabBarIslamicLattice)" />
        </svg>

        {/* Illuminated Inner Top Hairline Trim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-[3px] h-px opacity-35"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${ornamentStroke} 20%, ${crownAccent} 50%, ${ornamentStroke} 80%, transparent 100%)`,
          }}
        />

        {/* Symmetrical Corner Diamond Finials (Desktop/Tablet Frame) */}
        <svg
          aria-hidden="true"
          width="10"
          height="10"
          viewBox="0 0 12 12"
          className="hidden sm:block pointer-events-none absolute top-2.5 start-3 opacity-45"
        >
          <path d="M6 1 L11 6 L6 11 L1 6 Z" fill="none" stroke={ornamentStroke} strokeWidth="1.2" />
          <circle cx="6" cy="6" r="1.4" fill={crownAccent} />
        </svg>
        <svg
          aria-hidden="true"
          width="10"
          height="10"
          viewBox="0 0 12 12"
          className="hidden sm:block pointer-events-none absolute top-2.5 end-3 opacity-45"
        >
          <path d="M6 1 L11 6 L6 11 L1 6 Z" fill="none" stroke={ornamentStroke} strokeWidth="1.2" />
          <circle cx="6" cy="6" r="1.4" fill={crownAccent} />
        </svg>

        <div className="relative grid grid-cols-6 items-center">
          {/* Gliding Ornamented Mihrab Arch Crown + Spotlight Halo behind active tab */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-1/6 will-change-transform flex flex-col items-center"
            style={{
              right: isRTL ? 0 : undefined,
              left: isRTL ? undefined : 0,
              transform: sliderTransform,
              background: activeHaloGradient,
              transition: 'transform 240ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Sculpted Islamic Arch Finial Crown */}
            <svg
              width="52"
              height="10"
              viewBox="0 0 52 10"
              fill="none"
              style={{ filter: `drop-shadow(${topRailGlow})` }}
            >
              <path
                d="M2 0 C12 0 17 6.5 26 8.5 C35 6.5 40 0 50 0 Z"
                fill={crownStroke}
                fillOpacity="0.22"
              />
              <path
                d="M4 1 C13 1 18 6.5 26 8 C34 6.5 39 1 48 1"
                stroke={crownStroke}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <polygon points="26,2.2 28.6,4.8 26,7.4 23.4,4.8" fill={crownAccent} />
            </svg>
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
                className="relative z-10 flex flex-col items-center justify-center min-h-[60px] px-1 pt-2.5 pb-1.5 rounded-2xl transition-transform duration-150 active:scale-95 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  outlineColor: focusColor,
                }}
                aria-current={isActive ? 'page' : undefined}
                aria-label={label}
              >
                <div
                  className="relative flex items-center justify-center transition-transform duration-200"
                  style={{
                    transform: isActive ? 'translateY(-1.5px) scale(1.06)' : 'translateY(0) scale(1)',
                  }}
                >
                  {/* Delicate Rub-el-Hizb Geometric Halo behind Active Icon */}
                  {isActive && (
                    <svg
                      aria-hidden="true"
                      width="36"
                      height="36"
                      viewBox="0 0 36 36"
                      fill="none"
                      className="pointer-events-none absolute -inset-1.5 m-auto"
                      style={{ opacity: isGolden ? 0.24 : isDark ? 0.22 : 0.16 }}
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

                  {id === 'settings' && profilePhotoURL && !photoFailed ? (
                    <span
                      className="relative z-10 w-[25px] h-[25px] rounded-full overflow-hidden border-[1.75px] flex items-center justify-center shrink-0 transition-shadow"
                      style={{
                        borderColor: isActive ? activeInk : theme.accent,
                        boxShadow: isActive
                          ? `0 0 0 2px ${isGolden ? 'rgba(255,209,102,0.22)' : isDark ? 'rgba(243,202,109,0.22)' : 'rgba(27,67,50,0.16)'}`
                          : undefined,
                      }}
                    >
                      <img
                        src={profilePhotoURL}
                        alt=""
                        referrerPolicy="no-referrer"
                        onError={() => setPhotoFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    </span>
                  ) : (
                    <span className="relative z-10 flex items-center justify-center">
                      <Icon
                        size={22}
                        color={color}
                        strokeWidth={isActive ? 2.25 : 1.7}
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
                        style={{ backgroundColor: isGolden ? '#FFD166' : '#D4A853' }}
                      />
                      <span
                        className="w-[2px] h-2.5 rounded-full animate-eq-bar"
                        style={{
                          backgroundColor: isGolden ? '#FFD166' : '#D4A853',
                          animationDelay: '140ms',
                        }}
                      />
                    </span>
                  )}
                </div>

                <span
                  className="text-[10.5px] leading-tight mt-1 truncate max-w-full whitespace-nowrap transition-colors duration-150"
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
