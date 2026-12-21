import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Audio, type AVPlaybackStatus } from 'expo-av';
import {
  QuranAudioContext,
  type QuranAudioState,
  type RepeatMode,
} from '@/hooks/useQuranAudio';
import { getAyahRecitationUrl, type ReciterId } from '@/utils/ttsService';
import { getSurahByNumber } from '@/utils/quranData';
import { audioCoordinator } from '@/utils/audioCoordinator';
import { recordListeningSeconds } from '@/utils/recitationStats';

const LOADING_TIMEOUT_MS = 18_000;

export function QuranAudioProvider({ children }: { children: React.ReactNode }) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const streamTokenRef = useRef(0);
  const repeatModeRef = useRef<RepeatMode>('none');
  const lastPlaybackSecRef = useRef<number | null>(null);
  const bufferedListeningSecRef = useRef<number>(0);
  const sessionRef = useRef<{
    surahNumber: number | null;
    ayahNumber: number | null;
    totalAyahs: number;
    reciter: ReciterId;
  }>({
    surahNumber: null,
    ayahNumber: null,
    totalAyahs: 0,
    reciter: 'alafasy',
  });

  const [state, setState] = useState<QuranAudioState>({
    currentSurah: null,
    currentAyah: null,
    totalAyahs: 0,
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
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const flushListeningBuffer = useCallback(() => {
    const buffered = bufferedListeningSecRef.current;
    if (buffered >= 0.5) {
      bufferedListeningSecRef.current = 0;
      recordListeningSeconds(buffered);
    }
    lastPlaybackSecRef.current = null;
  }, []);

  const destroyAudio = useCallback(async () => {
    flushListeningBuffer();
    clearLoadTimeout();
    const s = soundRef.current;
    soundRef.current = null;
    if (s) {
      try {
        await s.stopAsync().catch(() => {});
        await s.unloadAsync().catch(() => {});
      } catch {
        // Ignore cleanup errors
      }
    }
  }, [clearLoadTimeout, flushListeningBuffer]);

  useEffect(() => {
    const unsub = audioCoordinator.register('quran', () => {
      if (soundRef.current) {
        void soundRef.current.pauseAsync().catch(() => {});
      }
    });
    return () => {
      unsub();
      void destroyAudio();
    };
  }, [destroyAudio]);

  const startAyahStream = useCallback(
    async (surahNumber: number, ayahNumber: number, reciter: ReciterId) => {
      const meta = getSurahByNumber(surahNumber);
      const totalAyahs = meta?.numberOfAyahs ?? 1;
      const clampedAyah = Math.max(1, Math.min(totalAyahs, Math.floor(ayahNumber)));
      const url = getAyahRecitationUrl(surahNumber, clampedAyah, reciter);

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
      const token = ++streamTokenRef.current;
      await destroyAudio();
      if (streamTokenRef.current !== token) return;

      sessionRef.current = {
        surahNumber,
        ayahNumber: clampedAyah,
        totalAyahs,
        reciter,
      };

      setState((prev) => ({
        ...prev,
        currentSurah: surahNumber,
        currentAyah: clampedAyah,
        totalAyahs,
        isLoading: true,
        isPlaying: false,
        position: 0,
        duration: 0,
        audioError: null,
      }));

      timeoutRef.current = setTimeout(() => {
        if (streamTokenRef.current === token && !soundRef.current) {
          setState((prev) => ({
            ...prev,
            isLoading: false,
            isPlaying: false,
            audioError: 'audioNetworkError',
          }));
        }
      }, LOADING_TIMEOUT_MS);

      try {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
          shouldDuckAndroid: true,
        }).catch(() => {});

        const { sound } = await Audio.Sound.createAsync(
          { uri: url },
          { shouldPlay: true, progressUpdateIntervalMillis: 350 }
        );

        if (streamTokenRef.current !== token) {
          void sound.unloadAsync().catch(() => {});
          return;
        }

        clearLoadTimeout();
        soundRef.current = sound;

        sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
          if (streamTokenRef.current !== token || soundRef.current !== sound) return;
          if (!status.isLoaded) {
            if (status.error) {
              setState((prev) => ({
                ...prev,
                isLoading: false,
                isPlaying: false,
                audioError: 'audioNetworkError',
              }));
            }
            return;
          }

          const currentSec = (status.positionMillis ?? 0) / 1000;
          if (status.isPlaying) {
            if (lastPlaybackSecRef.current !== null) {
              const delta = currentSec - lastPlaybackSecRef.current;
              if (delta > 0 && delta < 5) {
                bufferedListeningSecRef.current += delta;
                if (bufferedListeningSecRef.current >= 5) {
                  const toFlush = bufferedListeningSecRef.current;
                  bufferedListeningSecRef.current = 0;
                  recordListeningSeconds(toFlush);
                }
              }
            }
            lastPlaybackSecRef.current = currentSec;
          } else {
            flushListeningBuffer();
          }

          setState((prev) => ({
            ...prev,
            isLoading: status.isBuffering && !status.isPlaying,
            isPlaying: status.isPlaying,
            position: currentSec,
            duration: status.durationMillis ? status.durationMillis / 1000 : prev.duration,
            audioError: null,
          }));

          if (status.didJustFinish) {
            flushListeningBuffer();
            if (repeatModeRef.current === 'ayah') {
              void sound.replayAsync().catch(() => {});
              return;
            }
            if (clampedAyah < totalAyahs) {
              void startAyahStream(surahNumber, clampedAyah + 1, reciter);
              return;
            }
            if (repeatModeRef.current === 'surah') {
              void startAyahStream(surahNumber, 1, reciter);
              return;
            }
            setState((prev) => ({ ...prev, isPlaying: false, position: 0 }));
          }
        });
      } catch {
        clearLoadTimeout();
        if (streamTokenRef.current === token) {
          setState((prev) => ({
            ...prev,
            isLoading: false,
            isPlaying: false,
            audioError: 'audioNetworkError',
          }));
        }
      }
    },
    [clearLoadTimeout, destroyAudio, flushListeningBuffer]
  );

  const playSurah = useCallback(
    (surahNumber: number, reciter: ReciterId, startAyah = 1) => {
      void startAyahStream(surahNumber, startAyah, reciter);
    },
    [startAyahStream]
  );

  const playAyah = useCallback(
    (surahNumber: number, ayahNumber: number, reciter: ReciterId) => {
      void startAyahStream(surahNumber, ayahNumber, reciter);
    },
    [startAyahStream]
  );

  const nextAyah = useCallback(() => {
    const { surahNumber, ayahNumber, totalAyahs, reciter } = sessionRef.current;
    if (!surahNumber || !ayahNumber) return;
    if (ayahNumber < totalAyahs) {
      void startAyahStream(surahNumber, ayahNumber + 1, reciter);
    }
  }, [startAyahStream]);

  const prevAyah = useCallback(() => {
    const { surahNumber, ayahNumber, reciter } = sessionRef.current;
    if (!surahNumber || !ayahNumber) return;
    if (ayahNumber > 1) {
      void startAyahStream(surahNumber, ayahNumber - 1, reciter);
    } else if (soundRef.current) {
      void soundRef.current.setPositionAsync(0).catch(() => {});
    }
  }, [startAyahStream]);

  const pause = useCallback(() => {
    if (soundRef.current) {
      void soundRef.current.pauseAsync().catch(() => {});
    }
  }, []);

  const resume = useCallback(() => {
    if (soundRef.current) {
      audioCoordinator.claimFocus('quran');
      void soundRef.current.playAsync().catch(() => {
        setState((prev) => ({ ...prev, audioError: 'audioNetworkError' }));
      });
    }
  }, []);

  const togglePlayPause = useCallback(() => {
    if (!soundRef.current) return;
    if (state.isPlaying) {
      void soundRef.current.pauseAsync().catch(() => {});
    } else {
      audioCoordinator.claimFocus('quran');
      void soundRef.current.playAsync().catch(() => {});
    }
  }, [state.isPlaying]);

  const stop = useCallback(() => {
    streamTokenRef.current += 1;
    void destroyAudio();
    sessionRef.current = {
      surahNumber: null,
      ayahNumber: null,
      totalAyahs: 0,
      reciter: sessionRef.current.reciter,
    };
    setState((prev) => ({
      ...prev,
      currentSurah: null,
      currentAyah: null,
      totalAyahs: 0,
      isPlaying: false,
      isLoading: false,
      position: 0,
      duration: 0,
      audioError: null,
    }));
  }, [destroyAudio]);

  const seekTo = useCallback((seconds: number) => {
    if (!soundRef.current) return;
    const clamped = Math.max(0, seconds);
    flushListeningBuffer();
    lastPlaybackSecRef.current = clamped;
    void soundRef.current.setPositionAsync(Math.round(clamped * 1000)).catch(() => {});
    setState((prev) => ({ ...prev, position: clamped }));
  }, [flushListeningBuffer]);

  const toggleRepeatMode = useCallback(() => {
    setState((prev) => ({
      ...prev,
      repeatMode:
        prev.repeatMode === 'none'
          ? 'surah'
          : prev.repeatMode === 'surah'
            ? 'ayah'
            : 'none',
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
        playAyah,
        nextAyah,
        prevAyah,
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
