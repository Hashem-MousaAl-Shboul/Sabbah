import { createContext, useContext } from 'react';
import type { ArrowColorId, DialStyleId } from '@/constants/compassThemes';

export interface CompassStyleContextValue {
  dialStyle: DialStyleId;
  arrowColor: ArrowColorId;
  setDialStyle: (style: DialStyleId) => void;
  setArrowColor: (color: ArrowColorId) => void;
}

export const CompassStyleContext = createContext<CompassStyleContextValue | null>(null);

export function useCompassStyleStore(): CompassStyleContextValue {
  const ctx = useContext(CompassStyleContext);
  if (!ctx) {
    throw new Error('useCompassStyleStore must be used inside CompassStyleProvider');
  }
  return ctx;
}
