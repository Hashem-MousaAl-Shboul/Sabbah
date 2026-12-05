import { createContext, useContext } from 'react';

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

export interface QuranContextValue {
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

export const QuranContext = createContext<QuranContextValue | null>(null);

export function useQuranStore(): QuranContextValue {
  const ctx = useContext(QuranContext);
  if (!ctx) {
    throw new Error('useQuranStore must be used inside QuranProvider');
  }
  return ctx;
}
