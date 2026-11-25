import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { AppProviders } from '@/components/AppProviders';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ThemedBackground } from '@/components/ThemedBackground';
import { OptimizedTabBar, type TabRoute } from '@/components/OptimizedTabBar';
import { QuranMiniPlayer } from '@/components/QuranMiniPlayer';
import { AdhanMiniPlayer } from '@/components/AdhanMiniPlayer';
import { TasbihPage } from '@/pages/TasbihPage';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useFirestoreDailyStats } from '@/hooks/useFirestoreDailyStats';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useDialog } from '@/hooks/useDialog';
import { useQuranAudio } from '@/hooks/useQuranAudio';
import { useAdhanStore } from '@/hooks/useAdhanStore';
import { useTheme } from '@/theme/ThemeProvider';
import {
  checkAndTriggerScheduledReminders,
  getMsUntilNextLocalTime,
} from '@/utils/notificationService';

const AdhkarPage = lazy(() =>
  import('@/pages/AdhkarPage').then((m) => ({ default: m.AdhkarPage }))
);
const AdhanPage = lazy(() =>
  import('@/pages/AdhanPage').then((m) => ({ default: m.AdhanPage }))
);
const QiblaPage = lazy(() =>
  import('@/pages/QiblaPage').then((m) => ({ default: m.QiblaPage }))
);
const QuranPage = lazy(() =>
  import('@/pages/QuranPage').then((m) => ({ default: m.QuranPage }))
);
const QuranReaderPage = lazy(() =>
  import('@/pages/QuranReaderPage').then((m) => ({ default: m.QuranReaderPage }))
);
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const StatisticsPage = lazy(() =>
  import('@/pages/StatisticsPage').then((m) => ({ default: m.StatisticsPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('@/pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const TermsOfUsePage = lazy(() =>
  import('@/pages/TermsOfUsePage').then((m) => ({ default: m.TermsOfUsePage }))
);

type SubView =
  | { type: 'tabs' }
  | { type: 'statistics' }
  | { type: 'privacy' }
  | { type: 'terms' }
  | { type: 'quran-reader'; surahNumber?: number; pageNumber?: number; ayahNumber?: number };

const VALID_TABS = new Set<TabRoute>([
  'tasbih',
  'adhan',
  'qibla',
  'quran',
  'adhkar',
  'settings',
]);

function parseHashRoute(hash: string): { tab?: TabRoute; subView: SubView } {
  const cleaned = (hash || '').replace(/^#\/?/, '').trim();
  if (!cleaned) return { tab: 'tasbih', subView: { type: 'tabs' } };

  const [pathPart, queryPart] = cleaned.split('?');
  const path = pathPart.toLowerCase();

  if (path === 'statistics') return { subView: { type: 'statistics' } };
  if (path === 'privacy') return { tab: 'settings', subView: { type: 'privacy' } };
  if (path === 'terms') return { tab: 'settings', subView: { type: 'terms' } };
  if (path === 'quran-reader') {
    const params = new URLSearchParams(queryPart || '');
    const surahParam = Number(params.get('surah'));
    const pageParam = Number(params.get('page'));
    const ayahParam = Number(params.get('ayah'));
    return {
      tab: 'quran',
      subView: {
        type: 'quran-reader',
        surahNumber: Number.isFinite(surahParam) && surahParam > 0 ? surahParam : undefined,
        pageNumber: Number.isFinite(pageParam) && pageParam > 0 ? pageParam : undefined,
        ayahNumber: Number.isFinite(ayahParam) && ayahParam > 0 ? ayahParam : undefined,
      },
    };
  }

  if (VALID_TABS.has(path as TabRoute)) {
    return { tab: path as TabRoute, subView: { type: 'tabs' } };
  }

  return { tab: 'tasbih', subView: { type: 'tabs' } };
}

function buildRouteHash(tab: TabRoute, subView: SubView): string {
  switch (subView.type) {
    case 'statistics':
      return '#/statistics';
    case 'privacy':
      return '#/privacy';
    case 'terms':
      return '#/terms';
    case 'quran-reader': {
      const params = new URLSearchParams();
      if (subView.surahNumber) params.set('surah', String(subView.surahNumber));
      if (subView.pageNumber) params.set('page', String(subView.pageNumber));
      if (subView.ayahNumber) params.set('ayah', String(subView.ayahNumber));
      const qs = params.toString();
      return qs ? `#/quran-reader?${qs}` : '#/quran-reader';
    }
    case 'tabs':
    default:
      return `#/${tab}`;
  }
}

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
  const initialRoute =
    typeof window !== 'undefined'
      ? parseHashRoute(window.location.hash)
      : { tab: 'tasbih' as TabRoute, subView: { type: 'tabs' } as SubView };

  const [activeTab, setActiveTab] = useState<TabRoute>(initialRoute.tab ?? 'tasbih');
  const [subView, setSubView] = useState<SubView>(initialRoute.subView);
  const { settings, stats, getTodayStats } = useTasbihStore();
  useFirestoreDailyStats({ localStats: stats, autoSync: true });
  const { t, currentLanguage } = useLanguageStore();
  const { showToast } = useDialog();
  const { currentSurah } = useQuranAudio();
  const { isAdhanPlaying, isAdhanPaused, isAdhanLoading, playingMuezzinId } = useAdhanStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';

  const syncHash = useCallback((nextTab: TabRoute, nextSubView: SubView) => {
    if (typeof window === 'undefined') return;
    const targetHash = buildRouteHash(nextTab, nextSubView);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, []);

  const navigateTo = useCallback(
    (nextTab: TabRoute, nextSubView: SubView = { type: 'tabs' }) => {
      setActiveTab(nextTab);
      setSubView(nextSubView);
      syncHash(nextTab, nextSubView);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [syncHash]
  );

  // Sync browser Back/Forward buttons & manual hash edits
  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseHashRoute(window.location.hash);
      if (parsed.tab) {
        setActiveTab(parsed.tab);
      }
      setSubView(parsed.subView);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Sync dynamic document title with active view and language
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const brand = isArabic ? 'سبّح' : 'Sabbah';
    let sectionTitle = brand;
    if (subView.type === 'statistics') {
      sectionTitle = `${isArabic ? 'الإحصائيات' : 'Statistics'} · ${brand}`;
    } else if (subView.type === 'privacy') {
      sectionTitle = `${isArabic ? 'سياسة الخصوصية' : 'Privacy Policy'} · ${brand}`;
    } else if (subView.type === 'terms') {
      sectionTitle = `${isArabic ? 'شروط الاستخدام' : 'Terms of Use'} · ${brand}`;
    } else if (subView.type === 'quran-reader') {
      sectionTitle = `${isArabic ? 'المصحف الشريف' : 'Noble Quran'} · ${brand}`;
    } else {
      const tabTitles: Record<TabRoute, string> = {
        tasbih: isArabic ? 'التسبيح | سبّح' : 'Tasbih | Sabbah',
        adhan: isArabic ? 'الأذان ومواقيت الصلاة · سبّح' : 'Adhan & Prayer Times · Sabbah',
        qibla: isArabic ? 'اتجاه القبلة · سبّح' : 'Qibla Direction · Sabbah',
        quran: isArabic ? 'القرآن الكريم · سبّح' : 'Noble Quran · Sabbah',
        adhkar: isArabic ? 'حصن المسلم والأذكار · سبّح' : 'Adhkar · Sabbah',
        settings: isArabic ? 'الإعدادات · سبّح' : 'Settings · Sabbah',
      };
      sectionTitle = tabTitles[activeTab] || brand;
    }
    document.title = sectionTitle;
  }, [activeTab, subView, isArabic]);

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
    const dailyTasbihOn = settings.dailyTasbihReminderEnabled ?? true;
    if (!settings.notifications && !dailyTasbihOn) return;

    const tasbihTime = settings.dailyTasbihReminderTime || '21:00';
    const todayStats = getTodayStats();
    const dailyGoal = settings.dailyGoal || 100;
    const remaining = Math.max(0, dailyGoal - todayStats.count);
    const dailyTasbihBody = isArabic
      ? remaining > 0
        ? `حان وقت وردك اليومي من التسبيح · متبقي ${remaining} تسبيحة لإكمال هدفك`
        : 'حان وقت التذكير اليومي بالتسبيح والذكر — تقبّل الله طاعتكم'
      : remaining > 0
        ? `Daily Tasbih Reminder · ${remaining} remaining toward your daily goal`
        : 'Daily Tasbih Reminder — take a peaceful moment for dhikr';

    const runCheck = () => {
      checkAndTriggerScheduledReminders({
        notificationsEnabled: settings.notifications,
        morningTime: settings.morningReminderTime || '06:00',
        eveningTime: settings.eveningReminderTime || '18:00',
        dailyTasbihEnabled: dailyTasbihOn,
        dailyTasbihTime: tasbihTime,
        dailyTasbihBody,
        title: t('appName') || 'سبّح',
        morningBody: t('morningReminderBody') || 'حان وقت أذكار الصباح والتسبيح',
        eveningBody: t('eveningReminderBody') || 'حان وقت أذكار المساء والاستغفار',
        onInAppReminder: (message) => {
          showToast(message, 'info');
        },
      });
    };

    runCheck();
    const intervalId = window.setInterval(runCheck, 20_000);

    // Also arm an exact timer to the scheduled minute so the local notification fires promptly
    let exactTimeoutId: number | null = null;
    if (dailyTasbihOn) {
      const ms = getMsUntilNextLocalTime(tasbihTime);
      if (ms !== null && ms <= 24 * 60 * 60 * 1000) {
        exactTimeoutId = window.setTimeout(runCheck, ms);
      }
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        runCheck();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      if (exactTimeoutId !== null) {
        window.clearTimeout(exactTimeoutId);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [
    settings.notifications,
    settings.morningReminderTime,
    settings.eveningReminderTime,
    settings.dailyTasbihReminderEnabled,
    settings.dailyTasbihReminderTime,
    settings.dailyGoal,
    getTodayStats,
    isArabic,
    showToast,
    t,
  ]);

  const openReader = (params: {
    surahNumber?: number;
    pageNumber?: number;
    ayahNumber?: number;
  }) => {
    navigateTo(activeTab, {
      type: 'quran-reader',
      surahNumber: params.surahNumber,
      pageNumber: params.pageNumber,
      ayahNumber: params.ayahNumber,
    });
  };

  const hasFloatingAdhanBar = Boolean(
    activeTab !== 'adhan' &&
      playingMuezzinId &&
      (isAdhanPlaying || isAdhanPaused || isAdhanLoading)
  );
  const hasFloatingQuranBar = Boolean(currentSurah);
  const extraBottomClearanceClass =
    hasFloatingAdhanBar && hasFloatingQuranBar
      ? 'pb-36'
      : hasFloatingAdhanBar || hasFloatingQuranBar
        ? 'pb-20'
        : '';

  if (subView.type === 'quran-reader') {
    return (
      <ErrorBoundary onResetRoute={() => navigateTo('quran', { type: 'tabs' })}>
        <Suspense fallback={<PageLoadingFallback />}>
          <QuranReaderPage
            initialSurahNumber={subView.surahNumber}
            initialPageNumber={subView.pageNumber}
            initialAyahNumber={subView.ayahNumber}
            onBack={() => navigateTo(activeTab, { type: 'tabs' })}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <ThemedBackground>
      <ErrorBoundary onResetRoute={() => navigateTo('tasbih', { type: 'tabs' })}>
        <Suspense fallback={<PageLoadingFallback />}>
          {subView.type === 'statistics' && (
            <StatisticsPage onBack={() => navigateTo(activeTab, { type: 'tabs' })} />
          )}
          {subView.type === 'privacy' && (
            <PrivacyPolicyPage onBack={() => navigateTo('settings', { type: 'tabs' })} />
          )}
          {subView.type === 'terms' && (
            <TermsOfUsePage onBack={() => navigateTo('settings', { type: 'tabs' })} />
          )}

          {subView.type === 'tabs' && (
            <>
              <div className={`flex-1 flex flex-col ${extraBottomClearanceClass}`}>
                {activeTab === 'tasbih' && (
                  <TasbihPage
                    onOpenStatistics={() => navigateTo(activeTab, { type: 'statistics' })}
                  />
                )}
                {activeTab === 'adhan' && <AdhanPage />}
                {activeTab === 'qibla' && <QiblaPage />}
                {activeTab === 'quran' && <QuranPage onOpenReader={openReader} />}
                {activeTab === 'adhkar' && <AdhkarPage />}
                {activeTab === 'settings' && (
                  <SettingsPage
                    onOpenStatistics={() => navigateTo('settings', { type: 'statistics' })}
                    onOpenPrivacy={() => navigateTo('settings', { type: 'privacy' })}
                    onOpenTerms={() => navigateTo('settings', { type: 'terms' })}
                  />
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
              />
            </>
          )}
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
