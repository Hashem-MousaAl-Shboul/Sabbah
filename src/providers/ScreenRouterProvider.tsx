import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import {
  ORDERED_TABS,
  ScreenRouterContext,
  type ScreenRouteEntry,
  type ScreenRouterContextValue,
  type SubViewState,
  type TabRoute,
} from '@/providers/screenRouterContext';

const VALID_TABS = new Set<TabRoute>(ORDERED_TABS);

function parseHashRoute(hash: string): {
  tab?: TabRoute;
  subView: SubViewState;
  params: Record<string, string>;
} {
  const cleaned = (hash || '').replace(/^#\/?/, '').trim();
  if (!cleaned) {
    return { tab: 'tasbih', subView: { type: 'tabs' }, params: {} };
  }

  const [pathPart, queryPart] = cleaned.split('?');
  const path = pathPart.toLowerCase();
  const searchParams = new URLSearchParams(queryPart || '');
  const params: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    params[key] = value;
  });

  if (path === 'statistics') {
    return { subView: { type: 'statistics' }, params };
  }
  if (path === 'privacy') {
    return { tab: 'settings', subView: { type: 'privacy' }, params };
  }
  if (path === 'terms') {
    return { tab: 'settings', subView: { type: 'terms' }, params };
  }
  if (path === 'quran-reader') {
    const surahParam = Number(searchParams.get('surah'));
    const pageParam = Number(searchParams.get('page'));
    const ayahParam = Number(searchParams.get('ayah'));
    return {
      tab: 'quran',
      subView: {
        type: 'quran-reader',
        surahNumber: Number.isFinite(surahParam) && surahParam > 0 ? surahParam : undefined,
        pageNumber: Number.isFinite(pageParam) && pageParam > 0 ? pageParam : undefined,
        ayahNumber: Number.isFinite(ayahParam) && ayahParam > 0 ? ayahParam : undefined,
      },
      params,
    };
  }

  if (VALID_TABS.has(path as TabRoute)) {
    return { tab: path as TabRoute, subView: { type: 'tabs' }, params };
  }

  return { tab: 'tasbih', subView: { type: 'tabs' }, params: {} };
}

function buildRouteHash(
  tab: TabRoute,
  subView: SubViewState,
  params?: Record<string, string>
): string {
  switch (subView.type) {
    case 'statistics':
      return '#/statistics';
    case 'privacy':
      return '#/privacy';
    case 'terms':
      return '#/terms';
    case 'quran-reader': {
      const qs = new URLSearchParams();
      if (subView.surahNumber) qs.set('surah', String(subView.surahNumber));
      if (subView.pageNumber) qs.set('page', String(subView.pageNumber));
      if (subView.ayahNumber) qs.set('ayah', String(subView.ayahNumber));
      const str = qs.toString();
      return str ? `#/quran-reader?${str}` : '#/quran-reader';
    }
    case 'tabs':
    default: {
      if (params && Object.keys(params).length > 0) {
        const qs = new URLSearchParams();
        for (const [k, v] of Object.entries(params)) {
          if (v) qs.set(k, v);
        }
        const str = qs.toString();
        return str ? `#/${tab}?${str}` : `#/${tab}`;
      }
      return `#/${tab}`;
    }
  }
}

function getRouteScrollKey(tab: TabRoute, subView: SubViewState): string {
  if (subView.type === 'tabs') return `tab:${tab}`;
  return `sub:${subView.type}`;
}

export function ScreenRouterProvider({ children }: { children: React.ReactNode }) {
  const { currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';

  const initialParsed = useMemo(
    () =>
      typeof window !== 'undefined'
        ? parseHashRoute(window.location.hash)
        : { tab: 'tasbih' as TabRoute, subView: { type: 'tabs' } as SubViewState, params: {} },
    []
  );

  const initialTab: TabRoute = initialParsed.tab ?? 'tasbih';

  const [activeTab, setActiveTab] = useState<TabRoute>(initialTab);
  const [subView, setSubView] = useState<SubViewState>(initialParsed.subView);
  const [routeParams, setRouteParams] = useState<Record<string, string>>(initialParsed.params);
  const [routeEpoch, setRouteEpoch] = useState(0);
  const [visitedTabs, setVisitedTabs] = useState<Set<TabRoute>>(
    () => new Set<TabRoute>([initialTab])
  );
  const [historyStack, setHistoryStack] = useState<ScreenRouteEntry[]>([
    {
      tab: initialTab,
      subView: initialParsed.subView,
      params: initialParsed.params,
    },
  ]);

  const activeTabRef = useRef<TabRoute>(activeTab);
  activeTabRef.current = activeTab;
  const subViewRef = useRef<SubViewState>(subView);
  subViewRef.current = subView;

  const scrollPositionsRef = useRef<Record<string, number>>({});
  const isApplyingHashRef = useRef(false);

  const saveCurrentScroll = useCallback((tab: TabRoute, view: SubViewState) => {
    if (typeof window === 'undefined') return;
    scrollPositionsRef.current[getRouteScrollKey(tab, view)] = window.scrollY;
  }, []);

  const restoreScrollForRoute = useCallback(
    (tab: TabRoute, view: SubViewState, forceTop = false) => {
      if (typeof window === 'undefined') return;
      const targetY = forceTop
        ? 0
        : scrollPositionsRef.current[getRouteScrollKey(tab, view)] ?? 0;
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: targetY, behavior: 'auto' });
      });
    },
    []
  );

  const syncHash = useCallback(
    (
      nextTab: TabRoute,
      nextSubView: SubViewState,
      params?: Record<string, string>,
      replace = false
    ) => {
      if (typeof window === 'undefined') return;
      const targetHash = buildRouteHash(nextTab, nextSubView, params);
      if (window.location.hash !== targetHash) {
        isApplyingHashRef.current = true;
        if (replace && window.history?.replaceState) {
          window.history.replaceState(null, '', targetHash);
        } else {
          window.location.hash = targetHash;
        }
        window.setTimeout(() => {
          isApplyingHashRef.current = false;
        }, 0);
      }
    },
    []
  );

  const navigateTo = useCallback(
    (
      nextTab: TabRoute,
      nextSubView: SubViewState = { type: 'tabs' },
      options?: {
        params?: Record<string, string>;
        scrollToTop?: boolean;
        replace?: boolean;
      }
    ) => {
      const currentTab = activeTabRef.current;
      const currentSubView = subViewRef.current;
      const params = options?.params ?? {};

      // Reselecting the active tab cleanly scrolls to top instead of being a no-op
      const isSameTabReselect =
        currentSubView.type === 'tabs' &&
        nextSubView.type === 'tabs' &&
        currentTab === nextTab &&
        Object.keys(params).length === 0;

      if (isSameTabReselect) {
        if (typeof window !== 'undefined') {
          scrollPositionsRef.current[getRouteScrollKey(nextTab, nextSubView)] = 0;
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      saveCurrentScroll(currentTab, currentSubView);

      setVisitedTabs((prev) => {
        if (prev.has(nextTab)) return prev;
        const next = new Set(prev);
        next.add(nextTab);
        return next;
      });

      setActiveTab(nextTab);
      setSubView(nextSubView);
      setRouteParams(params);
      setRouteEpoch((e) => e + 1);

      const entry: ScreenRouteEntry = {
        tab: nextTab,
        subView: nextSubView,
        params,
      };
      setHistoryStack((prev) => {
        if (options?.replace && prev.length > 0) {
          return [...prev.slice(0, -1), entry];
        }
        const trimmed = prev.length >= 30 ? prev.slice(prev.length - 29) : prev;
        return [...trimmed, entry];
      });

      syncHash(nextTab, nextSubView, params, options?.replace);
      restoreScrollForRoute(
        nextTab,
        nextSubView,
        options?.scrollToTop ||
          nextSubView.type !== 'tabs' ||
          Object.keys(params).length > 0
      );
    },
    [restoreScrollForRoute, saveCurrentScroll, syncHash]
  );

  const openSubView = useCallback(
    (
      nextSubView: Exclude<SubViewState, { type: 'tabs' }>,
      options?: { sourceTab?: TabRoute }
    ) => {
      const targetTab =
        options?.sourceTab ??
        (nextSubView.type === 'privacy' || nextSubView.type === 'terms'
          ? 'settings'
          : activeTabRef.current);
      navigateTo(targetTab, nextSubView, { scrollToTop: true });
    },
    [navigateTo]
  );

  const openReader = useCallback(
    (params: { surahNumber?: number; pageNumber?: number; ayahNumber?: number }) => {
      navigateTo(
        activeTabRef.current,
        {
          type: 'quran-reader',
          surahNumber: params.surahNumber,
          pageNumber: params.pageNumber,
          ayahNumber: params.ayahNumber,
        },
        { scrollToTop: true }
      );
    },
    [navigateTo]
  );

  const goBack = useCallback(() => {
    saveCurrentScroll(activeTabRef.current, subViewRef.current);

    if (historyStack.length > 1) {
      const nextStack = historyStack.slice(0, -1);
      const target = nextStack[nextStack.length - 1];
      setHistoryStack(nextStack);
      setActiveTab(target.tab);
      setSubView(target.subView);
      setRouteParams(target.params ?? {});
      setRouteEpoch((e) => e + 1);
      syncHash(target.tab, target.subView, target.params, true);
      restoreScrollForRoute(target.tab, target.subView, false);
      return;
    }

    // Fallback when opened directly via deep-link URL
    const fallbackTab: TabRoute =
      subViewRef.current.type === 'privacy' || subViewRef.current.type === 'terms'
        ? 'settings'
        : subViewRef.current.type === 'quran-reader'
          ? 'quran'
          : activeTabRef.current;

    navigateTo(fallbackTab, { type: 'tabs' }, { replace: true });
  }, [historyStack, navigateTo, restoreScrollForRoute, saveCurrentScroll, syncHash]);

  const clearRouteParams = useCallback(() => {
    setRouteParams({});
  }, []);

  const isScreenActive = useCallback(
    (tab: TabRoute) => subView.type === 'tabs' && activeTab === tab,
    [activeTab, subView.type]
  );

  // Sync browser Back/Forward buttons & manual hash edits
  useEffect(() => {
    const handleHashChange = () => {
      if (isApplyingHashRef.current) return;
      saveCurrentScroll(activeTabRef.current, subViewRef.current);
      const parsed = parseHashRoute(window.location.hash);
      const nextTab = parsed.tab ?? activeTabRef.current;

      setVisitedTabs((prev) => {
        if (prev.has(nextTab)) return prev;
        const next = new Set(prev);
        next.add(nextTab);
        return next;
      });
      setActiveTab(nextTab);
      setSubView(parsed.subView);
      setRouteParams(parsed.params);
      setRouteEpoch((e) => e + 1);
      restoreScrollForRoute(nextTab, parsed.subView, false);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [restoreScrollForRoute, saveCurrentScroll]);

  // Keyboard shortcuts: Escape closes sub-screens, Alt+1..6 switches primary tabs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape' && subViewRef.current.type !== 'tabs') {
        e.preventDefault();
        goBack();
        return;
      }

      if (isEditable) return;

      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const digit = Number(e.key);
        if (digit >= 1 && digit <= ORDERED_TABS.length) {
          e.preventDefault();
          navigateTo(ORDERED_TABS[digit - 1], { type: 'tabs' });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goBack, navigateTo]);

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

  const value = useMemo<ScreenRouterContextValue>(
    () => ({
      activeTab,
      subView,
      routeParams,
      routeEpoch,
      visitedTabs,
      canGoBack: historyStack.length > 1 || subView.type !== 'tabs',
      navigateTo,
      openSubView,
      openReader,
      goBack,
      clearRouteParams,
      isScreenActive,
    }),
    [
      activeTab,
      clearRouteParams,
      goBack,
      historyStack.length,
      isScreenActive,
      navigateTo,
      openReader,
      openSubView,
      routeEpoch,
      routeParams,
      subView,
      visitedTabs,
    ]
  );

  return (
    <ScreenRouterContext.Provider value={value}>
      {children}
    </ScreenRouterContext.Provider>
  );
}
