import React, { Suspense, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Plus,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { TasbihSceneCanvas } from '@/components/TasbihSceneCanvas';
import { lazyNamed } from '@/utils/lazyImport';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useTasbihLeaderboard } from '@/hooks/useTasbihLeaderboard';
import { useTasbihUsers } from '@/hooks/useTasbihUsers';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useScreenRouter } from '@/hooks/useScreenRouter';
import { useDialog } from '@/hooks/useDialog';
import { useTheme } from '@/theme/useTheme';
import { hapticService } from '@/utils/hapticService';
import type { HexColor } from '@/types';

const TasbihLeaderboardModal = lazyNamed(
  () => import('@/components/TasbihLeaderboardModal'),
  'TasbihLeaderboardModal'
);
const TasbihDhikrLibrarySection = lazyNamed(
  () => import('@/components/TasbihDhikrLibrarySection'),
  'TasbihDhikrLibrarySection'
);

interface TasbihPageProps {
  onOpenStatistics: () => void;
}

const PRESET_COLORS: HexColor[] = [
  '#B95729',
  '#2D8B6F',
  '#3777A8',
  '#7656A8',
  '#D4A853',
  '#B85D78',
];

const TARGET_PRESETS = [33, 99, 100, 1000];

export function TasbihPage({ onOpenStatistics }: TasbihPageProps) {
  const {
    dhikrList,
    activeDhikrIndex,
    activeDhikr,
    settings,
    incrementDhikr,
    decrementDhikr,
    resetCurrentDhikr,
    setActiveDhikr,
    addCustomDhikr,
    saveDhikrPreset,
    deleteCustomDhikr,
    updateDhikrTarget,
    updateSettings,
    getTodayStats,
    getTotalCount,
    getStreak,
  } = useTasbihStore();
  const { t, currentLanguage } = useLanguageStore();
  const { activeTab: routerTab, routeParams, clearRouteParams } = useScreenRouter();
  const { showToast, showConfirm } = useDialog();
  const theme = useTheme();

  const [activeSection, setActiveSection] = useState<'counter' | 'library'>('counter');

  useEffect(() => {
    if (routerTab !== 'tasbih') return;
    if (routeParams.section === 'counter' || routeParams.section === 'library') {
      setActiveSection(routeParams.section);
      clearRouteParams();
    }
  }, [routerTab, routeParams.section, clearRouteParams]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
  const [arabicText, setArabicText] = useState('');
  const [transliteration, setTransliteration] = useState('');
  const [translation, setTranslation] = useState('');
  const [targetCount, setTargetCount] = useState(100);
  const [selectedColor, setSelectedColor] = useState<HexColor>('#B95729');

  const todayStats = getTodayStats();
  const totalCount = getTotalCount();
  const streak = getStreak();
  const tasbihUsers = useTasbihUsers(totalCount, todayStats.count);
  const leaderboard = useTasbihLeaderboard({
    totalCount,
    todayCount: todayStats.count,
    todayDate: todayStats.date,
    streak,
  });

  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const isGolden = theme.isGolden;
  const isDark = theme.mode === 'dark';
  const accentColor = isGolden ? '#F5C451' : isDark ? '#E5BC66' : '#B84A27';
  const inkColor = isGolden ? '#FFF8E5' : isDark ? '#F8FAFC' : '#28130B';
  const mutedInk = isGolden ? '#CBB888' : isDark ? '#9FB0C8' : '#583320';

  const handleOpenLeaderboard = () => {
    if (settings.vibration) {
      hapticService.trigger('select');
    }
    setShowLeaderboardModal(true);
    if (leaderboard.user) {
      void leaderboard.syncScore().catch(() => {});
    }
  };

  const handleTap = () => {
    const result = incrementDhikr();
    tasbihUsers.recordTapForActiveUser();
    if (result.completed && activeDhikr && result.newCount === activeDhikr.targetCount) {
      showToast(`تقبل الله منا ومنكم · ${activeDhikr.arabicText}`, 'success');
    }
  };

  const handleReset = () => {
    if (!activeDhikr || activeDhikr.count === 0) return;
    if (settings.vibration) {
      hapticService.trigger('select');
    }
    showConfirm({
      title: t('resetCounter') || 'تصفير العداد',
      message: t('resetCounterConfirm') || 'هل تريد تصفير عداد هذا الذكر؟',
      confirmText: t('reset') || 'تصفير',
      cancelText: t('cancel') || 'إلغاء',
      destructive: true,
      onConfirm: () => {
        resetCurrentDhikr();
      },
    });
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = arabicText.trim();
    if (!cleaned) {
      showToast(t('pleaseEnterArabicText') || 'يرجى إدخال نص الذكر', 'error');
      return;
    }
    addCustomDhikr({
      arabicText: cleaned,
      transliteration: transliteration.trim() || cleaned,
      translation: translation.trim(),
      targetCount: Math.max(1, targetCount || 100),
      color: selectedColor,
      category: 'custom',
    });
    setArabicText('');
    setTransliteration('');
    setTranslation('');
    setTargetCount(100);
    setShowAddModal(false);
    showToast(t('success') || 'تمت إضافة الذكر بنجاح', 'success');
  };

  const hasDefaultBackground = theme.backgroundTheme.key === 'default';
  const tasbihSkyStyle: React.CSSProperties | undefined = hasDefaultBackground
    ? isGolden
      ? {
          backgroundImage:
            'radial-gradient(ellipse 68% 36% at 84% 12%, rgba(255, 214, 118, 0.16), transparent 64%), linear-gradient(180deg, #0B0A07 0%, #151109 52%, #24190A 100%)',
        }
      : isDark
        ? {
            backgroundImage:
              'radial-gradient(ellipse 68% 36% at 84% 12%, rgba(162, 194, 248, 0.14), transparent 62%), linear-gradient(180deg, #0B111E 0%, #121B31 52%, #1D2B4A 100%)',
          }
        : {
            backgroundImage:
              'radial-gradient(ellipse 46% 24% at 83% 12%, rgba(255, 250, 232, 0.9), transparent 72%), linear-gradient(180deg, #FFFBF0 0%, #FCEAD2 24%, #F7CFA2 52%, #EAB079 76%, #D78449 90%, #C67339 100%)',
          }
    : undefined;

  const glassStyle: React.CSSProperties = isGolden
    ? {
        backgroundColor: 'rgba(20, 16, 8, 0.62)',
        borderColor: 'rgba(245, 196, 81, 0.28)',
        color: '#FFF8E5',
      }
    : isDark
      ? {
          backgroundColor: 'rgba(18, 26, 44, 0.62)',
          borderColor: 'rgba(229, 188, 102, 0.22)',
          color: '#F8FAFC',
        }
      : {
          backgroundColor: 'rgba(255, 251, 242, 0.62)',
          borderColor: 'rgba(92, 50, 28, 0.24)',
          color: '#28130B',
        };

  const railStyle: React.CSSProperties = isGolden
    ? {
        backgroundColor: 'rgba(20, 16, 8, 0.64)',
        borderColor: 'rgba(245, 196, 81, 0.24)',
        color: '#FFF8E5',
      }
    : isDark
      ? {
          backgroundColor: 'rgba(18, 26, 44, 0.62)',
          borderColor: 'rgba(229, 188, 102, 0.2)',
          color: '#F8FAFC',
        }
      : {
          backgroundColor: 'rgba(255, 250, 241, 0.64)',
          borderColor: 'rgba(92, 50, 28, 0.2)',
          color: '#28130B',
        };

  const activeSegStyle: React.CSSProperties = {
    backgroundColor: isGolden ? '#F5C451' : isDark ? '#E5BC66' : '#32150A',
    color: isGolden || isDark ? '#0B111E' : '#FFFBF4',
  };

  const ctaStyle: React.CSSProperties = {
    backgroundColor: isGolden ? '#F5C451' : isDark ? '#E5BC66' : '#B84A27',
    color: isGolden || isDark ? '#0B111E' : '#FFFDF9',
  };

  return (
    <div className="relative flex-1 flex flex-col min-h-full w-full overflow-x-clip">
      {/* Full-viewport atmospheric sky backdrop (z-0 inside ThemedBackground so it never hides behind opaque fill) */}
      {hasDefaultBackground && tasbihSkyStyle && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0"
          style={tasbihSkyStyle}
        />
      )}

      {/* Minimal Floating Top Bar */}
      <header className="relative z-20 w-full max-w-6xl mx-auto px-3 sm:px-5 pt-1.5 pb-0.5 flex items-center justify-between gap-2 shrink-0">
        {/* Segmented Counter / Library Switcher */}
        <div
          role="tablist"
          aria-label={isArabic ? 'أقسام شاشة التسبيح' : 'Tasbih sections'}
          className="inline-flex items-center gap-0.5 p-0.5 rounded-xl border backdrop-blur-md shrink-0"
          style={glassStyle}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'counter'}
            onClick={() => {
              if (settings.vibration && activeSection !== 'counter') {
                hapticService.trigger('select');
              }
              setActiveSection('counter');
            }}
            className="min-h-[30px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
            style={activeSection === 'counter' ? activeSegStyle : { color: glassStyle.color }}
          >
            {isArabic ? 'المسبحة' : 'Counter'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSection === 'library'}
            onClick={() => {
              if (settings.vibration && activeSection !== 'library') {
                hapticService.trigger('select');
              }
              setActiveSection('library');
            }}
            className="min-h-[30px] px-3 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
            style={activeSection === 'library' ? activeSegStyle : { color: glassStyle.color }}
          >
            <BookOpen size={12} />
            <span>{isArabic ? 'المكتبة' : 'Library'}</span>
          </button>
        </div>

        {/* Quiet Quick Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onOpenStatistics}
            className="md:hidden w-8 h-8 rounded-lg border inline-flex items-center justify-center backdrop-blur-md transition-transform duration-150 active:scale-95 cursor-pointer shrink-0"
            style={glassStyle}
            aria-label={t('statistics') || 'الإحصائيات'}
            title={t('statistics') || 'الإحصائيات'}
          >
            <BarChart3 size={15} />
          </button>
          <button
            type="button"
            onClick={handleOpenLeaderboard}
            className="w-8 h-8 rounded-lg border inline-flex items-center justify-center backdrop-blur-md transition-transform duration-150 active:scale-95 cursor-pointer shrink-0"
            style={
              leaderboard.myRank
                ? {
                    ...glassStyle,
                    borderColor: accentColor,
                  }
                : glassStyle
            }
            aria-label={isArabic ? 'لوحة المتصدرين' : 'Leaderboard'}
            title={isArabic ? 'لوحة المتصدرين' : 'Leaderboard'}
          >
            <Trophy size={14} />
          </button>
          <button
            type="button"
            onClick={() => {
              if (settings.vibration) {
                hapticService.trigger('select');
              }
              setShowAddModal(true);
            }}
            className="h-8 px-2.5 sm:px-3 rounded-lg inline-flex items-center justify-center gap-1 text-[11px] shadow-sm transition-transform duration-150 active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
            style={ctaStyle}
            aria-label={t('addNewTasbih') || 'إضافة تسبيح جديد'}
            title={t('addNewTasbih') || 'إضافة تسبيح جديد'}
          >
            <Plus size={16} strokeWidth={2.5} />
            <span className="hidden sm:inline text-xs font-bold">
              {isArabic ? 'إضافة ذكر' : 'Add Dhikr'}
            </span>
          </button>
        </div>
      </header>

      {activeSection === 'library' ? (
        <div className="relative z-10 flex-1 w-full pb-[74px] md:pb-6">
          <Suspense fallback={null}>
            <TasbihDhikrLibrarySection
              dhikrList={dhikrList}
              activeDhikrIndex={activeDhikrIndex}
              isArabic={isArabic}
              vibrationEnabled={settings.vibration}
              onSwitchToDhikr={(idx) => {
                setActiveDhikr(idx);
                setActiveSection('counter');
              }}
              onSavePreset={(preset, activate) => {
                const result = saveDhikrPreset(preset, activate);
                if (activate) {
                  setActiveSection('counter');
                }
                return result;
              }}
              onUpdateTarget={(id, nextTarget) => {
                updateDhikrTarget(id, nextTarget, false);
              }}
              onDeleteSavedDhikr={(id) => {
                deleteCustomDhikr(id);
                showToast(
                  isArabic ? 'تمت إزالة الذكر من المحفوظات' : 'Removed from saved presets',
                  'info'
                );
              }}
              onOpenAddCustomModal={() => setShowAddModal(true)}
              onPresetSavedToast={(msg) => showToast(msg, 'success')}
            />
          </Suspense>
        </div>
      ) : (
        <main className="relative z-10 flex-1 w-full flex flex-col min-h-0">
          {/* Mobile Horizontal Underline Dhikr Ribbon (zero pill clutter) */}
          <nav
            aria-label={isArabic ? 'الأذكار النشطة' : 'Active Adhkar'}
            className="lg:hidden relative z-20 shrink-0 flex items-center gap-4 overflow-x-auto no-scrollbar px-4 pt-1 pb-2"
          >
            {dhikrList.map((item, idx) => {
              const selected = idx === activeDhikrIndex;
              const isCustom = item.id.startsWith('custom-');
              return (
                <div key={item.id} className="relative shrink-0 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (settings.vibration && !selected) {
                        hapticService.trigger('select');
                      }
                      setActiveDhikr(idx);
                    }}
                    className="relative py-1.5 text-[13px] font-bold whitespace-nowrap cursor-pointer transition-opacity"
                    style={{
                      color: selected ? inkColor : mutedInk,
                      opacity: selected ? 1 : 0.78,
                    }}
                  >
                    <span>{item.arabicText}</span>
                    {selected && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full"
                        style={{ backgroundColor: accentColor }}
                      />
                    )}
                  </button>
                  {isCustom && selected && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCustomDhikr(item.id);
                      }}
                      className="w-7 h-7 rounded-lg inline-flex items-center justify-center opacity-75 hover:opacity-100 cursor-pointer"
                      style={{ color: mutedInk }}
                      aria-label={t('delete') || 'حذف الذكر'}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Full-Bleed Sanctuary Stage + Desktop Active Adhkar Companion Rail */}
          <div className="relative flex-1 w-full flex flex-col lg:grid lg:grid-cols-12 min-h-0">
            {/* Primary Focal Column: Quiet Luminous Tasbih Sanctuary */}
            <section className="relative flex-1 lg:col-span-8 flex flex-col min-h-[calc(100dvh-165px)] md:min-h-[calc(100dvh-120px)]">
              {activeDhikr ? (
                <TasbihSceneCanvas
                  dhikr={activeDhikr}
                  onTap={handleTap}
                  onSelectTargetCount={(preset) => {
                    updateDhikrTarget(activeDhikr.id, preset, true);
                  }}
                  showTransliteration={settings.showTransliteration}
                  showTranslation={settings.showTranslation}
                  isArabic={isArabic}
                  characterId={settings.tasbihCharacterId}
                  vibrationEnabled={settings.vibration}
                  onToggleVibration={() => {
                    const next = !settings.vibration;
                    updateSettings({ vibration: next });
                    if (next) {
                      hapticService.trigger('tap');
                    } else {
                      hapticService.cancel();
                    }
                  }}
                  onDecrement={decrementDhikr}
                  onReset={handleReset}
                />
              ) : (
                <div className="flex-1 flex items-center justify-center px-6 py-12">
                  <p className="text-base font-bold" style={{ color: inkColor }}>
                    {t('noTasbihAvailable') || 'لا يوجد أذكار متاحة'}
                  </p>
                </div>
              )}
            </section>

            {/* Desktop Companion Rail: Clean Frosted Active Adhkar List with 2px Progress Tracks */}
            <aside className="hidden lg:flex lg:col-span-4 flex-col justify-center p-5 xl:p-8 z-20">
              <div
                className="flex flex-col rounded-2xl border backdrop-blur-xl overflow-hidden max-h-[calc(100dvh-170px)]"
                style={railStyle}
              >
                <div
                  className="px-5 py-4 border-b flex items-center justify-between gap-2 shrink-0"
                  style={{ borderColor: railStyle.borderColor }}
                >
                  <span className="text-sm font-bold">
                    {isArabic ? 'الأذكار النشطة' : 'Active Adhkar'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveSection('library')}
                    className="text-xs font-bold hover:underline cursor-pointer whitespace-nowrap"
                    style={{ color: accentColor }}
                  >
                    {isArabic ? 'تصفح المكتبة' : 'Browse Library'}
                  </button>
                </div>

                <div
                  className="flex-1 overflow-y-auto divide-y"
                  style={{ borderColor: railStyle.borderColor }}
                >
                  {dhikrList.map((item, idx) => {
                    const selected = idx === activeDhikrIndex;
                    const isCustom = item.id.startsWith('custom-');
                    const itemPct = Math.min(100, Math.round((item.count / Math.max(1, item.targetCount || 1)) * 100));
                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (settings.vibration && !selected) {
                            hapticService.trigger('select');
                          }
                          setActiveDhikr(idx);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setActiveDhikr(idx);
                          }
                        }}
                        className="px-5 py-3.5 flex flex-col gap-2 cursor-pointer transition-colors"
                        style={{
                          borderColor: railStyle.borderColor,
                          backgroundColor: selected
                            ? isGolden
                              ? 'rgba(245, 196, 81, 0.14)'
                              : isDark
                                ? 'rgba(229, 188, 102, 0.14)'
                                : 'rgba(184, 74, 39, 0.1)'
                            : 'transparent',
                        }}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p
                              className="text-sm font-bold truncate"
                              style={{ color: selected ? accentColor : inkColor }}
                            >
                              {item.arabicText}
                            </p>
                            {item.transliteration && (
                              <p className="text-xs opacity-65 truncate mt-0.5">
                                {item.transliteration}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className="text-xs font-bold tabular-nums"
                              style={{ color: selected ? accentColor : mutedInk }}
                            >
                              {item.count}/{item.targetCount}
                            </span>
                            {isCustom && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteCustomDhikr(item.id);
                                }}
                                className="w-7 h-7 rounded-lg inline-flex items-center justify-center opacity-65 hover:opacity-100 cursor-pointer"
                                aria-label={t('delete') || 'حذف الذكر'}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div
                          className="w-full h-[2px] rounded-full overflow-hidden"
                          style={{
                            backgroundColor: isGolden
                              ? 'rgba(245, 196, 81, 0.16)'
                              : isDark
                                ? 'rgba(255, 255, 255, 0.12)'
                                : 'rgba(92, 50, 28, 0.12)',
                          }}
                        >
                          <div
                            className="h-full rounded-full transition-[width] duration-200 ease-out"
                            style={{
                              width: `${itemPct}%`,
                              backgroundColor: selected ? accentColor : mutedInk,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </aside>
          </div>
        </main>
      )}

      {/* Add Custom Dhikr Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowAddModal(false)}
        >
          <form
            onSubmit={handleAddSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border"
            style={{
              backgroundColor: theme.card,
              color: theme.text,
              borderColor: theme.border,
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">{t('addNewTasbih') || 'إضافة تسبيح جديد'}</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-9 h-9 rounded-full inline-flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                aria-label={t('cancel') || 'إغلاق'}
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: theme.textSecondary }}>
                  {t('arabicText') || 'النص العربي'} *
                </label>
                <input
                  type="text"
                  value={arabicText}
                  onChange={(e) => setArabicText(e.target.value)}
                  placeholder={t('arabicTextPlaceholder') || 'مثال: سبحان الله وبحمده'}
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm focus:outline-none"
                  style={{ borderColor: theme.border, color: theme.text }}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: theme.textSecondary }}>
                  {t('transliteration') || 'النطق بالحروف اللاتينية (اختياري)'}
                </label>
                <input
                  type="text"
                  value={transliteration}
                  onChange={(e) => setTransliteration(e.target.value)}
                  placeholder={t('transliterationPlaceholder') || 'Subhanallahi wa bihamdihi'}
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm focus:outline-none"
                  style={{ borderColor: theme.border, color: theme.text }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: theme.textSecondary }}>
                  {t('translation') || 'المعنى أو الترجمة (اختياري)'}
                </label>
                <input
                  type="text"
                  value={translation}
                  onChange={(e) => setTranslation(e.target.value)}
                  placeholder="Glory and praise be to Allah"
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm focus:outline-none"
                  style={{ borderColor: theme.border, color: theme.text }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: theme.textSecondary }}>
                  {t('targetCount') || 'العدد المستهدف'}
                </label>
                <div className="flex items-center gap-2 mb-2">
                  {TARGET_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setTargetCount(preset);
                        if (settings.vibration) hapticService.trigger('select');
                      }}
                      className="flex-1 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer tabular-nums"
                      style={
                        targetCount === preset
                          ? {
                              backgroundColor: theme.accent,
                              color: isGolden ? '#0B0A07' : '#173B2D',
                              borderColor: theme.accent,
                            }
                          : { borderColor: theme.border, color: theme.text }
                      }
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={targetCount}
                  onChange={(e) => setTargetCount(Number(e.target.value) || 100)}
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm focus:outline-none tabular-nums"
                  style={{ borderColor: theme.border, color: theme.text }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: theme.textSecondary }}>
                  {t('color') || 'اللون'}
                </label>
                <div className="flex items-center gap-2.5">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setSelectedColor(c);
                        if (settings.vibration) hapticService.trigger('select');
                      }}
                      className={`w-8 h-8 rounded-full border-2 transition-transform cursor-pointer ${
                        selectedColor === c ? 'scale-110' : 'border-transparent'
                      }`}
                      style={{
                        backgroundColor: c,
                        borderColor: selectedColor === c ? theme.accent : 'transparent',
                      }}
                      aria-label={c}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-2.5 rounded-xl border text-sm font-bold cursor-pointer"
                style={{ borderColor: theme.border, color: theme.text }}
              >
                {t('cancel') || 'إلغاء'}
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition-opacity cursor-pointer"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
              >
                {t('save') || 'حفظ'}
              </button>
            </div>
          </form>
        </div>
      )}

      <Suspense fallback={null}>
        {showLeaderboardModal && (
          <TasbihLeaderboardModal
            open={showLeaderboardModal}
            onClose={() => {
              setShowLeaderboardModal(false);
            }}
            user={leaderboard.user}
            authReady={leaderboard.authReady}
            entries={leaderboard.entries}
            myEntry={leaderboard.myEntry}
            myRank={leaderboard.myRank}
            cloudActiveTodayCount={leaderboard.cloudActiveTodayCount}
            cloudTotalTasbih={leaderboard.cloudTotalTasbih}
            isLoading={leaderboard.isLoading}
            isSyncing={leaderboard.isSyncing}
            isSigningIn={leaderboard.isSigningIn}
            errorMessage={leaderboard.errorMessage}
            currentLocalDate={leaderboard.currentLocalDate}
            localTotalCount={totalCount}
            localTodayCount={todayStats.count}
            localStreak={streak}
            localUsers={tasbihUsers.users}
            activeLocalUserId={tasbihUsers.activeUserId}
            onAddLocalUser={tasbihUsers.addUser}
            onSwitchLocalUser={tasbihUsers.switchUser}
            onRemoveLocalUser={tasbihUsers.removeUser}
            getSortedEntries={leaderboard.getSortedEntries}
            onSignIn={leaderboard.signInWithGoogle}
            onSwitchGoogleAccount={leaderboard.switchGoogleAccount}
            onSignOut={leaderboard.signOutUser}
            onSyncNow={leaderboard.syncScore}
            onUpdateDisplayName={leaderboard.updateDisplayName}
            onLeaveLeaderboard={leaderboard.leaveLeaderboard}
          />
        )}
      </Suspense>
    </div>
  );
}
