import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { storage } from '@/utils/storage';

const LAST_READ_KEY = 'quran_last_read';
const FONT_SIZE_KEY = 'quran_font_size';
const BOOKMARKS_KEY = 'quran_bookmarks';
const FAVORITE_SURAHS_KEY = 'quran_favorite_surahs';
const READER_DISPLAY_MODE_KEY = 'quran_reader_display_mode';

export type ReaderDisplayMode = 'mushaf' | 'tafsir';

export interface LastReadInfo {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  timestamp: number;
}

export interface QuranBookmark {
  id: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  snippet: string;
  createdAt: number;
}

interface QuranContextValue {
  lastRead: LastReadInfo | null;
  fontSize: number;
  bookmarks: QuranBookmark[];
  favoriteSurahs: number[];
  readerDisplayMode: ReaderDisplayMode;
  setLastRead: (info: Omit<LastReadInfo, 'timestamp'>) => void;
  setFontSize: (size: number) => void;
  setReaderDisplayMode: (mode: ReaderDisplayMode) => void;
  toggleBookmark: (info: Omit<QuranBookmark, 'id' | 'createdAt'>) => boolean;
  isBookmarked: (surahNumber: number, ayahNumber: number) => boolean;
  removeBookmark: (id: string) => void;
  toggleFavoriteSurah: (surahNumber: number) => boolean;
  isFavoriteSurah: (surahNumber: number) => boolean;
}

const QuranContext = createContext<QuranContextValue | null>(null);

function loadStoredJson<T>(key: string, fallback: T): T {
  const raw = storage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function QuranProvider({ children }: { children: React.ReactNode }) {
  const [lastRead, setLastReadState] = useState<LastReadInfo | null>(() =>
    loadStoredJson<LastReadInfo | null>(LAST_READ_KEY, null)
  );

  const [fontSize, setFontSizeState] = useState<number>(() => {
    const raw = storage.getItem(FONT_SIZE_KEY);
    const parsed = raw ? Number(raw) : 24;
    return Number.isFinite(parsed) && parsed >= 16 && parsed <= 40 ? parsed : 24;
  });

  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>(() => {
    const parsed = loadStoredJson<QuranBookmark[]>(BOOKMARKS_KEY, []);
    return Array.isArray(parsed) ? parsed : [];
  });

  const [favoriteSurahs, setFavoriteSurahs] = useState<number[]>(() => {
    const parsed = loadStoredJson<number[]>(FAVORITE_SURAHS_KEY, []);
    return Array.isArray(parsed) ? parsed : [];
  });

  const [readerDisplayMode, setReaderDisplayModeState] = useState<ReaderDisplayMode>(() => {
    const raw = storage.getItem(READER_DISPLAY_MODE_KEY);
    return raw === 'tafsir' ? 'tafsir' : 'mushaf';
  });

  useEffect(() => {
    if (lastRead) {
      storage.setItem(LAST_READ_KEY, JSON.stringify(lastRead));
    }
  }, [lastRead]);

  useEffect(() => {
    storage.setItem(FONT_SIZE_KEY, String(fontSize));
  }, [fontSize]);

  useEffect(() => {
    storage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    storage.setItem(FAVORITE_SURAHS_KEY, JSON.stringify(favoriteSurahs));
  }, [favoriteSurahs]);

  useEffect(() => {
    storage.setItem(READER_DISPLAY_MODE_KEY, readerDisplayMode);
  }, [readerDisplayMode]);

  const setLastRead = useCallback((info: Omit<LastReadInfo, 'timestamp'>) => {
    setLastReadState({ ...info, timestamp: Date.now() });
  }, []);

  const setFontSize = useCallback((size: number) => {
    setFontSizeState(Math.min(40, Math.max(16, size)));
  }, []);

  const setReaderDisplayMode = useCallback((mode: ReaderDisplayMode) => {
    setReaderDisplayModeState(mode);
  }, []);

  const isBookmarked = useCallback(
    (surahNumber: number, ayahNumber: number) =>
      bookmarks.some(
        (b) => b.surahNumber === surahNumber && b.ayahNumber === ayahNumber
      ),
    [bookmarks]
  );

  const toggleBookmark = useCallback(
    (info: Omit<QuranBookmark, 'id' | 'createdAt'>): boolean => {
      const id = `${info.surahNumber}:${info.ayahNumber}`;
      const exists = bookmarks.some(
        (b) => b.surahNumber === info.surahNumber && b.ayahNumber === info.ayahNumber
      );
      if (exists) {
        setBookmarks((prev) =>
          prev.filter(
            (b) =>
              !(b.surahNumber === info.surahNumber && b.ayahNumber === info.ayahNumber)
          )
        );
        return false;
      }
      const next: QuranBookmark = {
        ...info,
        id,
        createdAt: Date.now(),
      };
      setBookmarks((prev) => [next, ...prev]);
      return true;
    },
    [bookmarks]
  );

  const removeBookmark = useCallback((id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const isFavoriteSurah = useCallback(
    (surahNumber: number) => favoriteSurahs.includes(surahNumber),
    [favoriteSurahs]
  );

  const toggleFavoriteSurah = useCallback(
    (surahNumber: number): boolean => {
      const exists = favoriteSurahs.includes(surahNumber);
      if (exists) {
        setFavoriteSurahs((prev) => prev.filter((n) => n !== surahNumber));
        return false;
      }
      setFavoriteSurahs((prev) => [...prev, surahNumber]);
      return true;
    },
    [favoriteSurahs]
  );

  return (
    <QuranContext.Provider
      value={{
        lastRead,
        fontSize,
        bookmarks,
        favoriteSurahs,
        readerDisplayMode,
        setLastRead,
        setFontSize,
        setReaderDisplayMode,
        toggleBookmark,
        isBookmarked,
        removeBookmark,
        toggleFavoriteSurah,
        isFavoriteSurah,
      }}
    >
      {children}
    </QuranContext.Provider>
  );
}

export function useQuranStore(): QuranContextValue {
  const ctx = useContext(QuranContext);
  if (!ctx) {
    throw new Error('useQuranStore must be used inside QuranProvider');
  }
  return ctx;
}
