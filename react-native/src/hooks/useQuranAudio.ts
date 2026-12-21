import { createContext, useContext } from 'react';
import type { ReciterId } from '@/utils/ttsService';

export type RepeatMode = 'none' | 'surah' | 'ayah';

export interface QuranAudioState {
  currentSurah: number | null;
  currentAyah: number | null;
  totalAyahs: number;
  isPlaying: boolean;
  isLoading: boolean;
  position: number;
  duration: number;
  repeatMode: RepeatMode;
  audioError: string | null;
}

export interface QuranAudioContextValue extends QuranAudioState {
  playSurah: (surahNumber: number, reciter: ReciterId, startAyah?: number) => void;
  playAyah: (surahNumber: number, ayahNumber: number, reciter: ReciterId) => void;
  nextAyah: () => void;
  prevAyah: () => void;
  pause: () => void;
  resume: () => void;
  togglePlayPause: () => void;
  stop: () => void;
  seekTo: (seconds: number) => void;
  toggleRepeatMode: () => void;
  clearError: () => void;
}

export const QuranAudioContext = createContext<QuranAudioContextValue | null>(null);

export function useQuranAudio(): QuranAudioContextValue {
  const ctx = useContext(QuranAudioContext);
  if (!ctx) {
    throw new Error('useQuranAudio must be used inside QuranAudioProvider');
  }
  return ctx;
}
