import { useEffect, useRef, Suspense } from 'react';
import { AppProviders } from '@/components/AppProviders';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ThemedBackground } from '@/components/ThemedBackground';
import { DesktopTopNav } from '@/components/DesktopTopNav';
import { OptimizedTabBar } from '@/components/OptimizedTabBar';
import { QuranMiniPlayer } from '@/components/QuranMiniPlayer';
import { AdhanMiniPlayer } from '@/components/AdhanMiniPlayer';
import { TasbihPage } from '@/pages/TasbihPage';
import { useScreenRouter } from '@/hooks/useScreenRouter';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useFirestoreDailyStats } from '@/hooks/useFirestoreDailyStats';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useDialog } from '@/hooks/useDialog';
import { useQuranAudio } from '@/hooks/useQuranAudio';
import { useAdhanStore } from '@/hooks/useAdhanStore';
import { useTheme } from '@/theme/useTheme';
import {
  checkAndTriggerScheduledReminders,
  getNextScheduledDelayMs,
  registerNotificationServiceWorker,
} from '@/utils/notificationService';
import { soundService } from '@/utils/soundService';
import { hapticService } from '@/utils/hapticService';
import { speakExitDhikr, unlockExitDhikrSpeech } from '@/utils/exitDhikrService';
import { tasbihLoopService } from '@/utils/tasbihLoopService';
import { adhkarAudioService } from '@/utils/adhkarAudioService';
import { lazyNamed } from '@/utils/lazyImport';

const AdhkarPage = lazyNamed(() => import('@/pages/AdhkarPage'), 'AdhkarPage');
const AdhanPage = lazyNamed(() => import('@/pages/AdhanPage'), 'AdhanPage');
const QiblaPage = lazyNamed(() => import('@/pages/QiblaPage'), 'QiblaPage');
const QuranPage = lazyNamed(() => import('@/pages/QuranPage'), 'QuranPage');
const QuranReaderPage = lazyNamed(
  () => import('@/pages/QuranReaderPage'),
  'QuranReaderPage'
);
const SettingsPage = lazyNamed(() => import('@/pages/SettingsPage'), 'SettingsPage');
const StatisticsPage = lazyNamed(() => import('@/pages/StatisticsPage'), 'StatisticsPage');
const PrivacyPolicyPage = lazyNamed(
  () => import('@/pages/PrivacyPolicyPage'),
  'PrivacyPolicyPage'
);
const TermsOfUsePage = lazyNamed(() => import('@/pages/TermsOfUsePage'), 'TermsOfUsePage');

function PageLoadingFallback() {
  const theme = useTheme();
  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-[55vh] gap-3 px-4">
      <div
        className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin"
        style={{
          borderColor: theme.accent,
          borderTopColor: 'transparent',
        }}
      />
    </div>
  );
}

function AppShell() {
  const {
    activeTab,
    subView,
    visitedTabs,
    navigateTo,
    openSubView,
    openReader,
    goBack,
    isScreenActive,
  } = useScreenRouter();
  const { settings, stats, activeDhikr } = useTasbihStore();
  const { user: authUser } = useFirestoreDailyStats({ localStats: stats, autoSync: true });
  const { t } = useLanguageStore();
  const { showToast } = useDialog();
  const { currentSurah, isPlaying: isQuranPlaying } = useQuranAudio();
  const { isAdhanPlaying, isAdhanPaused, isAdhanLoading, playingMuezzinId } = useAdhanStore();

  const exitConfigRef = useRef({
    enabled: settings.exitDhikrEnabled ?? true,
    phraseId: settings.exitDhikrPhraseId ?? 'rotate',
    activeDhikrArabic: activeDhikr?.arabicText,
    isQuranPlaying,
    isAdhanPlaying,
    ttsSpeed: settings.ttsSpeed,
  });
  exitConfigRef.current = {
    enabled: settings.exitDhikrEnabled ?? true,
    phraseId: settings.exitDhikrPhraseId ?? 'rotate',
    activeDhikrArabic: activeDhikr?.arabicText,
    isQuranPlaying,
    isAdhanPlaying,
    ttsSpeed: settings.ttsSpeed,
  };

  useEffect(() => {
    const handleUnlock = () => {
      unlockExitDhikrSpeech();
    };
    const triggerExitSpeech = () => {
      const cfg = exitConfigRef.current;
      speakExitDhikr({
        enabled: cfg.enabled,
        phraseId: cfg.phraseId,
        activeDhikrArabic: cfg.activeDhikrArabic,
        isOtherAudioPlaying:
          cfg.isQuranPlaying || cfg.isAdhanPlaying || tasbihLoopService.getState().isPlaying,
        rate: cfg.ttsSpeed ? Math.max(0.75, Math.min(1.15, cfg.ttsSpeed * 0.9)) : 0.9,
      });
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        triggerExitSpeech();
      }
    };

    window.addEventListener('pointerdown', handleUnlock, { passive: true, once: true });
    window.addEventListener('keydown', handleUnlock, { passive: true, once: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', triggerExitSpeech);

    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', triggerExitSpeech);
    };
  }, []);

  // Coordinate kept-alive screen audio cleanly when leaving Tasbih or Adhkar
  useEffect(() => {
    if (!isScreenActive('tasbih')) {
      tasbihLoopService.stop();
    }
    if (!isScreenActive('adhkar')) {
      adhkarAudioService.stop();
    }
  }, [isScreenActive]);

  // Idle preload secondary tab chunks after initial render so tab switches feel instant
  useEffect(() => {
    const preload = () => {
      void import('@/pages/AdhanPage');
      void import('@/pages/AdhkarPage');
      void import('@/pages/QuranPage');
      void import('@/pages/QiblaPage');
      void import('@/pages/SettingsPage');
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(preload, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = globalThis.setTimeout(preload, 700);
    return () => globalThis.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!settings.notifications) return;

    void registerNotificationServiceWorker();

    const morningTime = settings.morningReminderTime || '06:00';
    const eveningTime = settings.eveningReminderTime || '18:00';

    const runCheck = () => {
      checkAndTriggerScheduledReminders({
        notificationsEnabled: settings.notifications,
        morningTime,
        eveningTime,
        dailyTasbihEnabled: false,
        title: t('appName') || 'سبّح',
        morningBody: t('morningReminderBody') || 'حان وقت أذكار الصباح والتسبيح',
        eveningBody: t('eveningReminderBody') || 'حان وقت أذكار المساء والاستغفار',
        onInAppReminder: (message) => {
          showToast(message, 'info');
          if (settings.sound) {
            soundService.playMilestoneSync();
          }
          if (settings.vibration) {
            hapticService.trigger('milestone');
          }
        },
      });
    };

    let exactTimeoutId: number | null = null;
    const armNextTimer = () => {
      if (exactTimeoutId !== null) {
        window.clearTimeout(exactTimeoutId);
        exactTimeoutId = null;
      }
      const ms = getNextScheduledDelayMs([morningTime, eveningTime]);
      if (ms !== null && ms <= 24 * 60 * 60 * 1000) {
        exactTimeoutId = window.setTimeout(() => {
          runCheck();
          armNextTimer();
        }, ms);
      }
    };

    runCheck();
    armNextTimer();
    const intervalId = window.setInterval(runCheck, 20_000);

    const handleResume = () => {
      if (document.visibilityState === 'visible') {
        runCheck();
        armNextTimer();
      }
    };
    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);

    return () => {
      window.clearInterval(intervalId);
      if (exactTimeoutId !== null) {
        window.clearTimeout(exactTimeoutId);
      }
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
    };
  }, [
    settings.notifications,
    settings.morningReminderTime,
    settings.eveningReminderTime,
    settings.sound,
    settings.vibration,
    showToast,
    t,
  ]);

  const hasFloatingAdhanBar = Boolean(
    activeTab !== 'adhan' &&
      playingMuezzinId &&
      (isAdhanPlaying || isAdhanPaused || isAdhanLoading)
  );
  const hasFloatingQuranBar = Boolean(currentSurah);
  const extraBottomClearanceClass =
    hasFloatingAdhanBar && hasFloatingQuranBar
      ? 'pb-36 md:pb-24'
      : hasFloatingAdhanBar || hasFloatingQuranBar
        ? 'pb-20 md:pb-16'
        : activeTab === 'tasbih'
          ? ''
          : 'md:pb-6';

  if (subView.type === 'quran-reader') {
    return (
      <ErrorBoundary onResetRoute={() => navigateTo('quran', { type: 'tabs' })}>
        <Suspense fallback={<PageLoadingFallback />}>
          <div className="min-h-dvh flex flex-col animate-screen-enter">
            <QuranReaderPage
              initialSurahNumber={subView.surahNumber}
              initialPageNumber={subView.pageNumber}
              initialAyahNumber={subView.ayahNumber}
              onBack={goBack}
            />
          </div>
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <ThemedBackground>
      <ErrorBoundary onResetRoute={() => navigateTo('tasbih', { type: 'tabs' })}>
        <Suspense fallback={<PageLoadingFallback />}>
          {subView.type === 'statistics' && (
            <div className="flex-1 flex flex-col animate-screen-enter">
              <StatisticsPage onBack={goBack} />
            </div>
          )}
          {subView.type === 'privacy' && (
            <div className="flex-1 flex flex-col animate-screen-enter">
              <PrivacyPolicyPage onBack={goBack} />
            </div>
          )}
          {subView.type === 'terms' && (
            <div className="flex-1 flex flex-col animate-screen-enter">
              <TermsOfUsePage onBack={goBack} />
            </div>
          )}

          {/* Kept-alive Tab Viewport: preserves scroll, search queries, and sub-tabs across switches */}
          <div
            className={
              subView.type === 'tabs'
                ? 'flex-1 flex flex-col'
                : 'hidden'
            }
            aria-hidden={subView.type !== 'tabs'}
          >
            <DesktopTopNav
              activeTab={activeTab}
              onSelectTab={(tab) => navigateTo(tab, { type: 'tabs' })}
              onOpenStatistics={() => openSubView({ type: 'statistics' })}
              profilePhotoURL={authUser?.photoURL ?? null}
            />

            <div className={`flex-1 flex flex-col ${extraBottomClearanceClass}`}>
              {visitedTabs.has('tasbih') && (
                <div
                  className={
                    activeTab === 'tasbih'
                      ? 'flex-1 flex flex-col animate-screen-enter'
                      : 'hidden'
                  }
                  aria-hidden={activeTab !== 'tasbih'}
                >
                  <TasbihPage
                    onOpenStatistics={() => openSubView({ type: 'statistics' }, { sourceTab: 'tasbih' })}
                  />
                </div>
              )}

              {visitedTabs.has('adhan') && (
                <div
                  className={
                    activeTab === 'adhan'
                      ? 'flex-1 flex flex-col animate-screen-enter'
                      : 'hidden'
                  }
                  aria-hidden={activeTab !== 'adhan'}
                >
                  <AdhanPage />
                </div>
              )}

              {visitedTabs.has('qibla') && (
                <div
                  className={
                    activeTab === 'qibla'
                      ? 'flex-1 flex flex-col animate-screen-enter'
                      : 'hidden'
                  }
                  aria-hidden={activeTab !== 'qibla'}
                >
                  <QiblaPage />
                </div>
              )}

              {visitedTabs.has('quran') && (
                <div
                  className={
                    activeTab === 'quran'
                      ? 'flex-1 flex flex-col animate-screen-enter'
                      : 'hidden'
                  }
                  aria-hidden={activeTab !== 'quran'}
                >
                  <QuranPage onOpenReader={openReader} />
                </div>
              )}

              {visitedTabs.has('adhkar') && (
                <div
                  className={
                    activeTab === 'adhkar'
                      ? 'flex-1 flex flex-col animate-screen-enter'
                      : 'hidden'
                  }
                  aria-hidden={activeTab !== 'adhkar'}
                >
                  <AdhkarPage />
                </div>
              )}

              {visitedTabs.has('settings') && (
                <div
                  className={
                    activeTab === 'settings'
                      ? 'flex-1 flex flex-col animate-screen-enter'
                      : 'hidden'
                  }
                  aria-hidden={activeTab !== 'settings'}
                >
                  <SettingsPage
                    onOpenStatistics={() =>
                      openSubView({ type: 'statistics' }, { sourceTab: 'settings' })
                    }
                    onOpenPrivacy={() =>
                      openSubView({ type: 'privacy' }, { sourceTab: 'settings' })
                    }
                    onOpenTerms={() =>
                      openSubView({ type: 'terms' }, { sourceTab: 'settings' })
                    }
                  />
                </div>
              )}
            </div>

            <AdhanMiniPlayer
              hidden={activeTab === 'adhan'}
              onOpenAdhan={() => navigateTo('adhan', { type: 'tabs' })}
            />
            <QuranMiniPlayer
              onOpenReader={(surahNum) => openReader({ surahNumber: surahNum })}
            />
            <OptimizedTabBar
              activeTab={activeTab}
              onSelectTab={(tab) => navigateTo(tab, { type: 'tabs' })}
              profilePhotoURL={authUser?.photoURL ?? null}
            />
          </div>
        </Suspense>
      </ErrorBoundary>
    </ThemedBackground>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <AppProviders>
        <AppShell />
      </AppProviders>
    </ErrorBoundary>
  );
}

export default App;
