import { useContext } from 'react';
import {
  ScreenRouterContext,
  type ScreenRouterContextValue,
} from '@/providers/screenRouterContext';

export type {
  RouteIntent,
  ScreenRouteEntry,
  ScreenRouterContextValue,
  SubViewState,
  TabRoute,
} from '@/providers/screenRouterContext';

export function useScreenRouter(): ScreenRouterContextValue {
  const ctx = useContext(ScreenRouterContext);
  if (!ctx) {
    throw new Error('useScreenRouter must be used inside ScreenRouterProvider');
  }
  return ctx;
}
