import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ARROW_COLORS,
  DIAL_STYLES,
  type ArrowColorId,
  type DialStyleId,
} from '@/constants/compassThemes';
import { storage } from '@/utils/storage';

const STORAGE_KEY = 'compass_style_prefs';

interface CompassStylePrefs {
  dialStyle: DialStyleId;
  arrowColor: ArrowColorId;
}

const DEFAULT_PREFS: CompassStylePrefs = {
  dialStyle: 'classic',
  arrowColor: 'gold',
};

interface CompassStyleContextValue {
  dialStyle: DialStyleId;
  arrowColor: ArrowColorId;
  setDialStyle: (style: DialStyleId) => void;
  setArrowColor: (color: ArrowColorId) => void;
}

const CompassStyleContext = createContext<CompassStyleContextValue | null>(null);

export function CompassStyleProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<CompassStylePrefs>(() => {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    try {
      const parsed = JSON.parse(raw) as Partial<CompassStylePrefs>;
      return {
        dialStyle:
          parsed.dialStyle && parsed.dialStyle in DIAL_STYLES
            ? parsed.dialStyle
            : DEFAULT_PREFS.dialStyle,
        arrowColor:
          parsed.arrowColor && parsed.arrowColor in ARROW_COLORS
            ? parsed.arrowColor
            : DEFAULT_PREFS.arrowColor,
      };
    } catch {
      return DEFAULT_PREFS;
    }
  });

  useEffect(() => {
    storage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }, [prefs]);

  const setDialStyle = useCallback((dialStyle: DialStyleId) => {
    setPrefs((prev) => ({ ...prev, dialStyle }));
  }, []);

  const setArrowColor = useCallback((arrowColor: ArrowColorId) => {
    setPrefs((prev) => ({ ...prev, arrowColor }));
  }, []);

  return (
    <CompassStyleContext.Provider
      value={{
        dialStyle: prefs.dialStyle,
        arrowColor: prefs.arrowColor,
        setDialStyle,
        setArrowColor,
      }}
    >
      {children}
    </CompassStyleContext.Provider>
  );
}

export function useCompassStyleStore(): CompassStyleContextValue {
  const ctx = useContext(CompassStyleContext);
  if (!ctx) {
    throw new Error('useCompassStyleStore must be used inside CompassStyleProvider');
  }
  return ctx;
}
