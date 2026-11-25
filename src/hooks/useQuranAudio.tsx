import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getQuranRecitationUrl, type ReciterId } from '@/utils/ttsService';
import { audioCoordinator } from '@/utils/audioCoordinator';

export type RepeatMode = 'none' | 'surah';

export interface QuranAudioState {
  currentSurah: number | null;
  isPlaying: boolean;
  isLoading: boolean;
  position: number;
  duration: number;
  repeatMode: RepeatMode;
  audioError: string | null;
}

interface QuranAudioContextValue extends QuranAudioState {
  playSurah: (surahNumber: number, reciter: ReciterId) => void;
  pause: () => void;
  resume: () => void;
  togglePlayPause: () => void;
  stop: () => void;
  seekTo: (seconds: number) => void;
  toggleRepeatMode: () => void;
  clearError: () => void;
}

const LOADING_TIMEOUT_MS = 18_000;

const QuranAudioContext = createContext<QuranAudioContextValue | null>(null);

export function QuranAudioProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const repeatModeRef = useRef<RepeatMode>('none');

  const [state, setState] = useState<QuranAudioState>({
    currentSurah: null,
    isPlaying: false,
    isLoading: false,
    position: 0,
    duration: 0,
    repeatMode: 'none',
    audioError: null,
  });

  useEffect(() => {
    repeatModeRef.current = state.repeatMode;
  }, [state.repeatMode]);

  const clearLoadTimeout = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const destroyAudio = useCallback(() => {
    clearLoadTimeout();
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.src = '';
      } catch {
        // Ignore cleanup errors
      }
      audioRef.current = null;
    }
  }, [clearLoadTimeout]);

  useEffect(() => {
    const unsub = audioCoordinator.register('quran', () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    });
    return () => {
      unsub();
      destroyAudio();
    };
  }, [destroyAudio]);

  const playSurah = useCallback(
    (surahNumber: number, reciter: ReciterId) => {
      const url = getQuranRecitationUrl(surahNumber, reciter);
      if (!url) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          isPlaying: false,
          audioError: 'audioNetworkError',
        }));
        return;
      }

      audioCoordinator.claimFocus('quran');
      destroyAudio();

      setState((prev) => ({
        ...prev,
        currentSurah: surahNumber,
        isLoading: true,
        isPlaying: false,
        position: 0,
        duration: 0,
        audioError: null,
      }));

      const audio = new Audio(url);
      audio.preload = 'metadata';
      audioRef.current = audio;

      timeoutRef.current = window.setTimeout(() => {
        if (audioRef.current === audio && audio.readyState < 2) {
          setState((prev) => ({
            ...prev,
            isLoading: false,
            isPlaying: false,
            audioError: 'audioNetworkError',
          }));
        }
      }, LOADING_TIMEOUT_MS);

      audio.addEventListener('loadedmetadata', () => {
        clearLoadTimeout();
        if (audioRef.current !== audio) return;
        setState((prev) => ({
          ...prev,
          duration: Number.isFinite(audio.duration) ? audio.duration : 0,
        }));
      });

      audio.addEventListener('canplay', () => {
        clearLoadTimeout();
        if (audioRef.current !== audio) return;
        setState((prev) => ({ ...prev, isLoading: false }));
      });

      audio.addEventListener('playing', () => {
        clearLoadTimeout();
        if (audioRef.current !== audio) return;
        setState((prev) => ({
          ...prev,
          isLoading: false,
          isPlaying: true,
          audioError: null,
        }));
      });

      audio.addEventListener('pause', () => {
        if (audioRef.current !== audio) return;
        setState((prev) => ({ ...prev, isPlaying: false }));
      });

      audio.addEventListener('timeupdate', () => {
        if (audioRef.current !== audio) return;
        setState((prev) => ({
          ...prev,
          position: audio.currentTime || 0,
          duration: Number.isFinite(audio.duration) ? audio.duration : prev.duration,
        }));
      });

      audio.addEventListener('ended', () => {
        if (audioRef.current !== audio) return;
        if (repeatModeRef.current === 'surah') {
          audio.currentTime = 0;
          void audio.play().catch(() => {});
        } else {
          setState((prev) => ({
            ...prev,
            isPlaying: false,
            position: 0,
          }));
        }
      });

      audio.addEventListener('error', () => {
        clearLoadTimeout();
        if (audioRef.current !== audio) return;
        setState((prev) => ({
          ...prev,
          isLoading: false,
          isPlaying: false,
          audioError: 'audioNetworkError',
        }));
      });

      void audio.play().catch(() => {
        clearLoadTimeout();
        if (audioRef.current === audio) {
          setState((prev) => ({
            ...prev,
            isLoading: false,
            isPlaying: false,
          }));
        }
      });
    },
    [clearLoadTimeout, destroyAudio]
  );

  const pause = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
  }, []);

  const resume = useCallback(() => {
    if (audioRef.current) {
      audioCoordinator.claimFocus('quran');
      void audioRef.current.play().catch(() => {
        setState((prev) => ({ ...prev, audioError: 'audioNetworkError' }));
      });
    }
  }, []);

  const togglePlayPause = useCallback(() => {
    if (!audioRef.current) return;
    if (audioRef.current.paused) {
      audioCoordinator.claimFocus('quran');
      void audioRef.current.play().catch(() => {});
    } else {
      audioRef.current.pause();
    }
  }, []);

  const stop = useCallback(() => {
    destroyAudio();
    setState((prev) => ({
      ...prev,
      currentSurah: null,
      isPlaying: false,
      isLoading: false,
      position: 0,
      duration: 0,
      audioError: null,
    }));
  }, [destroyAudio]);

  const seekTo = useCallback((seconds: number) => {
    if (!audioRef.current) return;
    const clamped = Math.max(0, seconds);
    audioRef.current.currentTime = clamped;
    setState((prev) => ({ ...prev, position: clamped }));
  }, []);

  const toggleRepeatMode = useCallback(() => {
    setState((prev) => ({
      ...prev,
      repeatMode: prev.repeatMode === 'none' ? 'surah' : 'none',
    }));
  }, []);

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, audioError: null }));
  }, []);

  return (
    <QuranAudioContext.Provider
      value={{
        ...state,
        playSurah,
        pause,
        resume,
        togglePlayPause,
        stop,
        seekTo,
        toggleRepeatMode,
        clearError,
      }}
    >
      {children}
    </QuranAudioContext.Provider>
  );
}

export function useQuranAudio(): QuranAudioContextValue {
  const ctx = useContext(QuranAudioContext);
  if (!ctx) {
    throw new Error('useQuranAudio must be used inside QuranAudioProvider');
  }
  return ctx;
}
