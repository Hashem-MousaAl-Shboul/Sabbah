import React, { Suspense, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Flame,
  ListMusic,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  User,
  UserPlus,
  Users,
  Vibrate,
  VibrateOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { TasbihSceneCanvas } from '@/components/TasbihSceneCanvas';
import { DailyGoalProgressRing } from '@/components/DailyGoalProgressRing';
import { TasbihFocusAudioBar } from '@/components/TasbihFocusAudioBar';

import { lazyNamed } from '@/utils/lazyImport';

const TasbihLeaderboardModal = lazyNamed(
  () => import('@/components/TasbihLeaderboardModal'),
  'TasbihLeaderboardModal'
);
const TasbihSoundLibraryModal = lazyNamed(
  () => import('@/components/TasbihSoundLibraryModal'),
  'TasbihSoundLibraryModal'
);
const TasbihDhikrLibrarySection = lazyNamed(
  () => import('@/components/TasbihDhikrLibrarySection'),
  'TasbihDhikrLibrarySection'
);
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useTasbihLeaderboard } from '@/hooks/useTasbihLeaderboard';
import {
  computeTotalTasbihParticipants,
  useTasbihUsers,
} from '@/hooks/useTasbihUsers';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useDialog } from '@/hooks/useDialog';
import { useTheme } from '@/theme/useTheme';
import { hapticService } from '@/utils/hapticService';
import {
  DEFAULT_TAP_SOUND_ID,
  getTasbihSoundPreset,
} from '@/utils/soundService';
import type { HexColor } from '@/types';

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
  const { showToast, showConfirm } = useDialog();
  const theme = useTheme();

  const [activeSection, setActiveSection] = useState<'counter' | 'library'>('counter');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
  const [openAddUserDirectly, setOpenAddUserDirectly] = useState(false);
  const [showSoundLibraryModal, setShowSoundLibraryModal] = useState(false);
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

  const totalTasbihParticipants = computeTotalTasbihParticipants({
    deviceUsersCount: tasbihUsers.users.length,
    cloudParticipantsCount: leaderboard.entries.length,
    isSignedIn: Boolean(leaderboard.user),
  });

  const handleOpenLeaderboard = (focusAddUser = false) => {
    if (settings.vibration) {
      hapticService.trigger('select');
    }
    setOpenAddUserDirectly(focusAddUser);
    setShowLeaderboardModal(true);
    if (leaderboard.user) {
      void leaderboard.syncScore().catch(() => {});
    }
  };
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const isGolden = theme.isGolden;
  const isDark = theme.mode === 'dark';
  const activeTapSoundId = settings.tapSoundId || DEFAULT_TAP_SOUND_ID;
  const activeSoundPreset = getTasbihSoundPreset(activeTapSoundId);

  const handleTap = () => {
    const result = incrementDhikr();
    tasbihUsers.recordTapForActiveUser();
    if (result.completed && activeDhikr && result.newCount === activeDhikr.targetCount) {
      showToast(
        `تقبل الله منا ومنكم · ${activeDhikr.arabicText}`,
        'success'
      );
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

  // Full-bleed atmospheric backdrop seamlessly matching the dune foreground at the bottom
  const sceneBackground = isGolden
    ? 'linear-gradient(180deg, #0B0A07 0%, #17120A 32%, #241B0D 66%, #3C2B0E 100%)'
    : isDark
      ? 'linear-gradient(180deg, #141825 0%, #1D2234 34%, #2B2427 68%, #4F3628 100%)'
      : 'linear-gradient(180deg, #FFF8F0 0%, #FCECD9 28%, #F6C69C 62%, #E5A06B 84%, #D88B53 100%)';

  const topBtnStyle: React.CSSProperties = isGolden
    ? {
        backgroundColor: 'rgba(245, 196, 81, 0.14)',
        borderColor: 'rgba(245, 196, 81, 0.45)',
        color: '#FFD166',
      }
    : isDark
      ? {
          backgroundColor: 'rgba(255, 255, 255, 0.08)',
          borderColor: 'rgba(212, 168, 83, 0.28)',
          color: '#F5C451',
        }
      : {
          backgroundColor: 'rgba(255, 252, 247, 0.72)',
          borderColor: 'rgba(130, 88, 58, 0.24)',
          color: '#4E3122',
        };

  const utilityBarStyle: React.CSSProperties = isGolden
    ? {
        backgroundColor: 'rgba(18, 15, 8, 0.78)',
        borderColor: 'rgba(245, 196, 81, 0.42)',
        color: '#FFF7DF',
      }
    : isDark
      ? {
          backgroundColor: 'rgba(23, 28, 41, 0.82)',
          borderColor: 'rgba(212, 168, 83, 0.28)',
          color: '#FFFFFF',
        }
      : {
          backgroundColor: 'rgba(255, 250, 244, 0.78)',
          borderColor: 'rgba(130, 88, 58, 0.25)',
          color: '#341D13',
        };

  return (
    <div
      className="flex-1 flex flex-col min-h-full transition-colors pb-[86px]"
      style={{ background: sceneBackground }}
    >
      {/* Minimal Top Bar, Section Switcher & Scrollable Dhikr Selector */}
      <header className="w-full max-w-[960px] mx-auto px-4 pt-3 pb-1 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenStatistics}
              className="w-11 h-11 rounded-2xl border flex items-center justify-center backdrop-blur-md transition-transform duration-150 active:scale-95 cursor-pointer shrink-0"
              style={topBtnStyle}
              aria-label={t('statistics') || 'الإحصائيات'}
              title={t('statistics') || 'الإحصائيات'}
            >
              <BarChart3 size={18} />
            </button>
            <button
              type="button"
              onClick={() => handleOpenLeaderboard(false)}
              className="w-11 h-11 rounded-2xl border flex items-center justify-center backdrop-blur-md transition-transform duration-150 active:scale-95 cursor-pointer shrink-0"
              style={
                leaderboard.myRank
                  ? {
                      ...topBtnStyle,
                      borderColor: isGolden ? '#F5C451' : '#D4A853',
                    }
                  : topBtnStyle
              }
              aria-label={`المسبّحون ولوحة المتصدرين (${totalTasbihParticipants})`}
              title={`المسبّحون ولوحة المتصدرين (${totalTasbihParticipants})`}
            >
              <Trophy size={17} />
            </button>
          </div>

          {/* Counter / Library Section Switcher */}
          <div
            role="tablist"
            aria-label={isArabic ? 'أقسام شاشة التسبيح' : 'Tasbih sections'}
            className="flex items-center gap-1 p-1 rounded-2xl border backdrop-blur-md shrink-0"
            style={topBtnStyle}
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
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
              style={
                activeSection === 'counter'
                  ? {
                      backgroundColor: isGolden
                        ? '#F5C451'
                        : isDark
                          ? '#D4A853'
                          : '#3A1F14',
                      color: isGolden
                        ? '#0B0A07'
                        : isDark
                          ? '#171C29'
                          : '#FFF8F0',
                    }
                  : { color: topBtnStyle.color }
              }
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
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer"
              style={
                activeSection === 'library'
                  ? {
                      backgroundColor: isGolden
                        ? '#F5C451'
                        : isDark
                          ? '#D4A853'
                          : '#3A1F14',
                      color: isGolden
                        ? '#0B0A07'
                        : isDark
                          ? '#171C29'
                          : '#FFF8F0',
                    }
                  : { color: topBtnStyle.color }
              }
            >
              <BookOpen size={13} />
              <span>{isArabic ? 'المكتبة' : 'Library'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (settings.vibration) {
                hapticService.trigger('select');
              }
              setShowAddModal(true);
            }}
            className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-sm transition-transform duration-150 active:scale-95 cursor-pointer shrink-0"
            style={{
              backgroundColor: isGolden ? '#F5C451' : isDark ? '#D4A853' : '#B95729',
              color: isGolden || isDark ? '#0B0A07' : '#FFFDF9',
            }}
            aria-label={t('addNewTasbih') || 'إضافة تسبيح جديد'}
            title={t('addNewTasbih') || 'إضافة تسبيح جديد'}
          >
            <Plus size={19} strokeWidth={2.5} />
          </button>
        </div>

        {/* Compact Scrollable Dhikr Selector (shown in Counter view) */}
        {activeSection === 'counter' && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-0.5">
            {dhikrList.map((item, idx) => {
              const selected = idx === activeDhikrIndex;
              const isCustom = item.id.startsWith('custom-');
              return (
                <div key={item.id} className="relative shrink-0 flex items-center">
                  <button
                    type="button"
                    onClick={() => setActiveDhikr(idx)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                      isCustom && selected ? 'pe-8' : ''
                    }`}
                    style={
                      selected
                        ? isGolden
                          ? {
                              backgroundColor: '#F5C451',
                              borderColor: '#F5C451',
                              color: '#0B0A07',
                            }
                          : isDark
                            ? {
                                backgroundColor: '#D4A853',
                                borderColor: '#D4A853',
                                color: '#171C29',
                              }
                            : {
                                backgroundColor: '#3A1F14',
                                borderColor: '#3A1F14',
                                color: '#FFF8F0',
                              }
                        : topBtnStyle
                    }
                  >
                    {item.arabicText}
                  </button>
                  {isCustom && selected && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCustomDhikr(item.id);
                      }}
                      className="absolute end-1.5 w-6 h-6 rounded-lg flex items-center justify-center opacity-80 hover:opacity-100 cursor-pointer"
                      style={{
                        color: isGolden ? '#0B0A07' : isDark ? '#171C29' : '#FFF8F0',
                      }}
                      aria-label={t('delete') || 'حذف الذكر'}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </header>

      {activeSection === 'library' ? (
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
      ) : (
        <>
          {/* Unified Goal Progress & Participants Deck (Single Elevation + Hairline Divider) */}
          <div className="w-full max-w-[520px] mx-auto px-3.5 sm:px-4 pt-1 relative z-20">
            <div
              className="rounded-2xl border backdrop-blur-xl overflow-hidden surface-card divide-y"
              style={{
                ...utilityBarStyle,
                borderColor: utilityBarStyle.borderColor,
              }}
            >
              <DailyGoalProgressRing
                todayCount={todayStats.count}
                dailyGoal={settings.dailyGoal || 100}
                vibrationEnabled={settings.vibration}
                onUpdateDailyGoal={(nextGoal) => updateSettings({ dailyGoal: nextGoal })}
                onOpenStatistics={onOpenStatistics}
              />

              <div
                className="px-3.5 py-1.5 flex items-center justify-between gap-2"
                style={{ borderColor: utilityBarStyle.borderColor }}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => handleOpenLeaderboard(false)}
                    className="min-h-[36px] flex items-center gap-1.5 text-xs font-extrabold shrink-0 text-start cursor-pointer hover:opacity-85 transition-opacity"
                    aria-label={`عدد المسبّحين: ${totalTasbihParticipants}`}
                  >
                    <Users
                      size={14}
                      className="shrink-0"
                      style={{
                        color: isGolden ? '#FFD166' : isDark ? '#D4A853' : '#B95729',
                      }}
                    />
                    <span>
                      {isArabic ? 'المسبّحون:' : 'Users:'}{' '}
                      <strong
                        className="tabular-nums"
                        style={{
                          color: isGolden ? '#FFD166' : isDark ? '#D4A853' : '#B95729',
                        }}
                      >
                        {totalTasbihParticipants}
                      </strong>
                    </span>
                  </button>

                  <span className="opacity-35 shrink-0" aria-hidden="true">
                    ·
                  </span>

                  <span className="flex items-center gap-1 text-[11px] font-bold opacity-80 truncate min-w-0">
                    <User size={12} className="shrink-0" />
                    <span className="truncate">{tasbihUsers.activeUser.name}</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenLeaderboard(true)}
                  className="min-h-[34px] px-2.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-transform active:scale-95 whitespace-nowrap"
                  style={{
                    borderColor: isGolden
                      ? 'rgba(245, 196, 81, 0.38)'
                      : isDark
                        ? 'rgba(212, 168, 83, 0.28)'
                        : 'rgba(130, 88, 58, 0.24)',
                    color: isGolden ? '#FFD166' : isDark ? '#D4A853' : '#B95729',
                    backgroundColor: isGolden
                      ? 'rgba(245, 196, 81, 0.1)'
                      : isDark
                        ? 'rgba(212, 168, 83, 0.1)'
                        : 'rgba(185, 87, 41, 0.08)',
                  }}
                  aria-label={isArabic ? 'إضافة مستخدم' : 'Add user'}
                >
                  <UserPlus size={12} />
                  <span>{isArabic ? 'إضافة مستخدم' : 'Add User'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Faithful Full-Scene Tasbih Canvas */}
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
            />
          ) : (
            <div className="flex-1 flex items-center justify-center px-4">
              <div
                className="rounded-2xl p-8 text-center border"
                style={utilityBarStyle}
              >
                {t('noTasbihAvailable') || 'لا يوجد أذكار متاحة'}
              </div>
            </div>
          )}

          {/* Low-volume Relaxing Focus Chant Audio Loop & Sleek Glass Utility Bar */}
          {activeDhikr && (
            <>
              <TasbihFocusAudioBar
                activeDhikrArabic={activeDhikr.arabicText}
                activeDhikrTransliteration={activeDhikr.transliteration}
                isArabic={isArabic}
                vibrationEnabled={settings.vibration}
              />
              <div className="w-full max-w-[520px] mx-auto px-3.5 sm:px-4 pb-1 relative z-20">
                <div
                  className="rounded-2xl border backdrop-blur-xl px-2 py-1 flex items-center justify-between gap-1.5 surface-card"
                  style={utilityBarStyle}
                >
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateSettings({ sound: !settings.sound })}
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-colors duration-150 cursor-pointer shrink-0"
                      style={{
                        backgroundColor: settings.sound
                          ? isGolden
                            ? 'rgba(245, 196, 81, 0.22)'
                            : isDark
                              ? 'rgba(212, 168, 83, 0.2)'
                              : 'rgba(185, 87, 41, 0.14)'
                          : 'transparent',
                        color: settings.sound
                          ? isGolden
                            ? '#FFD166'
                            : isDark
                              ? '#D4A853'
                              : '#B95729'
                          : 'currentColor',
                        opacity: settings.sound ? 1 : 0.55,
                      }}
                      aria-label={t('sound') || 'صوت التسبيح'}
                      title={t('sound') || 'صوت التسبيح'}
                    >
                      {settings.sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (settings.vibration) {
                          hapticService.trigger('select');
                        }
                        setShowSoundLibraryModal(true);
                      }}
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-colors duration-150 cursor-pointer shrink-0 relative"
                      style={{
                        backgroundColor: isGolden
                          ? 'rgba(245, 196, 81, 0.14)'
                          : isDark
                            ? 'rgba(212, 168, 83, 0.14)'
                            : 'rgba(185, 87, 41, 0.1)',
                        color: isGolden
                          ? '#FFD166'
                          : isDark
                            ? '#D4A853'
                            : '#B95729',
                      }}
                      aria-label={
                        isArabic
                          ? `مكتبة الأصوات · ${activeSoundPreset.nameAr}`
                          : `Sound Library · ${activeSoundPreset.nameEn}`
                      }
                      title={
                        isArabic
                          ? `مكتبة الأصوات (${activeSoundPreset.nameAr})`
                          : `Sound Library (${activeSoundPreset.nameEn})`
                      }
                    >
                      <ListMusic size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const next = !settings.vibration;
                        updateSettings({ vibration: next });
                        if (next) {
                          hapticService.trigger('tap');
                        } else {
                          hapticService.cancel();
                        }
                      }}
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-colors duration-150 cursor-pointer shrink-0"
                      style={{
                        backgroundColor: settings.vibration
                          ? isGolden
                            ? 'rgba(245, 196, 81, 0.22)'
                            : isDark
                              ? 'rgba(212, 168, 83, 0.2)'
                              : 'rgba(185, 87, 41, 0.14)'
                          : 'transparent',
                        color: settings.vibration
                          ? isGolden
                            ? '#FFD166'
                            : isDark
                              ? '#D4A853'
                              : '#B95729'
                          : 'currentColor',
                        opacity: settings.vibration ? 1 : 0.55,
                      }}
                      aria-label={t('vibration') || 'الاهتزاز'}
                      title={t('vibration') || 'الاهتزاز'}
                    >
                      {settings.vibration ? <Vibrate size={17} /> : <VibrateOff size={17} />}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenStatistics}
                    className="min-h-[40px] sm:min-h-[44px] px-2 sm:px-3 py-1 rounded-xl flex items-center gap-1.5 text-[11.5px] sm:text-xs font-extrabold tabular-nums cursor-pointer hover:opacity-85 transition-opacity min-w-0"
                  >
                    <span className="flex items-center gap-1 truncate">
                      <Sparkles
                        size={12}
                        className="shrink-0"
                        color={isGolden ? '#FFD166' : isDark ? '#D4A853' : '#B95729'}
                      />
                      <span className="truncate">
                        {t('today') || 'اليوم'}: {todayStats.count}
                      </span>
                    </span>
                    <span className="opacity-35 shrink-0">·</span>
                    <span className="flex items-center gap-1 shrink-0">
                      <Flame size={12} className="text-amber-500 shrink-0" />
                      <span>
                        {streak} {t('days') || 'يوم'}
                      </span>
                    </span>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={decrementDhikr}
                      disabled={activeDhikr.count <= 0}
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center disabled:opacity-35 transition-opacity cursor-pointer shrink-0"
                      aria-label={t('undo') || 'تراجع'}
                      title={t('undo') || 'تراجع'}
                    >
                      <Minus size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={handleReset}
                      disabled={activeDhikr.count <= 0}
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center disabled:opacity-35 transition-opacity cursor-pointer shrink-0"
                      aria-label={t('reset') || 'تصفير'}
                      title={t('reset') || 'تصفير'}
                    >
                      <RotateCcw size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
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
            className="w-full max-w-[440px] rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl border"
            style={{
              backgroundColor: theme.card,
              color: theme.text,
              borderColor: theme.border,
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold">{t('addNewTasbih') || 'إضافة تسبيح جديد'}</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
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
                      className="flex-1 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer"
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
                  className="w-full px-3.5 py-2 rounded-xl border bg-transparent text-sm focus:outline-none"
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
            initialShowAddUser={openAddUserDirectly}
            onClose={() => {
              setShowLeaderboardModal(false);
              setOpenAddUserDirectly(false);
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

        {showSoundLibraryModal && (
          <TasbihSoundLibraryModal
            open={showSoundLibraryModal}
            onClose={() => setShowSoundLibraryModal(false)}
            selectedSoundId={activeTapSoundId}
            soundEnabled={settings.sound}
            vibrationEnabled={settings.vibration}
            isArabic={isArabic}
            onSelectSound={(tapSoundId) =>
              updateSettings({ tapSoundId, sound: true })
            }
            onToggleSound={() => updateSettings({ sound: !settings.sound })}
          />
        )}
      </Suspense>
    </div>
  );
}
