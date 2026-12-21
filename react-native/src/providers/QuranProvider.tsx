import React, { createContext, useCallback, useContext, useState } from 'react';
import { storage } from '@/utils/storage';

export interface QuranBookmark {
  id: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
}

interface QuranContextValue {
  lastRead: { surahNumber: number; surahName: string; ayahNumber: number } | null;
  fontSize: number;
  favoriteSurahs: number[];
  bookmarks: QuranBookmark[];
  setLastRead: (info: { surahNumber: number; surahName: string; ayahNumber: number }) => void;
  setFontSize: (size: number) => void;
  isFavoriteSurah: (surahNumber: number) => boolean;
  toggleFavoriteSurah: (surahNumber: number) => void;
  toggleBookmark: (info: Omit<QuranBookmark, 'id'>) => void;
  removeBookmark: (id: string) => void;
}

const QuranContext = createContext<QuranContextValue | null>(null);

export function QuranProvider({ children }: { children: React.ReactNode }) {
  const [lastRead, setLastReadState] = useState<{
    surahNumber: number;
    surahName: string;
    ayahNumber: number;
  } | null>(() => {
    try {
      const raw = storage.getItem('quran_last_read');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [fontSize, setFontSizeState] = useState<number>(() => {
    const raw = Number(storage.getItem('quran_font_size'));
    return Number.isFinite(raw) && raw >= 16 ? raw : 24;
  });
  const [favoriteSurahs, setFavoriteSurahs] = useState<number[]>(() => {
    try {
      const raw = storage.getItem('quran_fav_surahs');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>(() => {
    try {
      const raw = storage.getItem('quran_bookmarks');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const setLastRead = useCallback(
    (info: { surahNumber: number; surahName: string; ayahNumber: number }) => {
      setLastReadState(info);
      storage.setItem('quran_last_read', JSON.stringify(info));
    },
    []
  );

  const setFontSize = useCallback((size: number) => {
    const clamped = Math.max(18, Math.min(38, size));
    setFontSizeState(clamped);
    storage.setItem('quran_font_size', String(clamped));
  }, []);

  const isFavoriteSurah = useCallback(
    (surahNumber: number) => favoriteSurahs.includes(surahNumber),
    [favoriteSurahs]
  );

  const toggleFavoriteSurah = useCallback((surahNumber: number) => {
    setFavoriteSurahs((prev) => {
      const next = prev.includes(surahNumber)
        ? prev.filter((n) => n !== surahNumber)
        : [...prev, surahNumber];
      storage.setItem('quran_fav_surahs', JSON.stringify(next));
      return next;
    });
  }, []);

  const toggleBookmark = useCallback((info: Omit<QuranBookmark, 'id'>) => {
    setBookmarks((prev) => {
      const exists = prev.some(
        (b) => b.surahNumber === info.surahNumber && b.ayahNumber === info.ayahNumber
      );
      const next = exists
        ? prev.filter(
            (b) => !(b.surahNumber === info.surahNumber && b.ayahNumber === info.ayahNumber)
          )
        : [...prev, { ...info, id: `${info.surahNumber}:${info.ayahNumber}` }];
      storage.setItem('quran_bookmarks', JSON.stringify(next));
      return next;
    });
  }, []);

  const removeBookmark = useCallback((id: string) => {
    setBookmarks((prev) => {
      const next = prev.filter((b) => b.id !== id);
      storage.setItem('quran_bookmarks', JSON.stringify(next));
      return next;
    });
  }, []);

  return (
    <QuranContext.Provider
      value={{
        lastRead,
        fontSize,
        favoriteSurahs,
        bookmarks,
        setLastRead,
        setFontSize,
        isFavoriteSurah,
        toggleFavoriteSurah,
        toggleBookmark,
        removeBookmark,
      }}
    >
      {children}
    </QuranContext.Provider>
  );
}

export function useQuranStore() {
  const ctx = useContext(QuranContext);
  if (!ctx) throw new Error('useQuranStore must be used inside QuranProvider');
  return ctx;
}
