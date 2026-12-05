import React, { useCallback, useEffect, useState } from 'react';
import {
  ARROW_COLORS,
  DIAL_STYLES,
  type ArrowColorId,
  type DialStyleId,
} from '@/constants/compassThemes';
import { CompassStyleContext } from '@/hooks/useCompassStyleStore';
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
