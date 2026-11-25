import React, { useState } from 'react';
import {
  BarChart3,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  Vibrate,
  VibrateOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { TasbihSceneCanvas } from '@/components/TasbihSceneCanvas';
import { TasbihFocusAudioBar } from '@/components/TasbihFocusAudioBar';
import { TasbihLeaderboardModal } from '@/components/TasbihLeaderboardModal';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useTasbihLeaderboard } from '@/hooks/useTasbihLeaderboard';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useDialog } from '@/hooks/useDialog';
import { useTheme } from '@/theme/ThemeProvider';
import { hapticService } from '@/utils/hapticService';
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
  const leaderboard = useTasbihLeaderboard({
    totalCount,
    todayCount: todayStats.count,
    todayDate: todayStats.date,
    streak,
  });

  const handleOpenLeaderboard = () => {
    if (settings.vibration) {
      hapticService.trigger('select');
    }
    setShowLeaderboardModal(true);
    if (leaderboard.user) {
      void leaderboard.syncScore().catch(() => {});
    }
  };
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const isGolden = theme.isGolden;
  const isDark = theme.mode === 'dark';

  const handleTap = () => {
    const result = incrementDhikr();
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
      {/* Minimal Top Bar & Scrollable Dhikr Selector */}
      <header className="w-full max-w-[960px] mx-auto px-4 pt-3 pb-1 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenStatistics}
              className="w-11 h-11 rounded-full border flex items-center justify-center backdrop-blur-md transition-transform duration-150 active:scale-95 cursor-pointer shrink-0"
              style={topBtnStyle}
              aria-label={t('statistics') || 'الإحصائيات'}
              title={t('statistics') || 'الإحصائيات'}
            >
              <BarChart3 size={18} />
            </button>
            <button
              type="button"
              onClick={handleOpenLeaderboard}
              className="w-11 h-11 rounded-full border flex items-center justify-center backdrop-blur-md transition-transform duration-150 active:scale-95 cursor-pointer shrink-0"
              style={
                leaderboard.myRank
                  ? {
                      ...topBtnStyle,
                      borderColor: isGolden ? '#F5C451' : '#D4A853',
                    }
                  : topBtnStyle
              }
              aria-label="لوحة المتصدرين"
              title="لوحة المتصدرين"
            >
              <Trophy size={17} />
            </button>
          </div>

          {/* Compact Scrollable Dhikr Chips */}
          <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar px-1">
            {dhikrList.map((item, idx) => {
              const selected = idx === activeDhikrIndex;
              const isCustom = item.id.startsWith('custom-');
              return (
                <div key={item.id} className="relative shrink-0 flex items-center">
                  <button
                    type="button"
                    onClick={() => setActiveDhikr(idx)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-full border text-xs font-bold transition-all duration-150 whitespace-nowrap cursor-pointer ${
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
                      className="absolute end-1.5 w-6 h-6 rounded-full flex items-center justify-center opacity-80 hover:opacity-100 cursor-pointer"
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

          <button
            type="button"
            onClick={() => {
              if (settings.vibration) {
                hapticService.trigger('select');
              }
              setShowAddModal(true);
            }}
            className="w-11 h-11 rounded-full flex items-center justify-center shadow-sm transition-transform duration-150 active:scale-95 cursor-pointer shrink-0"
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
      </header>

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
          <div className="w-full max-w-[500px] mx-auto px-4 pb-1 relative z-20">
            <div
              className="rounded-2xl border backdrop-blur-xl px-2 py-1 flex items-center justify-between gap-1.5 surface-card"
              style={utilityBarStyle}
            >
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => updateSettings({ sound: !settings.sound })}
                className="w-11 h-11 rounded-xl flex items-center justify-center transition-colors duration-150 cursor-pointer"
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
                  const next = !settings.vibration;
                  updateSettings({ vibration: next });
                  if (next) {
                    hapticService.trigger('tap');
                  } else {
                    hapticService.cancel();
                  }
                }}
                className="w-11 h-11 rounded-xl flex items-center justify-center transition-colors duration-150 cursor-pointer"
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
              className="min-h-[44px] px-3 py-1 rounded-xl flex items-center gap-2 text-xs font-extrabold tabular-nums cursor-pointer hover:opacity-85 transition-opacity"
            >
              <span className="flex items-center gap-1">
                <Sparkles
                  size={13}
                  color={isGolden ? '#FFD166' : isDark ? '#D4A853' : '#B95729'}
                />
                <span>
                  {t('today') || 'اليوم'}: {todayStats.count}
                </span>
              </span>
              <span className="opacity-35">·</span>
              <span className="flex items-center gap-1">
                <Flame size={13} className="text-amber-500" />
                <span>
                  {streak} {t('days') || 'يوم'}
                </span>
              </span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleOpenLeaderboard}
                className="w-11 h-11 rounded-xl flex items-center justify-center transition-colors duration-150 cursor-pointer"
                style={{
                  backgroundColor: leaderboard.myRank
                    ? isGolden
                      ? 'rgba(245, 196, 81, 0.18)'
                      : isDark
                        ? 'rgba(212, 168, 83, 0.18)'
                        : 'rgba(185, 87, 41, 0.12)'
                    : 'transparent',
                  color: isGolden ? '#FFD166' : isDark ? '#D4A853' : '#B95729',
                }}
                aria-label="لوحة المتصدرين"
                title={
                  leaderboard.myRank
                    ? `لوحة المتصدرين · ترتيبك #${leaderboard.myRank}`
                    : 'لوحة المتصدرين'
                }
              >
                <Trophy size={16} />
              </button>

              <button
                type="button"
                onClick={decrementDhikr}
                disabled={activeDhikr.count <= 0}
                className="w-11 h-11 rounded-xl flex items-center justify-center disabled:opacity-35 transition-opacity cursor-pointer"
                aria-label={t('undo') || 'تراجع'}
                title={t('undo') || 'تراجع'}
              >
                <Minus size={17} />
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={activeDhikr.count <= 0}
                className="w-11 h-11 rounded-xl flex items-center justify-center disabled:opacity-35 transition-opacity cursor-pointer"
                aria-label={t('reset') || 'تصفير'}
                title={t('reset') || 'تصفير'}
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
        </div>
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

      <TasbihLeaderboardModal
        open={showLeaderboardModal}
        onClose={() => setShowLeaderboardModal(false)}
        user={leaderboard.user}
        authReady={leaderboard.authReady}
        entries={leaderboard.entries}
        myEntry={leaderboard.myEntry}
        myRank={leaderboard.myRank}
        isLoading={leaderboard.isLoading}
        isSyncing={leaderboard.isSyncing}
        isSigningIn={leaderboard.isSigningIn}
        errorMessage={leaderboard.errorMessage}
        currentLocalDate={leaderboard.currentLocalDate}
        localTotalCount={totalCount}
        localTodayCount={todayStats.count}
        localStreak={streak}
        getSortedEntries={leaderboard.getSortedEntries}
        onSignIn={leaderboard.signInWithGoogle}
        onSignOut={leaderboard.signOutUser}
        onSyncNow={leaderboard.syncScore}
        onUpdateDisplayName={leaderboard.updateDisplayName}
        onLeaveLeaderboard={leaderboard.leaveLeaderboard}
      />
    </div>
  );
}
