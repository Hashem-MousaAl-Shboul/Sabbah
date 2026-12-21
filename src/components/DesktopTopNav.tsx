import React, { memo, useEffect, useState } from 'react';
import {
  BarChart3,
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

interface DesktopTopNavProps {
  activeTab: TabRoute;
  onSelectTab: (tab: TabRoute) => void;
  onOpenStatistics: () => void;
  profilePhotoURL?: string | null;
}

export const DesktopTopNav = memo(function DesktopTopNav({
  activeTab,
  onSelectTab,
  onOpenStatistics,
  profilePhotoURL = null,
}: DesktopTopNavProps) {
  const theme = useTheme();
  const { t, currentLanguage } = useLanguageStore();
  const { settings } = useTasbihStore();
  const { currentSurah, isPlaying } = useQuranAudio();
  const { isAdhanPlaying } = useAdhanStore();
  const [photoFailed, setPhotoFailed] = useState(false);

  const safeProfilePhotoUrl = ensureHttpsUrl(profilePhotoURL);
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const isDark = theme.isDarkLike;
  const isGolden = theme.isGolden;

  useEffect(() => {
    setPhotoFailed(false);
  }, [safeProfilePhotoUrl]);

  const navItems: {
    id: TabRoute;
    label: string;
    shortcut: string;
    Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  }[] = [
    { id: 'tasbih', label: t('tasbih') || 'التسبيح', shortcut: 'Alt+1', Icon: CircleDot },
    { id: 'adhan', label: isArabic ? 'الأذان' : 'Adhan', shortcut: 'Alt+2', Icon: MinaretIcon },
    { id: 'qibla', label: t('qibla') || 'القبلة', shortcut: 'Alt+3', Icon: Compass },
    { id: 'quran', label: t('quranKareem') || 'القرآن', shortcut: 'Alt+4', Icon: BookOpenCheck },
    { id: 'adhkar', label: t('adhkar') || 'الأذكار', shortcut: 'Alt+5', Icon: BookOpen },
    { id: 'settings', label: t('settings') || 'الإعدادات', shortcut: 'Alt+6', Icon: SlidersHorizontal },
  ];

  const handleSelect = (id: TabRoute) => {
    if (id !== activeTab && settings.vibration) {
      hapticService.trigger('select');
    }
    onSelectTab(id);
  };

  const barBg = isGolden
    ? 'rgba(13, 11, 7, 0.90)'
    : isDark
      ? 'rgba(18, 22, 34, 0.88)'
      : 'rgba(255, 252, 247, 0.90)';

  const barBorder = isGolden
    ? 'rgba(245, 196, 81, 0.22)'
    : isDark
      ? 'rgba(212, 168, 83, 0.16)'
      : 'rgba(130, 88, 58, 0.14)';

  const activeBg = isGolden
    ? 'rgba(245, 196, 81, 0.16)'
    : isDark
      ? 'rgba(212, 168, 83, 0.16)'
      : 'rgba(27, 67, 50, 0.10)';

  const activeInk = isGolden ? '#FFD166' : isDark ? '#F5CE73' : '#1B4332';
  const inactiveInk = isGolden
    ? 'rgba(255, 247, 223, 0.72)'
    : isDark
      ? '#A4B0C0'
      : '#5C4E44';

  return (
    <header
      className="hidden md:block sticky top-0 z-40 border-b backdrop-blur-xl"
      style={{
        backgroundColor: barBg,
        borderColor: barBorder,
      }}
    >
      <div className="w-full max-w-[1800px] mx-auto px-4 lg:px-7 h-13 flex items-center justify-between gap-3">
        {/* Zone 1: Brand Identity */}
        <button
          type="button"
          onClick={() => handleSelect('tasbih')}
          className="flex items-center gap-2 shrink-0 cursor-pointer rounded-xl px-1.5 py-1 transition-opacity hover:opacity-90"
          aria-label={isArabic ? 'العودة إلى التسبيح' : 'Go to Tasbih'}
        >
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center border"
            style={{
              backgroundColor: activeBg,
              borderColor: isGolden
                ? 'rgba(245, 196, 81, 0.42)'
                : isDark
                  ? 'rgba(212, 168, 83, 0.30)'
                  : 'rgba(27, 67, 50, 0.18)',
              color: activeInk,
            }}
          >
            <CircleDot size={15} strokeWidth={2.2} />
          </span>
          <span
            className="font-quran text-[17px] font-black tracking-tight whitespace-nowrap"
            style={{ color: isGolden ? '#FFF7DF' : isDark ? '#FFFFFF' : '#1B4332' }}
          >
            {isArabic ? 'سبّح' : 'Sabbah'}
          </span>
        </button>

        {/* Zone 2: Primary Screen Links */}
        <nav
          aria-label={isArabic ? 'التنقل الرئيسي' : 'Primary Navigation'}
          className="flex items-center gap-1 overflow-x-auto no-scrollbar"
        >
          {navItems.map(({ id, label, shortcut, Icon }) => {
            const isActive = activeTab === id;
            const hasActiveAudio =
              (id === 'quran' && currentSurah !== null && isPlaying) ||
              (id === 'adhan' && isAdhanPlaying);

            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                title={`${label} (${shortcut})`}
                aria-current={isActive ? 'page' : undefined}
                className="relative flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-xl text-[12px] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                style={{
                  backgroundColor: isActive ? activeBg : 'transparent',
                  color: isActive ? activeInk : inactiveInk,
                  fontWeight: isActive ? 800 : 600,
                }}
              >
                {id === 'settings' && safeProfilePhotoUrl && !photoFailed ? (
                  <img
                    src={safeProfilePhotoUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={() => setPhotoFailed(true)}
                    className="w-4 h-4 rounded-full object-cover border shrink-0"
                    style={{ borderColor: isActive ? activeInk : theme.border }}
                  />
                ) : (
                  <Icon
                    size={15}
                    color={isActive ? activeInk : inactiveInk}
                    strokeWidth={isActive ? 2.25 : 1.85}
                  />
                )}
                <span>{label}</span>

                {hasActiveAudio && (
                  <span
                    aria-hidden="true"
                    className="inline-flex items-end gap-[1.5px] h-2.5 ms-0.5"
                  >
                    <span
                      className="w-[2px] h-2 rounded-full animate-eq-bar"
                      style={{ backgroundColor: theme.accent }}
                    />
                    <span
                      className="w-[2px] h-2.5 rounded-full animate-eq-bar"
                      style={{
                        backgroundColor: theme.accent,
                        animationDelay: '140ms',
                      }}
                    />
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Quick Statistics CTA */}
        <button
          type="button"
          onClick={onOpenStatistics}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11.5px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-95"
          style={{
            backgroundColor: isGolden
              ? '#F5C451'
              : isDark
                ? 'rgba(212, 168, 83, 0.14)'
                : '#1B4332',
            borderColor: isGolden
              ? '#F5C451'
              : isDark
                ? 'rgba(212, 168, 83, 0.32)'
                : '#1B4332',
            color: isGolden ? '#0B0A07' : isDark ? '#F5CE73' : '#FFFDF9',
          }}
        >
          <BarChart3 size={14} strokeWidth={2.2} />
          <span>{t('statistics') || 'الإحصائيات'}</span>
        </button>
      </div>
    </header>
  );
});
