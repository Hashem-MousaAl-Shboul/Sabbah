import { createContext } from 'react';

export type TabRoute = 'tasbih' | 'adhan' | 'qibla' | 'quran' | 'adhkar' | 'settings';

export type SubViewState =
  | { type: 'tabs' }
  | { type: 'statistics' }
  | { type: 'privacy' }
  | { type: 'terms' }
  | {
      type: 'quran-reader';
      surahNumber?: number;
      pageNumber?: number;
      ayahNumber?: number;
    };

export interface RouteIntent {
  tab?: TabRoute;
  subView?: SubViewState;
  params?: Record<string, string>;
  scrollToTop?: boolean;
  replace?: boolean;
}

export interface ScreenRouteEntry {
  tab: TabRoute;
  subView: SubViewState;
  params?: Record<string, string>;
}

export interface ScreenRouterContextValue {
  activeTab: TabRoute;
  subView: SubViewState;
  routeParams: Record<string, string>;
  routeEpoch: number;
  visitedTabs: ReadonlySet<TabRoute>;
  canGoBack: boolean;
  navigateTo: (
    nextTab: TabRoute,
    nextSubView?: SubViewState,
    options?: {
      params?: Record<string, string>;
      scrollToTop?: boolean;
      replace?: boolean;
    }
  ) => void;
  openSubView: (
    subView: Exclude<SubViewState, { type: 'tabs' }>,
    options?: { sourceTab?: TabRoute }
  ) => void;
  openReader: (params: {
    surahNumber?: number;
    pageNumber?: number;
    ayahNumber?: number;
  }) => void;
  goBack: () => void;
  clearRouteParams: () => void;
  isScreenActive: (tab: TabRoute) => boolean;
}

export const ORDERED_TABS: readonly TabRoute[] = [
  'tasbih',
  'adhan',
  'qibla',
  'quran',
  'adhkar',
  'settings',
] as const;

export const ScreenRouterContext = createContext<ScreenRouterContextValue | null>(null);
