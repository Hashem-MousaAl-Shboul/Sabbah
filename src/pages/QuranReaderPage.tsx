import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpLeft,
  Bookmark,
  BookOpen,
  BookOpenText,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crosshair,
  FileText,
  Headphones,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  ScrollText,
  Search,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { UnifiedHeader } from '@/components/UnifiedHeader';
import { FullSurahDisplay } from '@/components/FullSurahDisplay';
import {
  clampPageNumber,
  clampSurahNumber,
  fetchMultiSurahTafsir,
  fetchPageVerses,
  fetchSurahVerses,
  normalizeArabicText,
  parseArabicOrLatinNumber,
  searchQuranVerses,
  toArabicDigits,
  TOTAL_SURAHS,
  type Verse,
} from '@/utils/quranApi';
import {
  SURAHS,
  TOTAL_PAGES,
  getSurahByNumber,
  getSurahTypeLabel,
} from '@/utils/quranData';
import { useQuranStore } from '@/hooks/useQuranStore';
import { useQuranAudio } from '@/hooks/useQuranAudio';
import { useReciterStore } from '@/hooks/useReciterStore';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useDialog } from '@/hooks/useDialog';
import { RECITER_NAMES } from '@/utils/ttsService';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTheme } from '@/theme/useTheme';
import { hapticService } from '@/utils/hapticService';
import { recordVersesRead } from '@/utils/recitationStats';

interface QuranReaderPageProps {
  initialSurahNumber?: number;
  initialPageNumber?: number;
  initialAyahNumber?: number;
  onBack: () => void;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function QuranReaderPage({
  initialSurahNumber,
  initialPageNumber,
  initialAyahNumber,
  onBack,
}: QuranReaderPageProps) {
  const { t, isRTL } = useLanguageStore();
  const theme = useTheme();
  const isGolden = theme.isGolden;
  const isDarkLike = theme.isDarkLike;
  const { settings } = useTasbihStore();
  const { showToast } = useDialog();

  const {
    fontSize,
    setFontSize,
    lastRead,
    setLastRead,
    readerDisplayMode,
    setReaderDisplayMode,
    toggleBookmark,
    isBookmarked,
  } = useQuranStore();

  const {
    currentSurah,
    currentAyah,
    totalAyahs,
    isPlaying,
    isLoading: audioLoading,
    position,
    duration,
    repeatMode,
    audioError,
    playSurah,
    playAyah,
    nextAyah,
    prevAyah,
    togglePlayPause,
    stop,
    seekTo,
    toggleRepeatMode,
  } = useQuranAudio();
  const { selectedReciter, setReciter, availableReciters } = useReciterStore();

  const isPageModeInit = Boolean(initialPageNumber && !initialSurahNumber);
  const [mode, setMode] = useState<'surah' | 'page'>(isPageModeInit ? 'page' : 'surah');
  const [surahNumber, setSurahNumber] = useState<number>(
    clampSurahNumber(initialSurahNumber ?? 1)
  );
  const [pageNumber, setPageNumber] = useState<number>(
    clampPageNumber(initialPageNumber ?? 1)
  );
  const [selectedAyah, setSelectedAyah] = useState<number | undefined>(() => {
    if (initialAyahNumber) return initialAyahNumber;
    if (!initialSurahNumber) return undefined;
    const targetSurah = clampSurahNumber(initialSurahNumber);
    return lastRead?.surahNumber === targetSurah ? lastRead.ayahNumber : undefined;
  });
  const [selectedSurahForAyah, setSelectedSurahForAyah] = useState<number | undefined>(
    initialSurahNumber ? clampSurahNumber(initialSurahNumber) : undefined
  );

  const [showReciterModal, setShowReciterModal] = useState(false);
  const [showSurahPicker, setShowSurahPicker] = useState(false);
  const [jumpTab, setJumpTab] = useState<'surah' | 'page'>('surah');
  const [surahJumpQuery, setSurahJumpQuery] = useState('');
  const [pageJumpInput, setPageJumpInput] = useState('');
  const [copiedAyahKey, setCopiedAyahKey] = useState<string | null>(null);
  const [autoFollowAyah, setAutoFollowAyah] = useState(true);
  const scrolledToInitialRef = useRef(false);
  const jumpSearchInputRef = useRef<HTMLInputElement>(null);
  const readerContentRef = useRef<HTMLDivElement>(null);
  const pendingReadVersesRef = useRef<Set<string>>(new Set());
  const readFlushTimerRef = useRef<number | null>(null);

  const surahMeta = getSurahByNumber(surahNumber);

  const query = useQuery({
    queryKey: mode === 'surah' ? ['quran-surah', surahNumber] : ['quran-page', pageNumber],
    queryFn: () =>
      mode === 'surah' ? fetchSurahVerses(surahNumber) : fetchPageVerses(pageNumber),
  });

  const uniqueSurahsOnScreen = useMemo(() => {
    const nums = new Set<number>();
    for (const v of query.data?.verses ?? []) {
      if (v.surahNumber > 0) nums.add(v.surahNumber);
    }
    if (nums.size === 0 && surahNumber > 0) nums.add(surahNumber);
    return Array.from(nums);
  }, [query.data?.verses, surahNumber]);

  const tafsirQuery = useQuery({
    queryKey: ['quran-tafsir-multi', uniqueSurahsOnScreen],
    queryFn: () => fetchMultiSurahTafsir(uniqueSurahsOnScreen),
    enabled: readerDisplayMode === 'tafsir' && uniqueSurahsOnScreen.length > 0,
    staleTime: 1000 * 60 * 60,
  });

  useEffect(() => {
    if (mode === 'surah' && surahMeta) {
      setLastRead({
        surahNumber,
        surahName: surahMeta.name,
        ayahNumber: selectedAyah ?? 1,
      });
    } else if (mode === 'page' && query.data?.verses[0] && !selectedAyah) {
      const fv = query.data.verses[0];
      const meta = getSurahByNumber(fv.surahNumber);
      setLastRead({
        surahNumber: fv.surahNumber,
        surahName: meta?.name ?? fv.surahName,
        ayahNumber: fv.numberInSurah,
      });
    }
  }, [mode, surahNumber, surahMeta, selectedAyah, query.data, setLastRead]);

  // Track genuinely read verses as they enter the viewport (debounced & deduplicated per day)
  useEffect(() => {
    const verses = query.data?.verses;
    if (!verses || verses.length === 0) return;

    const pendingSet = pendingReadVersesRef.current;

    const queueVerses = (keys: string[]) => {
      if (keys.length === 0) return;
      for (const k of keys) {
        pendingSet.add(k);
      }
      if (readFlushTimerRef.current !== null) return;
      readFlushTimerRef.current = window.setTimeout(() => {
        readFlushTimerRef.current = null;
        const batch = Array.from(pendingSet);
        pendingSet.clear();
        if (batch.length > 0) {
          recordVersesRead(batch);
        }
      }, 900);
    };

    const container = readerContentRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') {
      if (mode === 'page') {
        queueVerses(verses.map((v) => `${v.surahNumber || surahNumber}:${v.numberInSurah}`));
      }
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleKeys: string[] = [];
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const attr = (entry.target as HTMLElement).getAttribute('data-ayah');
          if (!attr) continue;
          const [sStr, aStr] = attr.split('-');
          const sNum = Number(sStr);
          const aNum = Number(aStr);
          if (sNum > 0 && aNum > 0) {
            visibleKeys.push(`${sNum}:${aNum}`);
          }
          observer.unobserve(entry.target);
        }
        queueVerses(visibleKeys);
      },
      { threshold: 0.2 }
    );

    const nodes = container.querySelectorAll('[data-ayah]');
    nodes.forEach((node) => observer.observe(node));

    return () => {
      observer.disconnect();
      if (readFlushTimerRef.current !== null) {
        window.clearTimeout(readFlushTimerRef.current);
        readFlushTimerRef.current = null;
        const batch = Array.from(pendingSet);
        pendingSet.clear();
        if (batch.length > 0) {
          recordVersesRead(batch);
        }
      }
    };
  }, [query.data?.verses, mode, surahNumber, readerDisplayMode]);

  // Auto-scroll to target Ayah when opened from Bookmark, Juz, Hizb, or Last Read
  useEffect(() => {
    if (
      scrolledToInitialRef.current ||
      !query.data?.verses.length ||
      !selectedAyah
    ) {
      return;
    }
    const targetSurah = selectedSurahForAyah ?? surahNumber;
    const selector = `[data-ayah="${targetSurah}-${selectedAyah}"]`;
    const timer = window.setTimeout(() => {
      const el = document.querySelector(selector);
      if (el instanceof HTMLElement) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        scrolledToInitialRef.current = true;
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [query.data, selectedAyah, selectedSurahForAyah, surahNumber]);

  // Auto-follow live recitation: switch surah/page if needed and scroll current ayah to center
  useEffect(() => {
    if (!autoFollowAyah || (!isPlaying && !audioLoading) || !currentSurah || !currentAyah) {
      return;
    }

    let cancelled = false;
    let scrollTimer: number | null = null;

    const scrollToActiveAyah = () => {
      if (cancelled) return;
      const selector = `[data-ayah="${currentSurah}-${currentAyah}"]`;
      const el = document.querySelector(selector);
      if (el instanceof HTMLElement) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };

    if (mode === 'surah') {
      if (currentSurah !== surahNumber) {
        setSurahNumber(clampSurahNumber(currentSurah));
        return;
      }
      scrollTimer = window.setTimeout(scrollToActiveAyah, 90);
    } else {
      const visibleOnPage = query.data?.verses.some(
        (v) => v.surahNumber === currentSurah && v.numberInSurah === currentAyah
      );
      if (visibleOnPage) {
        scrollTimer = window.setTimeout(scrollToActiveAyah, 90);
      } else {
        void fetchSurahVerses(currentSurah).then((data) => {
          if (cancelled) return;
          const target = data.verses.find((v) => v.numberInSurah === currentAyah);
          if (target?.page && target.page !== pageNumber) {
            setPageNumber(clampPageNumber(target.page));
          }
        });
      }
    }

    return () => {
      cancelled = true;
      if (scrollTimer !== null) {
        window.clearTimeout(scrollTimer);
      }
    };
  }, [
    autoFollowAyah,
    isPlaying,
    audioLoading,
    currentSurah,
    currentAyah,
    mode,
    surahNumber,
    pageNumber,
    query.data?.verses,
  ]);

  const activeAudioSurah =
    selectedSurahForAyah ??
    (mode === 'surah'
      ? surahNumber
      : query.data?.verses[0]?.surahNumber || surahNumber);
  const isCurrentAudio = currentSurah === activeAudioSurah;

  const firstVerse = query.data?.verses[0];
  const title =
    mode === 'surah'
      ? `سورة ${surahMeta?.name ?? query.data?.surahName ?? surahNumber}`
      : `${t('page') || 'صفحة'} ${toArabicDigits(pageNumber)}`;

  const subtitleParts: string[] = [];
  if (mode === 'surah' && surahMeta) {
    subtitleParts.push(getSurahTypeLabel(surahMeta.revelationType));
    subtitleParts.push(`${toArabicDigits(surahMeta.numberOfAyahs)} ${t('ayahs') || 'آية'}`);
    if (firstVerse?.page) {
      subtitleParts.push(`ص ${toArabicDigits(firstVerse.page)}`);
    }
    if (firstVerse?.juz) {
      subtitleParts.push(`الجزء ${toArabicDigits(firstVerse.juz)}`);
    }
  } else {
    const surahNames = uniqueSurahsOnScreen
      .map((n) => getSurahByNumber(n)?.name)
      .filter((n): n is string => Boolean(n));
    if (surahNames.length === 1) {
      subtitleParts.push(`سورة ${surahNames[0]}`);
    } else if (surahNames.length > 1) {
      subtitleParts.push(surahNames.join(' · '));
    } else if (query.data?.surahName) {
      subtitleParts.push(`سورة ${query.data.surahName}`);
    }
    if (firstVerse?.juz) subtitleParts.push(`الجزء ${toArabicDigits(firstVerse.juz)}`);
  }
  const subtitle = subtitleParts.join(' · ') || undefined;

  const selectedVerseObj = useMemo(() => {
    if (!selectedAyah || !query.data?.verses.length) return null;
    return (
      query.data.verses.find(
        (v) =>
          v.numberInSurah === selectedAyah &&
          (selectedSurahForAyah === undefined ||
            (v.surahNumber || surahNumber) === selectedSurahForAyah)
      ) ?? null
    );
  }, [selectedAyah, selectedSurahForAyah, query.data, surahNumber]);

  const handleToggleReaderMode = () => {
    triggerTouchFeedback();
    if (mode === 'surah') {
      const targetPage = selectedVerseObj?.page ?? firstVerse?.page;
      if (targetPage) {
        setPageNumber(clampPageNumber(targetPage));
      }
      setMode('page');
    } else {
      const targetSurah = selectedVerseObj?.surahNumber ?? firstVerse?.surahNumber;
      if (targetSurah) {
        setSurahNumber(clampSurahNumber(targetSurah));
      }
      setMode('surah');
    }
  };

  const normJumpSearch = useMemo(() => normalizeArabicText(surahJumpQuery), [surahJumpQuery]);

  const { data: verseJumpHits = [], isFetching: isSearchingJumpVerses } = useQuery({
    queryKey: ['quran-reader-verse-search', normJumpSearch],
    queryFn: () => searchQuranVerses(surahJumpQuery, 12),
    enabled: showSurahPicker && jumpTab === 'surah' && normJumpSearch.length >= 3,
    staleTime: 1000 * 60 * 30,
  });

  const filteredSurahsForJump = useMemo(() => {
    const q = normJumpSearch;
    const numQ = parseArabicOrLatinNumber(surahJumpQuery);
    if (!q && numQ === null) return SURAHS;
    return SURAHS.filter(
      (s) =>
        normalizeArabicText(s.name).includes(q) ||
        s.englishName.toLowerCase().includes(surahJumpQuery.trim().toLowerCase()) ||
        (numQ !== null && s.number === numQ)
    );
  }, [surahJumpQuery, normJumpSearch]);

  const handleOpenSearchModal = (targetTab: 'surah' | 'page' = 'surah') => {
    triggerTouchFeedback();
    setJumpTab(targetTab);
    setShowSurahPicker(true);
    if (targetTab === 'surah') {
      window.setTimeout(() => {
        jumpSearchInputRef.current?.focus();
      }, 80);
    }
  };

  const triggerTouchFeedback = () => {
    if (settings.vibration) {
      hapticService.trigger('select');
    }
  };

  const handleToggleBookmark = (verse: Verse) => {
    triggerTouchFeedback();
    const sNum = verse.surahNumber || surahNumber;
    recordVersesRead([`${sNum}:${verse.numberInSurah}`]);
    const meta = getSurahByNumber(sNum);
    const added = toggleBookmark({
      surahNumber: sNum,
      surahName: meta?.name ?? verse.surahName ?? `سورة ${sNum}`,
      ayahNumber: verse.numberInSurah,
      snippet: verse.arabicText.slice(0, 75),
    });
    showToast(
      added ? 'تم حفظ الآية في العلامات المرجعية' : 'تمت إزالة العلامة المرجعية',
      'success'
    );
  };

  const handleCopyVerse = async (verse: Verse) => {
    triggerTouchFeedback();
    const sNum = verse.surahNumber || surahNumber;
    const meta = getSurahByNumber(sNum);
    const sName = meta?.name ?? verse.surahName ?? '';
    const formatted = `﴿${verse.arabicText}﴾ [سورة ${sName}: ${toArabicDigits(verse.numberInSurah)}]`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(formatted);
      }
      const key = `${sNum}-${verse.numberInSurah}`;
      setCopiedAyahKey(key);
      showToast(t('copiedToClipboard') || 'تم نسخ الآية الكريمة', 'success');
      window.setTimeout(() => {
        setCopiedAyahKey((curr) => (curr === key ? null : curr));
      }, 2000);
    } catch {
      showToast('تعذر نسخ الآية', 'error');
    }
  };

  const pageBg = theme.background;
  const controlAccent = isGolden ? '#F5C451' : isDarkLike ? '#D4A853' : '#3E6B54';
  const controlBg = isGolden ? theme.cardElevated : isDarkLike ? theme.cardElevated : '#EBF0E1';
  const primaryFill = isGolden ? theme.buttonBg : isDarkLike ? '#D4A853' : '#3E6B54';
  const primaryInk = isGolden ? theme.buttonText : isDarkLike ? '#173B2D' : '#FFFFFF';

  const footerBottomSpacer =
    selectedVerseObj && readerDisplayMode === 'mushaf'
      ? 'pb-44'
      : currentSurah && currentAyah
        ? 'pb-36'
        : 'pb-28';

  return (
    <div
      className={`min-h-screen flex flex-col ${footerBottomSpacer}`}
      style={{ backgroundColor: pageBg, color: theme.text }}
    >
      <UnifiedHeader
        title={title}
        subtitle={subtitle}
        onBack={() => {
          triggerTouchFeedback();
          onBack();
        }}
        rightAction={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={fontSize <= 16}
              onClick={() => {
                triggerTouchFeedback();
                setFontSize(fontSize - 2);
              }}
              className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer border disabled:opacity-40 active:scale-95 transition-all"
              style={{
                backgroundColor: controlBg,
                color: controlAccent,
                borderColor: theme.border,
              }}
              aria-label="تصغير الخط"
              title="تصغير الخط"
            >
              <Minus size={15} strokeWidth={2.3} />
            </button>
            <button
              type="button"
              disabled={fontSize >= 42}
              onClick={() => {
                triggerTouchFeedback();
                setFontSize(fontSize + 2);
              }}
              className="w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer border disabled:opacity-40 active:scale-95 transition-all"
              style={{
                backgroundColor: controlBg,
                color: controlAccent,
                borderColor: theme.border,
              }}
              aria-label="تكبير الخط"
              title="تكبير الخط"
            >
              <Plus size={15} strokeWidth={2.3} />
            </button>
          </div>
        }
      />

      <main className="w-full max-w-3xl mx-auto px-3 sm:px-6 flex-1 flex flex-col gap-2.5">
        {/* Top Reader Toolbar: Prev / Quick Jump / Mode / Display / Next */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <button
            type="button"
            disabled={mode === 'surah' ? surahNumber <= 1 : pageNumber <= 1}
            onClick={() => {
              triggerTouchFeedback();
              scrolledToInitialRef.current = true;
              setSelectedAyah(undefined);
              setSelectedSurahForAyah(undefined);
              if (mode === 'surah') {
                setSurahNumber((n) => clampSurahNumber(n - 1));
              } else {
                setPageNumber((p) => clampPageNumber(p - 1));
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="min-h-[36px] flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: theme.card,
              borderColor: theme.border,
              color: controlAccent,
            }}
          >
            {isRTL ? (
              <ChevronRight size={14} strokeWidth={2.2} />
            ) : (
              <ChevronLeft size={14} strokeWidth={2.2} />
            )}
            <span>السابق</span>
          </button>

          <div className="flex items-center gap-1 flex-wrap justify-center">
            <button
              type="button"
              onClick={() => handleOpenSearchModal('surah')}
              className="w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer shrink-0 active:scale-95 transition-all"
              style={{
                backgroundColor: theme.card,
                borderColor: theme.border,
                color: controlAccent,
              }}
              aria-label="البحث والانتقال السريع في القرآن"
              title="البحث في السور والآيات"
            >
              <Search size={15} strokeWidth={2.2} />
            </button>

            <button
              type="button"
              onClick={() => handleOpenSearchModal(mode)}
              className="min-h-[36px] flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
              style={{
                backgroundColor: theme.card,
                borderColor: theme.border,
                color: theme.text,
              }}
            >
              <BookOpen size={13} strokeWidth={2.1} style={{ color: controlAccent }} />
              <span>{mode === 'page' ? 'تغيير الصفحة / السورة' : 'اختيار سورة / صفحة'}</span>
              <ChevronDown size={13} strokeWidth={2.2} style={{ color: controlAccent }} />
            </button>

            <button
              type="button"
              onClick={handleToggleReaderMode}
              className="min-h-[36px] flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
              style={{
                backgroundColor: controlBg,
                borderColor: isGolden ? theme.border : 'transparent',
                color: controlAccent,
              }}
            >
              {mode === 'surah' ? (
                <FileText size={13} strokeWidth={2.1} />
              ) : (
                <BookOpenText size={13} strokeWidth={2.1} />
              )}
              <span>{mode === 'surah' ? t('pageTab') || 'بالصفحة' : t('surahTab') || 'بالسورة'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerTouchFeedback();
                setReaderDisplayMode(
                  readerDisplayMode === 'mushaf' ? 'tafsir' : 'mushaf'
                );
              }}
              className="min-h-[36px] flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
              style={
                readerDisplayMode === 'tafsir'
                  ? {
                      backgroundColor: primaryFill,
                      color: primaryInk,
                      borderColor: primaryFill,
                    }
                  : {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                      color: controlAccent,
                    }
              }
            >
              {readerDisplayMode === 'tafsir' ? (
                <BookOpenText size={13} strokeWidth={2.1} />
              ) : (
                <ScrollText size={13} strokeWidth={2.1} />
              )}
              <span>{readerDisplayMode === 'tafsir' ? 'المصحف' : 'التفسير'}</span>
            </button>
          </div>

          <button
            type="button"
            disabled={mode === 'surah' ? surahNumber >= TOTAL_SURAHS : pageNumber >= TOTAL_PAGES}
            onClick={() => {
              triggerTouchFeedback();
              scrolledToInitialRef.current = true;
              setSelectedAyah(undefined);
              setSelectedSurahForAyah(undefined);
              if (mode === 'surah') {
                setSurahNumber((n) => clampSurahNumber(n + 1));
              } else {
                setPageNumber((p) => clampPageNumber(p + 1));
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="min-h-[36px] flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: theme.card,
              borderColor: theme.border,
              color: controlAccent,
            }}
          >
            <span>التالي</span>
            {isRTL ? (
              <ChevronLeft size={14} strokeWidth={2.2} />
            ) : (
              <ChevronRight size={14} strokeWidth={2.2} />
            )}
          </button>
        </div>

        {/* Mushaf Verses Body */}
        {query.isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 size={32} className="animate-spin" style={{ color: controlAccent }} />
            <p className="text-sm font-semibold" style={{ color: theme.textSecondary }}>
              {t('loadingVerses') || 'جاري تحميل الآيات...'}
            </p>
          </div>
        ) : query.isError || !query.data?.verses.length ? (
          <div
            className="rounded-2xl p-8 border text-center"
            style={{ backgroundColor: theme.card, borderColor: theme.border }}
          >
            <p className="text-sm font-bold text-red-500 mb-3">
              {t('errorLoadingVerses') || 'تعذر تحميل الآيات الكريمة'}
            </p>
            <button
              type="button"
              onClick={() => void query.refetch()}
              className="min-h-[44px] px-5 py-2 rounded-xl text-xs font-bold cursor-pointer"
              style={{ backgroundColor: primaryFill, color: primaryInk }}
            >
              {t('retry') || 'إعادة المحاولة'}
            </button>
          </div>
        ) : (
          <div ref={readerContentRef}>
            <FullSurahDisplay
              verses={query.data.verses}
              surahNumber={mode === 'surah' ? surahNumber : query.data.verses[0]?.surahNumber ?? 1}
              fontSize={fontSize}
              selectedAyah={selectedAyah}
              selectedSurah={selectedSurahForAyah}
              activeAudioSurah={currentSurah}
              activeAudioAyah={currentAyah}
              isAudioPlaying={isPlaying}
              displayMode={readerDisplayMode}
              tafsirMap={tafsirQuery.data}
              tafsirLoading={tafsirQuery.isLoading}
              isBookmarked={isBookmarked}
              copiedAyahKey={copiedAyahKey}
              onToggleBookmark={handleToggleBookmark}
              onCopyVerse={(v) => void handleCopyVerse(v)}
              onPlayFromAyah={(ayahNum, sNum) => {
                triggerTouchFeedback();
                playAyah(sNum, ayahNum, selectedReciter);
              }}
              onSelectAyah={(ayahNum, sNum) => {
                triggerTouchFeedback();
                setSelectedAyah(ayahNum);
                setSelectedSurahForAyah(sNum);
                recordVersesRead([`${sNum}:${ayahNum}`]);
                const meta = getSurahByNumber(sNum);
                setLastRead({
                  surahNumber: sNum,
                  surahName: meta?.name ?? query.data.surahName,
                  ayahNumber: ayahNum,
                });
              }}
            />
          </div>
        )}
      </main>

      {/* Selected Ayah Floating Action Bar (only in Mushaf mode when an ayah is selected) */}
      {selectedVerseObj && readerDisplayMode === 'mushaf' && (
        <div className="fixed bottom-[58px] left-1/2 -translate-x-1/2 z-30 w-[calc(100%-20px)] max-w-[390px]">
          <div
            className="rounded-2xl px-3 py-1.5 border shadow-xl backdrop-blur-md flex items-center justify-between gap-2"
            style={{
              backgroundColor: isGolden
                ? 'rgba(26, 22, 12, 0.97)'
                : isDarkLike
                  ? 'rgba(35, 40, 56, 0.96)'
                  : 'rgba(255, 253, 248, 0.97)',
              borderColor: controlAccent,
            }}
          >
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold truncate" style={{ color: theme.text }}>
                سورة {getSurahByNumber(selectedVerseObj.surahNumber || surahNumber)?.name ?? query.data?.surahName} · آية{' '}
                {toArabicDigits(selectedVerseObj.numberInSurah)}
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  triggerTouchFeedback();
                  playAyah(
                    selectedVerseObj.surahNumber || surahNumber,
                    selectedVerseObj.numberInSurah,
                    selectedReciter
                  );
                }}
                className="min-h-[34px] px-2.5 rounded-xl text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1"
                style={{ backgroundColor: primaryFill, color: primaryInk }}
                aria-label="الاستماع من هذه الآية"
                title="الاستماع من هذه الآية"
              >
                <Play size={13} fill="currentColor" strokeWidth={2} />
                <span>استماع</span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleBookmark(selectedVerseObj)}
                className="min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center hover:bg-black/5 active:scale-90 transition-all cursor-pointer"
                style={{
                  color: isBookmarked(
                    selectedVerseObj.surahNumber || surahNumber,
                    selectedVerseObj.numberInSurah
                  )
                    ? controlAccent
                    : theme.textSecondary,
                }}
                aria-label="حفظ علامة مرجعية"
                title="حفظ علامة مرجعية"
              >
                <Bookmark
                  size={15}
                  strokeWidth={2.1}
                  fill={
                    isBookmarked(
                      selectedVerseObj.surahNumber || surahNumber,
                      selectedVerseObj.numberInSurah
                    )
                      ? controlAccent
                      : 'none'
                  }
                />
              </button>

              <button
                type="button"
                onClick={() => void handleCopyVerse(selectedVerseObj)}
                className="min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center hover:bg-black/5 active:scale-90 transition-all cursor-pointer"
                style={{ color: theme.textSecondary }}
                aria-label="نسخ الآية"
                title="نسخ الآية"
              >
                {copiedAyahKey ===
                `${selectedVerseObj.surahNumber || surahNumber}-${selectedVerseObj.numberInSurah}` ? (
                  <Check size={15} strokeWidth={2.3} style={{ color: controlAccent }} />
                ) : (
                  <Copy size={15} strokeWidth={2.1} />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerTouchFeedback();
                  setReaderDisplayMode('tafsir');
                }}
                className="min-h-[34px] px-2.5 rounded-xl text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1"
                style={{ backgroundColor: controlBg, color: controlAccent }}
              >
                <ScrollText size={13} strokeWidth={2.2} />
                <span>التفسير</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedAyah(undefined);
                  setSelectedSurahForAyah(undefined);
                }}
                className="min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
                style={{ color: theme.textSecondary }}
                aria-label="إغلاق شريط الآية"
              >
                <X size={15} strokeWidth={2.1} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Docked Audio Player */}
      <footer
        className="fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-md"
        style={{
          backgroundColor: isGolden
            ? 'rgba(18, 15, 8, 0.96)'
            : isDarkLike
              ? 'rgba(20, 24, 36, 0.95)'
              : 'rgba(255, 253, 249, 0.96)',
          borderColor: theme.border,
        }}
      >
        <div className="w-full max-w-3xl mx-auto px-3 sm:px-6 py-1.5">
          {audioError && (
            <p className="text-[10.5px] font-bold text-red-500 mb-1 text-center">
              {t('audioNetworkError') || 'تعذر تشغيل التلاوة، يرجى المحاولة لاحقاً'}
            </p>
          )}

          {/* Live Ayah Tracking Header & Seekbar when active */}
          {currentSurah && currentAyah && (
            <div className="space-y-1 mb-1.5">
              <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold">
                <div className="flex items-center gap-1.5 min-w-0" style={{ color: controlAccent }}>
                  <Volume2
                    size={13}
                    strokeWidth={2.2}
                    className={isPlaying ? 'animate-pulse shrink-0' : 'shrink-0'}
                  />
                  <span className="truncate tabular-nums">
                    سورة {getSurahByNumber(currentSurah)?.name ?? currentSurah} · الآية{' '}
                    {toArabicDigits(currentAyah)} من {toArabicDigits(totalAyahs)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    triggerTouchFeedback();
                    setAutoFollowAyah((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 min-h-[28px] px-2.5 py-0.5 rounded-xl border text-[10.5px] font-bold cursor-pointer shrink-0 transition-colors"
                  style={
                    autoFollowAyah
                      ? {
                          backgroundColor: controlBg,
                          borderColor: controlAccent,
                          color: controlAccent,
                        }
                      : {
                          backgroundColor: theme.card,
                          borderColor: theme.border,
                          color: theme.textSecondary,
                        }
                  }
                  aria-pressed={autoFollowAyah}
                  title="تفعيل أو إيقاف التمرير التلقائي مع التلاوة"
                >
                  <Crosshair size={11} strokeWidth={2.3} />
                  <span>{autoFollowAyah ? 'تتبع الآيات: مفعل' : 'تتبع الآيات: متوقف'}</span>
                </button>
              </div>

              {isCurrentAudio && (
                <div className="flex items-center gap-2">
                  <span
                    className="text-[10.5px] font-bold w-10 text-center tabular-nums"
                    style={{ color: theme.textSecondary }}
                  >
                    {formatSeconds(position)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={duration > 0 ? duration : 100}
                    value={Math.min(position, duration || 100)}
                    onChange={(e) => seekTo(Number(e.target.value))}
                    className="flex-1 cursor-pointer"
                    style={{ accentColor: controlAccent }}
                    aria-label="تقديم أو تأخير التلاوة"
                  />
                  <span
                    className="text-[10.5px] font-bold w-10 text-center tabular-nums"
                    style={{ color: theme.textSecondary }}
                  >
                    {formatSeconds(duration)}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                triggerTouchFeedback();
                setShowReciterModal(true);
              }}
              className="min-h-[36px] flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-transform active:scale-95"
              style={{
                backgroundColor: controlBg,
                borderColor: isGolden ? theme.border : 'transparent',
                color: controlAccent,
              }}
            >
              <Headphones size={14} strokeWidth={2.2} />
              <span className="max-w-[96px] truncate">{RECITER_NAMES[selectedReciter]}</span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  triggerTouchFeedback();
                  toggleRepeatMode();
                }}
                className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center border transition-all active:scale-95 cursor-pointer"
                style={
                  repeatMode !== 'none'
                    ? {
                        backgroundColor: primaryFill,
                        color: primaryInk,
                        borderColor: primaryFill,
                      }
                    : {
                        backgroundColor: theme.card,
                        color: theme.textSecondary,
                        borderColor: theme.border,
                      }
                }
                aria-label={
                  repeatMode === 'ayah'
                    ? 'تكرار الآية الحالية'
                    : repeatMode === 'surah'
                      ? 'تكرار السورة'
                      : 'تفعيل التكرار'
                }
                title={
                  repeatMode === 'ayah'
                    ? 'تكرار الآية الحالية'
                    : repeatMode === 'surah'
                      ? 'تكرار السورة'
                      : 'بدون تكرار'
                }
              >
                <Repeat size={14} strokeWidth={2.2} />
                {repeatMode === 'surah' && (
                  <span className="absolute top-0.5 end-0.5 text-[8.5px] font-black leading-none">
                    ١
                  </span>
                )}
                {repeatMode === 'ayah' && (
                  <span className="absolute -top-1 -end-1 px-1 py-0.5 rounded-full text-[7.5px] font-black leading-none bg-black/75 text-white">
                    آية
                  </span>
                )}
              </button>

              {isCurrentAudio && (
                <button
                  type="button"
                  disabled={!currentAyah || currentAyah <= 1}
                  onClick={() => {
                    triggerTouchFeedback();
                    prevAyah();
                  }}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center disabled:opacity-35 active:scale-95 transition-all cursor-pointer"
                  style={{
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                    color: controlAccent,
                  }}
                  aria-label="الآية السابقة"
                  title="الآية السابقة"
                >
                  {isRTL ? (
                    <SkipForward size={14} strokeWidth={2.2} />
                  ) : (
                    <SkipBack size={14} strokeWidth={2.2} />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  triggerTouchFeedback();
                  if (isCurrentAudio) {
                    togglePlayPause();
                  } else {
                    const startAt =
                      selectedSurahForAyah === activeAudioSurah && selectedAyah
                        ? selectedAyah
                        : 1;
                    playSurah(activeAudioSurah, selectedReciter, startAt);
                  }
                }}
                className="w-10 h-10 rounded-full flex items-center justify-center shadow-md hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                style={{ backgroundColor: primaryFill, color: primaryInk }}
                aria-label={isCurrentAudio && isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
              >
                {isCurrentAudio && audioLoading ? (
                  <Loader2 size={17} strokeWidth={2.2} className="animate-spin" />
                ) : isCurrentAudio && isPlaying ? (
                  <Pause size={17} fill="currentColor" strokeWidth={1.8} />
                ) : (
                  <Play size={17} fill="currentColor" strokeWidth={1.8} className="ms-0.5" />
                )}
              </button>

              {isCurrentAudio && (
                <>
                  <button
                    type="button"
                    disabled={!currentAyah || currentAyah >= totalAyahs}
                    onClick={() => {
                      triggerTouchFeedback();
                      nextAyah();
                    }}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center disabled:opacity-35 active:scale-95 transition-all cursor-pointer"
                    style={{
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                      color: controlAccent,
                    }}
                    aria-label="الآية التالية"
                    title="الآية التالية"
                  >
                    {isRTL ? (
                      <SkipBack size={14} strokeWidth={2.2} />
                    ) : (
                      <SkipForward size={14} strokeWidth={2.2} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerTouchFeedback();
                      seekTo(0);
                    }}
                    className="hidden sm:flex w-9 h-9 rounded-xl border items-center justify-center active:scale-95 transition-all cursor-pointer"
                    style={{
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                      color: theme.textSecondary,
                    }}
                    aria-label="إعادة الآية"
                    title="إعادة الآية"
                  >
                    <RotateCcw size={14} strokeWidth={2.1} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerTouchFeedback();
                      stop();
                    }}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border text-[#E06262] flex items-center justify-center hover:bg-rose-500/10 active:scale-95 transition-all cursor-pointer"
                    style={{
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                    }}
                    aria-label={t('stopRecitation') || 'إيقاف'}
                  >
                    <Square size={12} fill="currentColor" strokeWidth={1.8} />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Quick Surah & Page Jump Modal */}
      {showSurahPicker && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowSurahPicker(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[330px] max-h-[80vh] flex flex-col rounded-t-[20px] sm:rounded-[20px] p-3 shadow-2xl border"
            style={{
              backgroundColor: theme.card,
              borderColor: theme.border,
              color: theme.text,
            }}
          >
            <div className="w-9 h-1 rounded-full mx-auto mb-2.5 sm:hidden opacity-30 bg-current" />
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <BookOpen size={16} strokeWidth={2.2} style={{ color: controlAccent }} />
                <span>الانتقال السريع</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowSurahPicker(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
                style={{ color: theme.textSecondary }}
                aria-label="إغلاق"
              >
                <X size={16} strokeWidth={2.1} />
              </button>
            </div>

            <div
              className="grid grid-cols-2 gap-1 p-1 rounded-2xl border mb-2.5"
              style={{ backgroundColor: theme.cardElevated, borderColor: theme.border }}
            >
              <button
                type="button"
                onClick={() => {
                  triggerTouchFeedback();
                  setJumpTab('surah');
                }}
                className="min-h-[34px] rounded-xl text-[11px] font-extrabold cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                style={
                  jumpTab === 'surah'
                    ? { backgroundColor: primaryFill, color: primaryInk }
                    : { color: theme.textSecondary }
                }
              >
                <BookOpenText size={13} strokeWidth={2.2} />
                <span>السور (١ - ١١٤)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerTouchFeedback();
                  setJumpTab('page');
                }}
                className="min-h-[34px] rounded-xl text-[11px] font-extrabold cursor-pointer transition-colors flex items-center justify-center gap-1.5"
                style={
                  jumpTab === 'page'
                    ? { backgroundColor: primaryFill, color: primaryInk }
                    : { color: theme.textSecondary }
                }
              >
                <FileText size={13} strokeWidth={2.2} />
                <span>الصفحات (١ - ٦٠٤)</span>
              </button>
            </div>

            {jumpTab === 'surah' ? (
              <>
                <div className="relative mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (filteredSurahsForJump.length === 1) {
                        const s = filteredSurahsForJump[0];
                        triggerTouchFeedback();
                        scrolledToInitialRef.current = true;
                        setMode('surah');
                        setSurahNumber(s.number);
                        setSelectedAyah(undefined);
                        setSelectedSurahForAyah(undefined);
                        setShowSurahPicker(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      } else if (verseJumpHits.length > 0) {
                        const hit = verseJumpHits[0];
                        triggerTouchFeedback();
                        scrolledToInitialRef.current = false;
                        setMode('surah');
                        setSurahNumber(hit.surahNumber);
                        setSelectedAyah(hit.numberInSurah);
                        setSelectedSurahForAyah(hit.surahNumber);
                        setShowSurahPicker(false);
                      } else {
                        jumpSearchInputRef.current?.focus();
                      }
                    }}
                    className="absolute top-1/2 -translate-y-1/2 start-1.5 w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
                    style={{ color: controlAccent }}
                    aria-label="تنفيذ البحث"
                  >
                    <Search size={16} strokeWidth={2.1} />
                  </button>
                  <input
                    ref={jumpSearchInputRef}
                    type="text"
                    enterKeyHint="search"
                    value={surahJumpQuery}
                    onChange={(e) => setSurahJumpQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter') return;
                      e.preventDefault();
                      if (filteredSurahsForJump.length === 1) {
                        const s = filteredSurahsForJump[0];
                        triggerTouchFeedback();
                        scrolledToInitialRef.current = true;
                        setMode('surah');
                        setSurahNumber(s.number);
                        setSelectedAyah(undefined);
                        setSelectedSurahForAyah(undefined);
                        setShowSurahPicker(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      } else if (verseJumpHits.length > 0) {
                        const hit = verseJumpHits[0];
                        triggerTouchFeedback();
                        scrolledToInitialRef.current = false;
                        setMode('surah');
                        setSurahNumber(hit.surahNumber);
                        setSelectedAyah(hit.numberInSurah);
                        setSelectedSurahForAyah(hit.surahNumber);
                        setShowSurahPicker(false);
                      } else if (filteredSurahsForJump.length > 0 && normJumpSearch.length > 0) {
                        const s = filteredSurahsForJump[0];
                        triggerTouchFeedback();
                        scrolledToInitialRef.current = true;
                        setMode('surah');
                        setSurahNumber(s.number);
                        setSelectedAyah(undefined);
                        setSelectedSurahForAyah(undefined);
                        setShowSurahPicker(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                    placeholder="ابحث باسم السورة، رقمها، أو نص آية..."
                    className="w-full ps-11 pe-10 py-2.5 rounded-xl border text-sm focus:outline-none"
                    style={{
                      backgroundColor: theme.cardElevated,
                      borderColor: surahJumpQuery ? controlAccent : theme.border,
                      color: theme.text,
                    }}
                  />
                  {surahJumpQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSurahJumpQuery('');
                        jumpSearchInputRef.current?.focus();
                      }}
                      className="absolute top-1/2 -translate-y-1/2 end-1.5 w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
                      style={{ color: theme.textSecondary }}
                      aria-label="مسح البحث"
                    >
                      <X size={15} strokeWidth={2.2} />
                    </button>
                  )}
                </div>

                <div className="overflow-y-auto space-y-1.5 flex-1 pe-0.5" dir="rtl">
                  {filteredSurahsForJump.map((s) => {
                    const active = mode === 'surah' && s.number === surahNumber;
                    return (
                    <button
                      key={s.number}
                      type="button"
                      onClick={() => {
                        triggerTouchFeedback();
                        scrolledToInitialRef.current = true;
                        setMode('surah');
                        setSurahNumber(s.number);
                        setSelectedAyah(undefined);
                        setSelectedSurahForAyah(undefined);
                        setShowSurahPicker(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-full min-h-[40px] flex items-center justify-between px-3 py-2 rounded-xl border transition-colors cursor-pointer text-start"
                      style={{
                        borderColor: active ? controlAccent : theme.border,
                        backgroundColor: active ? theme.primaryLight : theme.cardElevated,
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="text-[11px] font-extrabold tabular-nums w-6 text-center shrink-0"
                          style={{ color: controlAccent }}
                        >
                          {toArabicDigits(s.number)}
                        </span>
                        <span className="font-quran text-sm font-bold truncate">
                          سورة {s.name}
                        </span>
                      </div>
                      <span
                        className="text-[11px] shrink-0 tabular-nums"
                        style={{ color: theme.textSecondary }}
                      >
                        {toArabicDigits(s.numberOfAyahs)} آية
                      </span>
                    </button>
                  );
                })}

                {normJumpSearch.length >= 3 &&
                  (verseJumpHits.length > 0 || isSearchingJumpVerses) && (
                    <div className="pt-2 space-y-1.5">
                      <p
                        className="text-xs font-extrabold px-1 flex items-center gap-1.5"
                        style={{ color: controlAccent }}
                      >
                        <BookOpenText size={13} strokeWidth={2.2} />
                        <span>نتائج في الآيات</span>
                        {isSearchingJumpVerses && <Loader2 size={12} className="animate-spin" />}
                      </p>
                      {verseJumpHits.map((hit) => (
                        <button
                          key={`${hit.surahNumber}-${hit.numberInSurah}`}
                          type="button"
                          onClick={() => {
                            triggerTouchFeedback();
                            scrolledToInitialRef.current = false;
                            setMode('surah');
                            setSurahNumber(hit.surahNumber);
                            setSelectedAyah(hit.numberInSurah);
                            setSelectedSurahForAyah(hit.surahNumber);
                            setShowSurahPicker(false);
                          }}
                          className="w-full rounded-xl p-2.5 border text-start transition-colors cursor-pointer"
                          style={{
                            borderColor: theme.border,
                            backgroundColor: theme.cardElevated,
                          }}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span
                              className="text-[11px] font-extrabold tabular-nums"
                              style={{ color: controlAccent }}
                            >
                              سورة {hit.surahName} · آية {toArabicDigits(hit.numberInSurah)}
                            </span>
                            <ArrowUpLeft size={12} strokeWidth={2.2} style={{ color: controlAccent }} />
                          </div>
                          <p
                            className="font-quran text-sm leading-relaxed line-clamp-2"
                            style={{ color: theme.text }}
                          >
                            {hit.arabicText}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-2.5 flex-1 min-h-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = parseArabicOrLatinNumber(pageJumpInput);
                  if (parsed === null || parsed < 1) return;
                  triggerTouchFeedback();
                  scrolledToInitialRef.current = true;
                  setMode('page');
                  setPageNumber(clampPageNumber(parsed));
                  setSelectedAyah(undefined);
                  setSelectedSurahForAyah(undefined);
                  setShowSurahPicker(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  value={pageJumpInput}
                  onChange={(e) => setPageJumpInput(e.target.value)}
                  placeholder={`رقم الصفحة (١ - ${toArabicDigits(TOTAL_PAGES)})`}
                  className="flex-1 min-h-[36px] px-3 py-1.5 rounded-xl border text-xs tabular-nums focus:outline-none"
                  style={{
                    backgroundColor: theme.cardElevated,
                    borderColor: theme.border,
                    color: theme.text,
                  }}
                />
                <button
                  type="submit"
                  className="min-h-[36px] px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
                  style={{ backgroundColor: primaryFill, color: primaryInk }}
                >
                  <ArrowUpLeft size={13} strokeWidth={2.2} />
                  <span>انتقال</span>
                </button>
              </form>

              <div className="overflow-y-auto grid grid-cols-5 gap-1.5 flex-1 pe-0.5" dir="rtl">
                {Array.from({ length: TOTAL_PAGES }, (_, idx) => idx + 1).map((p) => {
                  const active = mode === 'page' && p === pageNumber;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        triggerTouchFeedback();
                        scrolledToInitialRef.current = true;
                        setMode('page');
                        setPageNumber(p);
                        setSelectedAyah(undefined);
                        setSelectedSurahForAyah(undefined);
                        setShowSurahPicker(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="min-h-[36px] rounded-xl border text-[11px] font-bold tabular-nums cursor-pointer transition-colors"
                      style={{
                        borderColor: active ? controlAccent : theme.border,
                        backgroundColor: active ? theme.primaryLight : theme.cardElevated,
                        color: active ? controlAccent : theme.text,
                      }}
                    >
                      {toArabicDigits(p)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    )}

    {/* Reciter Modal */}
    {showReciterModal && (
      <div
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        onClick={() => setShowReciterModal(false)}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[310px] rounded-t-[20px] sm:rounded-[20px] p-3 shadow-2xl border"
          style={{
            backgroundColor: theme.card,
            borderColor: theme.border,
            color: theme.text,
          }}
        >
          <div className="w-9 h-1 rounded-full mx-auto mb-2.5 sm:hidden opacity-30 bg-current" />
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <Headphones size={16} strokeWidth={2.2} style={{ color: controlAccent }} />
              <span>{t('selectReciterTitle') || 'اختر القارئ'}</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowReciterModal(false)}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
              style={{ color: theme.textSecondary }}
              aria-label="إغلاق"
            >
              <X size={16} strokeWidth={2.1} />
            </button>
          </div>
          <div className="space-y-1.5">
            {availableReciters.map((rec) => {
              const active = rec.id === selectedReciter;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => {
                    triggerTouchFeedback();
                    setReciter(rec.id);
                    playSurah(
                      activeAudioSurah,
                      rec.id,
                      isCurrentAudio && currentAyah ? currentAyah : 1
                    );
                    setShowReciterModal(false);
                  }}
                  className="w-full min-h-[40px] flex items-center justify-between px-3 py-2 rounded-xl border transition-colors cursor-pointer"
                  style={{
                    borderColor: active ? controlAccent : theme.border,
                    backgroundColor: active ? theme.primaryLight : theme.cardElevated,
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  <span className="text-xs">{rec.name}</span>
                  {active && (
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                      style={{ backgroundColor: primaryFill, color: primaryInk }}
                    >
                      <Check size={12} strokeWidth={2.8} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    )}
    </div>
  );
}
