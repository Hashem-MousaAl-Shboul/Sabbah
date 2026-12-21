import React, { createContext, useCallback, useContext, useState } from 'react';
import { storage } from '@/utils/storage';
import type { ArrowColorId, DialStyleId } from '@/constants/compassThemes';

interface CompassStyleContextValue {
  dialStyle: DialStyleId;
  arrowColor: ArrowColorId;
  setDialStyle: (id: DialStyleId) => void;
  setArrowColor: (id: ArrowColorId) => void;
}

const CompassStyleContext = createContext<CompassStyleContextValue | null>(null);

export function CompassStyleProvider({ children }: { children: React.ReactNode }) {
  const [dialStyle, setDialStyleState] = useState<DialStyleId>(
    () => (storage.getItem('qibla_dial_style') as DialStyleId) || 'classic'
  );
  const [arrowColor, setArrowColorState] = useState<ArrowColorId>(
    () => (storage.getItem('qibla_arrow_color') as ArrowColorId) || 'gold'
  );

  const setDialStyle = useCallback((id: DialStyleId) => {
    setDialStyleState(id);
    storage.setItem('qibla_dial_style', id);
  }, []);

  const setArrowColor = useCallback((id: ArrowColorId) => {
    setArrowColorState(id);
    storage.setItem('qibla_arrow_color', id);
  }, []);

  return (
    <CompassStyleContext.Provider
      value={{ dialStyle, arrowColor, setDialStyle, setArrowColor }}
    >
      {children}
    </CompassStyleContext.Provider>
  );
}

export function useCompassStyleStore() {
  const ctx = useContext(CompassStyleContext);
  if (!ctx) throw new Error('useCompassStyleStore must be used inside CompassStyleProvider');
  return ctx;
}
