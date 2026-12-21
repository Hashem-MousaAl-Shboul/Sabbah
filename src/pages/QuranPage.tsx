import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpLeft,
  Bookmark,
  BookOpen,
  BookOpenCheck,
  BookOpenText,
  Check,
  FileText,
  Headphones,
  Heart,
  Layers,
  LayoutGrid,
  Loader2,
  Pause,
  Play,
  Search,
  X,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { UnifiedHeader } from '@/components/UnifiedHeader';
import { IslamicStarEmblem } from '@/components/IslamicStarEmblem';
import {
  HIZB_STARTS,
  JUZ_STARTS,
  SURAHS,
  TOTAL_PAGES,
  getSurahByNumber,
  getSurahTypeLabel,
} from '@/utils/quranData';
import {
  clampPageNumber,
  cleanSurahName,
  fetchSurahList,
  normalizeArabicText,
  parseArabicOrLatinNumber,
  searchQuranVerses,
  toArabicDigits,
} from '@/utils/quranApi';
import { useQuranStore } from '@/hooks/useQuranStore';
import { useQuranAudio } from '@/hooks/useQuranAudio';
import { useReciterStore } from '@/hooks/useReciterStore';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useDialog } from '@/hooks/useDialog';
import { RECITER_NAMES } from '@/utils/ttsService';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useScreenRouter } from '@/hooks/useScreenRouter';
import { useTheme } from '@/theme/useTheme';
import { hapticService } from '@/utils/hapticService';

type QuranViewTab = 'surah' | 'juz' | 'page' | 'hizb';
type SurahFilter = 'all' | 'Meccan' | 'Medinan' | 'favorites';

interface QuranPageProps {
  onOpenReader: (params: {
    surahNumber?: number;
    pageNumber?: number;
    ayahNumber?: number;
  }) => void;
}

function SurahNumberEmblem({
  number,
  accent,
  bg,
}: {
  number: number;
  accent: string;
  bg: string;
}) {
  return <IslamicStarEmblem number={number} accent={accent} bg={bg} size={38} variant="number" />;
}

export function QuranPage({ onOpenReader }: QuranPageProps) {
  const { t } = useLanguageStore();
  const theme = useTheme();
  const isGolden = theme.isGolden;
  const { settings } = useTasbihStore();
  const { showToast } = useDialog();

  const {
    lastRead,
    bookmarks,
    favoriteSurahs,
    removeBookmark,
    toggleFavoriteSurah,
    isFavoriteSurah,
  } = useQuranStore();
  const {
    currentSurah,
    isPlaying,
    isLoading,
    audioError,
    playSurah,
    togglePlayPause,
    clearError,
  } = useQuranAudio();
  const { selectedReciter, setReciter, availableReciters } = useReciterStore();

  useEffect(() => {
    if (audioError) {
      showToast(
        t('audioNetworkError') || 'تعذر تحميل التلاوة، تأكد من اتصالك بالإنترنت',
        'error'
      );
      clearError();
    }
  }, [audioError, clearError, showToast, t]);

  const { activeTab: routerTab, routeParams, clearRouteParams } = useScreenRouter();
  const [activeTab, setActiveTab] = useState<QuranViewTab>('surah');
  const [surahFilter, setSurahFilter] = useState<SurahFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedVerseQuery, setDebouncedVerseQuery] = useState('');
  const [pageJumpInput, setPageJumpInput] = useState('');
  const [pageRangeStart, setPageRangeStart] = useState(1);
  const [showReciterModal, setShowReciterModal] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (routerTab !== 'quran') return;
    const requestedTab = routeParams.tab;
    if (
      requestedTab === 'surah' ||
      requestedTab === 'juz' ||
      requestedTab === 'page' ||
      requestedTab === 'hizb'
    ) {
      setActiveTab(requestedTab);
      clearRouteParams();
    }
  }, [routerTab, routeParams.tab, clearRouteParams]);

  const { data: apiSurahs } = useQuery({
    queryKey: ['surahs-list'],
    queryFn: fetchSurahList,
    staleTime: 1000 * 60 * 60,
  });

  const surahs = useMemo(
    () => (apiSurahs && apiSurahs.length > 0 ? apiSurahs : SURAHS),
    [apiSurahs]
  );

  const surahNormIndex = useMemo(() => {
    const map = new Map<
      number,
      { normName: string; lowerEn: string; lowerTrans: string }
    >();
    for (const s of surahs) {
      map.set(s.number, {
        normName: normalizeArabicText(s.name),
        lowerEn: s.englishName.toLowerCase(),
        lowerTrans: s.englishTranslation.toLowerCase(),
      });
    }
    return map;
  }, [surahs]);

  const normSearch = useMemo(() => normalizeArabicText(searchQuery), [searchQuery]);
  const rawLowerSearch = useMemo(() => searchQuery.trim().toLowerCase(), [searchQuery]);
  const lastAutoJumpKeyRef = useRef<string>('');
  const activeTabRef = useRef<QuranViewTab>(activeTab);
  activeTabRef.current = activeTab;
  const surahFilterRef = useRef<SurahFilter>(surahFilter);
  surahFilterRef.current = surahFilter;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedVerseQuery(searchQuery.trim());
    }, 260);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Check if query targets a specific tab keyword (جزء / صفحة / حزب / مكية / مدنية / مفضلة)
  const searchIntent = useMemo(() => {
    const raw = searchQuery.trim();
    const norm = normSearch;
    const lower = rawLowerSearch;
    const numMatch = raw.match(/[\d٠-٩۰-۹]+/);
    const extractedNumber = numMatch ? parseArabicOrLatinNumber(numMatch[0]) : null;

    const isJuzKw = /^(ال)?(جزء|اجزاء)(\s+[\d٠-٩۰-۹]+)?$/u.test(norm) || /^juz(\s+\d+)?$/.test(lower);
    const isPageKw = /^(ال)?(صفحه|صفحات)(\s+[\d٠-٩۰-۹]+)?$/u.test(norm) || /^pages?(\s+\d+)?$/.test(lower);
    const isHizbKw = /^(ال)?(حزب|احزاب)(\s+[\d٠-٩۰-۹]+)?$/u.test(norm) || /^hizb(\s+\d+)?$/.test(lower);
    const isSurahTabKw = /^(ال)?(سور|سوره|الكل)$/u.test(norm) || /^(all|surahs?)$/.test(lower);
    const isMeccanKw = /^(مكيه|مكي|meccan)$/.test(norm) || lower === 'meccan';
    const isMedinanKw = /^(مدنيه|مدني|medinan)$/.test(norm) || lower === 'medinan';
    const isFavKw = /^(ال)?(مفضله|مفضلات)$/.test(norm) || lower === 'favorites';

    return {
      extractedNumber,
      isJuzKw,
      isPageKw,
      isHizbKw,
      isSurahTabKw,
      isMeccanKw,
      isMedinanKw,
      isFavKw,
      isPureTabKeyword:
        isJuzKw || isPageKw || isHizbKw || isSurahTabKw || isMeccanKw || isMedinanKw || isFavKw,
    };
  }, [searchQuery, normSearch, rawLowerSearch]);

  const debouncedNormSearch = useMemo(
    () => normalizeArabicText(debouncedVerseQuery),
    [debouncedVerseQuery]
  );

  const { data: verseSearchHits = [], isFetching: isSearchingVerses } = useQuery({
    queryKey: ['quran-verse-search', debouncedNormSearch],
    queryFn: () => searchQuranVerses(debouncedVerseQuery, 15),
    enabled:
      activeTab === 'surah' &&
      debouncedNormSearch.length >= 3 &&
      !searchIntent.isPureTabKeyword,
    staleTime: 1000 * 60 * 30,
  });

  const matchingAllSurahs = useMemo(() => {
    const rawQ = searchQuery.trim();
    const normQ = normSearch;
    const latinQ = rawLowerSearch;
    const numQ = parseArabicOrLatinNumber(rawQ);
    if (!rawQ || searchIntent.isPureTabKeyword) return surahs;

    return surahs.filter((s) => {
      const idx = surahNormIndex.get(s.number);
      return (
        (idx ? idx.normName.includes(normQ) : false) ||
        (idx ? idx.lowerEn.includes(latinQ) : false) ||
        (idx ? idx.lowerTrans.includes(latinQ) : false) ||
        (numQ !== null && s.number === numQ)
      );
    });
  }, [surahs, surahNormIndex, searchQuery, normSearch, rawLowerSearch, searchIntent.isPureTabKeyword]);

  const filteredSurahs = useMemo(() => {
    return matchingAllSurahs.filter((s) => {
      if (surahFilter === 'Meccan' && s.revelationType !== 'Meccan') return false;
      if (surahFilter === 'Medinan' && s.revelationType !== 'Medinan') return false;
      if (surahFilter === 'favorites' && !favoriteSurahs.includes(s.number)) {
        return false;
      }
      return true;
    });
  }, [matchingAllSurahs, surahFilter, favoriteSurahs]);

  const filteredJuz = useMemo(() => {
    const rawQ = searchQuery.trim();
    if (!rawQ) return JUZ_STARTS;
    if (searchIntent.isJuzKw) {
      if (searchIntent.extractedNumber !== null) {
        return JUZ_STARTS.filter((j) => j.number === searchIntent.extractedNumber);
      }
      return JUZ_STARTS;
    }
    const numQ = parseArabicOrLatinNumber(rawQ);
    return JUZ_STARTS.filter((j) => {
      const surah = getSurahByNumber(j.startSurah);
      const surahNorm = surah ? normalizeArabicText(surah.name) : '';
      return (
        (numQ !== null && j.number === numQ) ||
        (normSearch.length > 0 && surahNorm.includes(normSearch))
      );
    });
  }, [searchQuery, searchIntent, normSearch]);

  const filteredHizb = useMemo(() => {
    const rawQ = searchQuery.trim();
    if (!rawQ) return HIZB_STARTS;
    if (searchIntent.isHizbKw) {
      if (searchIntent.extractedNumber !== null) {
        return HIZB_STARTS.filter((h) => h.number === searchIntent.extractedNumber);
      }
      return HIZB_STARTS;
    }
    const numQ = parseArabicOrLatinNumber(rawQ);
    return HIZB_STARTS.filter((h) => {
      const surah = getSurahByNumber(h.startSurah);
      const surahNorm = surah ? normalizeArabicText(surah.name) : '';
      return (
        (numQ !== null && h.number === numQ) ||
        (normSearch.length > 0 && surahNorm.includes(normSearch))
      );
    });
  }, [searchQuery, searchIntent, normSearch]);

  const filteredPages = useMemo(() => {
    const rawQ = searchQuery.trim();
    if (!rawQ) {
      const end = Math.min(TOTAL_PAGES, pageRangeStart + 99);
      return Array.from({ length: end - pageRangeStart + 1 }, (_, idx) => pageRangeStart + idx);
    }
    if (searchIntent.isPageKw) {
      if (searchIntent.extractedNumber !== null) {
        return searchIntent.extractedNumber >= 1 && searchIntent.extractedNumber <= TOTAL_PAGES
          ? [searchIntent.extractedNumber]
          : [];
      }
      const end = Math.min(TOTAL_PAGES, pageRangeStart + 99);
      return Array.from({ length: end - pageRangeStart + 1 }, (_, idx) => pageRangeStart + idx);
    }
    const allPages = Array.from({ length: TOTAL_PAGES }, (_, idx) => idx + 1);
    const numQ = parseArabicOrLatinNumber(rawQ);
    if (numQ !== null) {
      return allPages.filter((p) => p === numQ || String(p).startsWith(String(numQ)));
    }
    return [];
  }, [searchQuery, searchIntent, pageRangeStart]);

  // Automatic instant navigation across Quran tabs & filters while typing
  useEffect(() => {
    const key = `${normSearch}|${rawLowerSearch}`;
    if (!normSearch && !rawLowerSearch) {
      lastAutoJumpKeyRef.current = '';
      return;
    }
    if (normSearch.length < 2 && rawLowerSearch.length < 2) {
      return;
    }
    if (lastAutoJumpKeyRef.current === key) {
      return;
    }
    lastAutoJumpKeyRef.current = key;

    if (searchIntent.isJuzKw) {
      setActiveTab('juz');
      return;
    }
    if (searchIntent.isPageKw) {
      setActiveTab('page');
      if (searchIntent.extractedNumber !== null) {
        setPageJumpInput(String(searchIntent.extractedNumber));
      }
      return;
    }
    if (searchIntent.isHizbKw) {
      setActiveTab('hizb');
      return;
    }
    if (searchIntent.isMeccanKw) {
      setActiveTab('surah');
      setSurahFilter('Meccan');
      return;
    }
    if (searchIntent.isMedinanKw) {
      setActiveTab('surah');
      setSurahFilter('Medinan');
      return;
    }
    if (searchIntent.isFavKw) {
      setActiveTab('surah');
      setSurahFilter('favorites');
      return;
    }
    if (searchIntent.isSurahTabKw) {
      setActiveTab('surah');
      setSurahFilter('all');
      return;
    }

    // Auto-switch to Surah tab if user searches Surah name or text while on another tab
    const isNumericOnly = parseArabicOrLatinNumber(searchQuery.trim()) !== null;
    if (!isNumericOnly && activeTabRef.current !== 'surah') {
      setActiveTab('surah');
    }

    // If current Surah filter hides a valid match, reset filter cleanly to 'all'
    if (
      activeTabRef.current === 'surah' &&
      surahFilterRef.current !== 'all' &&
      matchingAllSurahs.length > 0 &&
      filteredSurahs.length === 0
    ) {
      setSurahFilter('all');
    }
  }, [
    normSearch,
    rawLowerSearch,
    searchIntent,
    searchQuery,
    matchingAllSurahs.length,
    filteredSurahs.length,
  ]);

  const goldFill = isGolden ? '#F5C451' : '#D4A853';
  const goldInk = isGolden ? '#0B0A07' : '#173B2D';

  const triggerTouch = () => {
    if (settings.vibration) {
      hapticService.trigger('select');
    }
  };

  const handlePageJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseArabicOrLatinNumber(pageJumpInput);
    if (parsed === null || parsed < 1) return;
    triggerTouch();
    onOpenReader({ pageNumber: clampPageNumber(parsed) });
  };

  const handleQuickSearchJump = () => {
    triggerTouch();
    window.setTimeout(() => {
      searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      searchInputRef.current?.focus();
    }, 50);
  };

  const handleOpenTopSearchMatch = () => {
    if (activeTab === 'juz' && filteredJuz.length > 0) {
      triggerTouch();
      onOpenReader({
        surahNumber: filteredJuz[0].startSurah,
        ayahNumber: filteredJuz[0].startAyah,
      });
      return;
    }
    if (activeTab === 'hizb' && filteredHizb.length > 0) {
      triggerTouch();
      onOpenReader({
        surahNumber: filteredHizb[0].startSurah,
        ayahNumber: filteredHizb[0].startAyah,
      });
      return;
    }
    if (activeTab === 'page' && filteredPages.length > 0) {
      triggerTouch();
      onOpenReader({ pageNumber: filteredPages[0] });
      return;
    }
    if (filteredSurahs.length === 1) {
      triggerTouch();
      onOpenReader({ surahNumber: filteredSurahs[0].number });
      return;
    }
    if (verseSearchHits.length > 0) {
      triggerTouch();
      onOpenReader({
        surahNumber: verseSearchHits[0].surahNumber,
        ayahNumber: verseSearchHits[0].numberInSurah,
      });
      return;
    }
    if (filteredSurahs.length > 0 && normSearch.length > 0) {
      triggerTouch();
      onOpenReader({ surahNumber: filteredSurahs[0].number });
    }
  };

  return (
    <div className={`flex-1 flex flex-col ${currentSurah ? 'pb-34' : 'pb-24'}`}>
      <UnifiedHeader
        title={t('quranKareem') || 'القرآن الكريم'}
        subtitle={t('quranDescription') || 'قراءة واستماع بتلاوات خاشعة'}
        leftAction={
          <button
            type="button"
            onClick={handleQuickSearchJump}
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-95 cursor-pointer border"
            style={
              searchQuery.trim().length > 0
                ? {
                    backgroundColor: goldFill,
                    color: goldInk,
                    borderColor: goldFill,
                  }
                : {
                    backgroundColor: isGolden
                      ? 'rgba(245, 196, 81, 0.14)'
                      : theme.isDarkLike
                        ? 'rgba(255,255,255,0.06)'
                        : 'rgba(27,67,50,0.06)',
                    color: isGolden || theme.isDarkLike ? '#F5C451' : '#1B4332',
                    borderColor: isGolden ? 'rgba(245, 196, 81, 0.45)' : theme.border,
                  }
            }
            aria-label="البحث السريع في القرآن الكريم"
            title="البحث في السور والآيات"
          >
            <Search size={16} strokeWidth={2.2} />
          </button>
        }
        rightAction={
          <button
            type="button"
            onClick={() => {
              triggerTouch();
              setShowReciterModal(true);
            }}
            className="min-h-[36px] flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0 transition-transform active:scale-95"
            style={{ backgroundColor: goldFill, color: goldInk }}
          >
            <Headphones size={13} strokeWidth={2.2} />
            <span className="max-w-[88px] truncate">{RECITER_NAMES[selectedReciter]}</span>
          </button>
        }
      />

      <main className="w-full max-w-5xl mx-auto px-3 sm:px-6 flex-1 flex flex-col gap-3">
        {/* Dominant Focal Anchor: Continue Reading or Featured Opening */}
        {lastRead ? (
          <button
            type="button"
            onClick={() => {
              triggerTouch();
              onOpenReader({
                surahNumber: lastRead.surahNumber,
                ayahNumber: lastRead.ayahNumber,
              });
            }}
            className="relative overflow-hidden w-full rounded-2xl p-3.5 sm:p-4 border text-start flex items-center justify-between gap-2.5 transition-transform duration-150 active:scale-[0.99] cursor-pointer surface-hero"
            style={{
              background: isGolden
                ? 'linear-gradient(135deg, #262012 0%, #0B0A07 100%)'
                : 'linear-gradient(135deg, #1B4332 0%, #102B20 100%)',
              borderColor: isGolden ? 'rgba(245, 196, 81, 0.4)' : 'rgba(212, 168, 83, 0.35)',
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-5 -end-3 opacity-10"
            >
              <IslamicStarEmblem accent="#F5C451" size={92} variant="ornament" />
            </div>
            <div className="relative z-10" style={{ color: isGolden ? '#FFF7DF' : '#FFFFFF' }}>
              <p
                className="text-[11px] font-bold mb-0.5"
                style={{ color: isGolden ? '#F5C451' : '#D4A853' }}
              >
                {t('lastRead') || 'آخر قراءة'} · {RECITER_NAMES[selectedReciter]}
              </p>
              <p className="font-quran text-xl sm:text-2xl font-bold leading-snug heading-balance">
                {t('surah')}{' '}
                {cleanSurahName(lastRead.surahName, lastRead.surahNumber)}
              </p>
              <p
                className="text-[11px] mt-0.5 tabular-nums"
                style={{ color: isGolden ? '#FFD166' : '#DCEBE4' }}
              >
                {t('ayah') || 'الآية'} {toArabicDigits(lastRead.ayahNumber)}
              </p>
            </div>
            <div
              className="relative z-10 min-h-[36px] px-3 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              style={{ backgroundColor: goldFill, color: goldInk }}
            >
              <BookOpenCheck size={15} strokeWidth={2.2} />
              <span>{t('backToReading') || 'متابعة القراءة'}</span>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              triggerTouch();
              onOpenReader({ surahNumber: 1, ayahNumber: 1 });
            }}
            className="relative overflow-hidden w-full rounded-2xl p-3.5 sm:p-4 border text-start flex items-center justify-between gap-3 transition-transform duration-150 active:scale-[0.99] cursor-pointer surface-hero"
            style={{
              background: isGolden
                ? 'linear-gradient(135deg, #262012 0%, #0B0A07 100%)'
                : 'linear-gradient(135deg, #1B4332 0%, #102B20 100%)',
              borderColor: isGolden ? 'rgba(245, 196, 81, 0.4)' : 'rgba(212, 168, 83, 0.35)',
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-5 -end-3 opacity-10"
            >
              <IslamicStarEmblem accent="#F5C451" size={92} variant="ornament" />
            </div>
            <div className="relative z-10" style={{ color: isGolden ? '#FFF7DF' : '#FFFFFF' }}>
              <p
                className="text-[11px] font-bold mb-0.5"
                style={{ color: isGolden ? '#F5C451' : '#D4A853' }}
              >
                المصحف الشريف · ١١٤ سورة · ٦٠٤ صفحات
              </p>
              <p className="font-quran text-xl sm:text-2xl font-bold leading-snug heading-balance">
                ابدأ تلاوتك بسورة الفاتحة
              </p>
              <p
                className="text-[11px] mt-0.5"
                style={{ color: isGolden ? '#FFD166' : '#DCEBE4' }}
              >
                قراءة بالرسم العثماني مع التفسير الميسّر والاستماع الصوتي
              </p>
            </div>
            <div
              className="relative z-10 min-h-[36px] px-3 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              style={{ backgroundColor: goldFill, color: goldInk }}
            >
              <BookOpen size={15} strokeWidth={2.2} />
              <span>ابدأ القراءة</span>
            </div>
          </button>
        )}

        {/* Saved Ayah Bookmarks Strip */}
        {bookmarks.length > 0 && (
          <section aria-label="العلامات المرجعية">
            <div className="flex items-center justify-between mb-1.5 px-1">
              <h2 className="text-[11px] font-extrabold flex items-center gap-1.5" style={{ color: theme.accent }}>
                <Bookmark size={13} strokeWidth={2.2} fill={theme.accent} />
                <span>العلامات المرجعية ({toArabicDigits(bookmarks.length)})</span>
              </h2>
            </div>
            <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-1">
              {bookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="surface-card rounded-xl border p-2.5 flex items-center gap-2 shrink-0 max-w-[220px]"
                  style={{
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      triggerTouch();
                      onOpenReader({
                        surahNumber: bm.surahNumber,
                        ayahNumber: bm.ayahNumber,
                      });
                    }}
                    className="text-start min-w-0 flex-1 cursor-pointer"
                  >
                    <p
                      className="text-xs font-extrabold truncate"
                      style={{ color: theme.accent }}
                    >
                      سورة {cleanSurahName(bm.surahName, bm.surahNumber)} · آية{' '}
                      {toArabicDigits(bm.ayahNumber)}
                    </p>
                    <p
                      className="font-quran text-sm truncate mt-0.5"
                      style={{ color: theme.text }}
                    >
                      {bm.snippet}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerTouch();
                      removeBookmark(bm.id);
                    }}
                    className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer shrink-0"
                    style={{ color: theme.textSecondary }}
                    aria-label="إزالة العلامة المرجعية"
                  >
                    <X size={15} strokeWidth={2.1} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 4 Navigation Tabs */}
        <div
          className="surface-card grid grid-cols-4 gap-1 p-1 rounded-2xl border"
          style={{ backgroundColor: theme.card, borderColor: theme.border }}
        >
          {(
            [
              { id: 'surah', label: t('surahTab') || 'السور', Icon: BookOpenText },
              { id: 'juz', label: t('juzTab') || 'الأجزاء', Icon: Layers },
              { id: 'page', label: t('pageTab') || 'الصفحات', Icon: FileText },
              { id: 'hizb', label: t('hizbTab') || 'الأحزاب', Icon: LayoutGrid },
            ] as { id: QuranViewTab; label: string; Icon: typeof BookOpenText }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            const TabIcon = tab.Icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  triggerTouch();
                  setActiveTab(tab.id);
                }}
                className="min-h-[36px] py-1.5 px-1 rounded-xl text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center gap-1"
                style={
                  active
                    ? { backgroundColor: goldFill, color: goldInk }
                    : { color: theme.textSecondary }
                }
              >
                <TabIcon size={14} strokeWidth={active ? 2.3 : 1.9} className="shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Unified Search Toolbar (always visible across tabs for instant jump) */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1">
            <button
              type="button"
              onClick={() => {
                if (searchQuery.trim().length > 0) {
                  handleOpenTopSearchMatch();
                } else {
                  searchInputRef.current?.focus();
                }
              }}
              className="absolute top-1/2 -translate-y-1/2 start-1.5 w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
              style={{ color: isGolden ? theme.accent : theme.textSecondary }}
              aria-label="تنفيذ البحث أو الانتقال للنتيجة"
            >
              <Search size={15} strokeWidth={2.1} />
            </button>
            <input
              ref={searchInputRef}
              type="text"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleOpenTopSearchMatch();
                }
              }}
              placeholder="ابحث بسورة، آية، جزء، صفحة، أو حزب..."
              className="w-full min-h-[36px] ps-9 pe-9 py-1.5 rounded-xl border text-xs focus:outline-none"
              style={{
                backgroundColor: theme.card,
                borderColor: searchQuery ? theme.accent : theme.border,
                color: theme.text,
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                className="absolute top-1/2 -translate-y-1/2 end-1.5 w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
                style={{ color: theme.textSecondary }}
                aria-label="مسح البحث"
              >
                <X size={14} strokeWidth={2.2} />
              </button>
            )}
          </div>

          {activeTab === 'surah' && (
            <div
              className="flex items-center gap-1 p-1 rounded-xl border shrink-0 overflow-x-auto no-scrollbar"
              style={{ backgroundColor: theme.card, borderColor: theme.border }}
            >
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'Meccan', label: 'مكية' },
                  { id: 'Medinan', label: 'مدنية' },
                  {
                    id: 'favorites',
                    label:
                      favoriteSurahs.length > 0
                        ? `المفضلة (${toArabicDigits(favoriteSurahs.length)})`
                        : 'المفضلة',
                  },
                ] as { id: SurahFilter; label: string }[]
              ).map((f) => {
                const active = surahFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      triggerTouch();
                      setSurahFilter(f.id);
                    }}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1"
                    style={
                      active
                        ? { backgroundColor: goldFill, color: goldInk }
                        : { color: theme.textSecondary }
                    }
                  >
                    {f.id === 'favorites' && (
                      <Heart
                        size={13}
                        strokeWidth={2.2}
                        fill={
                          active
                            ? goldInk
                            : favoriteSurahs.length > 0
                              ? '#E05263'
                              : 'none'
                        }
                        color={
                          active
                            ? goldInk
                            : favoriteSurahs.length > 0
                              ? '#E05263'
                              : 'currentColor'
                        }
                      />
                    )}
                    <span>{f.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Content List by Tab */}
        {activeTab === 'surah' && (
          <>
            {filteredSurahs.length === 0 && verseSearchHits.length === 0 && !isSearchingVerses ? (
              <div
                className="rounded-2xl p-8 border text-center"
                style={{ backgroundColor: theme.card, borderColor: theme.border }}
              >
                <p className="text-lg font-extrabold mb-1" style={{ color: theme.text }}>
                  {searchQuery.trim().length > 0
                    ? 'لا يوجد'
                    : surahFilter === 'favorites'
                      ? 'لم تقم بإضافة سور إلى المفضلة بعد'
                      : 'لا توجد سورة أو آية مطابقة لبحثك'}
                </p>
                <p className="text-xs mb-4" style={{ color: theme.textSecondary }}>
                  {searchQuery.trim().length > 0
                    ? `لا توجد سورة أو آية مطابقة لـ «${searchQuery.trim()}»`
                    : surahFilter === 'favorites'
                      ? 'اضغط على أيقونة القلب بجانب أي سورة لحفظها هنا'
                      : 'ابحث باسم السورة أو رقمها (١ - ١١٤) أو بجزء من نص آية'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSurahFilter('all');
                  }}
                  className="min-h-[44px] px-5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                  style={{ backgroundColor: goldFill, color: goldInk }}
                >
                  {searchQuery.trim().length > 0 ? 'مسح البحث' : 'عرض جميع السور'}
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                {filteredSurahs.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredSurahs.map((surah) => {
                  const isThisPlaying = currentSurah === surah.number && isPlaying;
                  const isThisLoading = currentSurah === surah.number && isLoading;
                  const isFav = isFavoriteSurah(surah.number);

                  return (
                    <div
                      key={surah.number}
                      className="cv-row surface-card rounded-2xl p-2.5 border flex items-center justify-between gap-2 transition-colors"
                      style={{
                        backgroundColor: theme.card,
                        borderColor:
                          currentSurah === surah.number ? theme.accent : theme.border,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          triggerTouch();
                          onOpenReader({ surahNumber: surah.number });
                        }}
                        className="flex items-center gap-2.5 flex-1 min-w-0 text-start cursor-pointer min-h-[40px]"
                      >
                        <SurahNumberEmblem
                          number={surah.number}
                          accent={theme.accent}
                          bg={theme.primaryLight}
                        />

                        <div className="min-w-0 flex-1">
                          <h3
                            className="font-quran text-base font-bold truncate"
                            style={{ color: theme.text }}
                          >
                            سورة {surah.name}
                          </h3>
                          <p
                            className="text-[11px] truncate tabular-nums"
                            style={{ color: theme.textSecondary }}
                          >
                            {getSurahTypeLabel(surah.revelationType)} ·{' '}
                            {toArabicDigits(surah.numberOfAyahs)}{' '}
                            {t('ayahs') || 'آية'} · {surah.englishName}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            triggerTouch();
                            toggleFavoriteSurah(surah.number);
                          }}
                          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-rose-500/10 active:scale-90 transition-all cursor-pointer"
                          style={{
                            color: isFav ? '#E05263' : theme.textSecondary,
                          }}
                          aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                        >
                          <Heart
                            size={15}
                            strokeWidth={2}
                            fill={isFav ? '#E05263' : 'none'}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            triggerTouch();
                            if (currentSurah === surah.number) {
                              togglePlayPause();
                            } else {
                              playSurah(surah.number, selectedReciter);
                            }
                          }}
                          className="w-8 h-8 rounded-lg flex items-center justify-center active:scale-90 transition-all cursor-pointer border"
                          style={{
                            backgroundColor: isThisPlaying ? goldFill : theme.cardElevated,
                            color: isThisPlaying ? goldInk : theme.accent,
                            borderColor: isThisPlaying ? goldFill : theme.border,
                          }}
                          aria-label={
                            isThisPlaying ? 'إيقاف مؤقت' : `تشغيل سورة ${surah.name}`
                          }
                        >
                          {isThisLoading ? (
                            <Loader2 size={15} strokeWidth={2.2} className="animate-spin" />
                          ) : isThisPlaying ? (
                            <Pause size={15} fill="currentColor" strokeWidth={1.8} />
                          ) : (
                            <Play size={15} fill="currentColor" strokeWidth={1.8} className="ms-0.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
                </div>
                )}

                {normSearch.length >= 3 && (verseSearchHits.length > 0 || isSearchingVerses) && (
                  <section aria-label="نتائج البحث في الآيات" className="flex flex-col gap-2.5">
                    <h2
                      className="text-xs font-extrabold px-1 flex items-center gap-1.5"
                      style={{ color: theme.accent }}
                    >
                      <BookOpenText size={14} strokeWidth={2.2} />
                      <span>نتائج في الآيات القرآنية</span>
                      {isSearchingVerses ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <span className="tabular-nums">({toArabicDigits(verseSearchHits.length)})</span>
                      )}
                    </h2>
                    <div className="flex flex-col gap-2">
                      {verseSearchHits.map((hit) => (
                        <button
                          key={`${hit.surahNumber}-${hit.numberInSurah}`}
                          type="button"
                          onClick={() => {
                            triggerTouch();
                            onOpenReader({
                              surahNumber: hit.surahNumber,
                              ayahNumber: hit.numberInSurah,
                            });
                          }}
                          className="rounded-2xl p-4 border text-start transition-colors cursor-pointer"
                          style={{
                            backgroundColor: theme.card,
                            borderColor: theme.border,
                          }}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span
                              className="text-xs font-extrabold tabular-nums"
                              style={{ color: theme.accent }}
                            >
                              سورة {hit.surahName} · آية {toArabicDigits(hit.numberInSurah)}
                            </span>
                            <span
                              className="text-[11px] font-bold tabular-nums flex items-center gap-1"
                              style={{ color: theme.textSecondary }}
                            >
                              <span>صفحة {toArabicDigits(hit.page)}</span>
                              <ArrowUpLeft size={13} strokeWidth={2.2} style={{ color: theme.accent }} />
                            </span>
                          </div>
                          <p
                            className="font-quran text-lg leading-loose line-clamp-2"
                            dir="rtl"
                            style={{ color: theme.text }}
                          >
                            {hit.arabicText}
                          </p>
                        </button>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </>
        )}

        {activeTab === 'juz' && (
          filteredJuz.length === 0 ? (
            <div
              className="rounded-2xl p-8 border text-center"
              style={{ backgroundColor: theme.card, borderColor: theme.border }}
            >
              <p className="text-lg font-extrabold mb-1" style={{ color: theme.text }}>
                لا يوجد
              </p>
              <p className="text-xs mb-4" style={{ color: theme.textSecondary }}>
                لا يوجد جزء مطابق لـ «{searchQuery.trim()}» (الأجزاء ١ - ٣٠)
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="min-h-[44px] px-5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                style={{ backgroundColor: goldFill, color: goldInk }}
              >
                مسح البحث
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {filteredJuz.map((juz) => {
                const surah = getSurahByNumber(juz.startSurah);
                return (
                  <button
                    key={juz.number}
                    type="button"
                    onClick={() => {
                      triggerTouch();
                      onOpenReader({
                        surahNumber: juz.startSurah,
                        ayahNumber: juz.startAyah,
                      });
                    }}
                    className="min-h-[62px] rounded-xl p-2.5 border text-start transition-colors cursor-pointer"
                    style={{
                      backgroundColor: theme.card,
                      borderColor:
                        searchQuery.trim().length > 0 && filteredJuz.length === 1
                          ? theme.accent
                          : theme.border,
                    }}
                  >
                    <p
                      className="text-xs font-extrabold mb-0.5 tabular-nums"
                      style={{ color: theme.accent }}
                    >
                      {t('juzNumber') || 'الجزء'} {toArabicDigits(juz.number)}
                    </p>
                    <p
                      className="text-[11px] font-bold truncate tabular-nums"
                      style={{ color: theme.text }}
                    >
                      {surah?.name ?? ''} · آية {toArabicDigits(juz.startAyah)}
                    </p>
                  </button>
                );
              })}
            </div>
          )
        )}

        {activeTab === 'hizb' && (
          filteredHizb.length === 0 ? (
            <div
              className="rounded-2xl p-6 border text-center"
              style={{ backgroundColor: theme.card, borderColor: theme.border }}
            >
              <p className="text-base font-extrabold mb-1" style={{ color: theme.text }}>
                لا يوجد
              </p>
              <p className="text-xs mb-3" style={{ color: theme.textSecondary }}>
                لا يوجد حزب مطابق لـ «{searchQuery.trim()}» (الأحزاب ١ - ٦٠)
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="min-h-[36px] px-4 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                style={{ backgroundColor: goldFill, color: goldInk }}
              >
                مسح البحث
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {filteredHizb.map((hizb) => {
                const surah = getSurahByNumber(hizb.startSurah);
                return (
                  <button
                    key={hizb.number}
                    type="button"
                    onClick={() => {
                      triggerTouch();
                      onOpenReader({
                        surahNumber: hizb.startSurah,
                        ayahNumber: hizb.startAyah,
                      });
                    }}
                    className="min-h-[62px] rounded-xl p-2.5 border text-start transition-colors cursor-pointer"
                    style={{
                      backgroundColor: theme.card,
                      borderColor:
                        searchQuery.trim().length > 0 && filteredHizb.length === 1
                          ? theme.accent
                          : theme.border,
                    }}
                  >
                    <p
                      className="text-xs font-extrabold mb-0.5 tabular-nums"
                      style={{ color: theme.accent }}
                    >
                      {t('hizbNumber') || 'الحزب'} {toArabicDigits(hizb.number)}
                    </p>
                    <p
                      className="text-[11px] font-bold truncate tabular-nums"
                      style={{ color: theme.text }}
                    >
                      {surah?.name ?? ''} · آية {toArabicDigits(hizb.startAyah)}
                    </p>
                  </button>
                );
              })}
            </div>
          )
        )}

        {activeTab === 'page' && (
          <div className="flex flex-col gap-2.5">
            <form
              onSubmit={handlePageJumpSubmit}
              className="rounded-xl p-2.5 border flex items-center gap-2"
              style={{ backgroundColor: theme.card, borderColor: theme.border }}
            >
              <input
                type="text"
                inputMode="numeric"
                value={pageJumpInput}
                onChange={(e) => setPageJumpInput(e.target.value)}
                placeholder={`انتقل لصفحة (١ - ${toArabicDigits(TOTAL_PAGES)})`}
                className="flex-1 min-h-[36px] px-3 py-1.5 rounded-xl border text-xs tabular-nums focus:outline-none"
                style={{
                  backgroundColor: theme.cardElevated,
                  borderColor: theme.border,
                  color: theme.text,
                }}
              />
              <button
                type="submit"
                className="min-h-[36px] px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1"
                style={{ backgroundColor: goldFill, color: goldInk }}
              >
                <ArrowUpLeft size={14} strokeWidth={2.2} />
                <span>فتح الصفحة</span>
              </button>
            </form>

            {(!searchQuery.trim() || searchIntent.isPageKw) && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                {[1, 101, 201, 301, 401, 501].map((start) => {
                  const end = Math.min(TOTAL_PAGES, start + 99);
                  const active = pageRangeStart === start;
                  return (
                    <button
                      key={start}
                      type="button"
                      onClick={() => {
                        triggerTouch();
                        setPageRangeStart(start);
                      }}
                      className="shrink-0 min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-extrabold tabular-nums transition-colors cursor-pointer whitespace-nowrap"
                      style={
                        active
                          ? { backgroundColor: goldFill, color: goldInk, borderColor: goldFill }
                          : {
                              backgroundColor: theme.card,
                              borderColor: theme.border,
                              color: theme.textSecondary,
                            }
                      }
                    >
                      {toArabicDigits(start)} - {toArabicDigits(end)}
                    </button>
                  );
                })}
              </div>
            )}

            {filteredPages.length === 0 ? (
              <div
                className="rounded-2xl p-8 border text-center"
                style={{ backgroundColor: theme.card, borderColor: theme.border }}
              >
                <p className="text-lg font-extrabold mb-1" style={{ color: theme.text }}>
                  لا يوجد
                </p>
                <p className="text-xs mb-4" style={{ color: theme.textSecondary }}>
                  لا توجد صفحة مطابقة لـ «{searchQuery.trim()}» (الصفحات ١ - {toArabicDigits(TOTAL_PAGES)})
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="min-h-[44px] px-5 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                  style={{ backgroundColor: goldFill, color: goldInk }}
                >
                  مسح البحث
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-10 gap-2">
                {filteredPages.map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => {
                      triggerTouch();
                      onOpenReader({ pageNumber: pageNum });
                    }}
                    className="cv-tile min-h-[36px] py-1.5 rounded-xl border text-[11px] font-bold tabular-nums transition-colors cursor-pointer"
                    style={{
                      backgroundColor: theme.card,
                      borderColor:
                        searchQuery.trim().length > 0 && filteredPages.length === 1
                          ? theme.accent
                          : theme.border,
                      color: theme.text,
                    }}
                  >
                    {toArabicDigits(pageNum)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Reciter Modal */}
      {showReciterModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowReciterModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[310px] rounded-t-[20px] sm:rounded-[20px] p-3.5 shadow-2xl border"
            style={{
              backgroundColor: theme.card,
              borderColor: theme.border,
              color: theme.text,
            }}
          >
            <div className="w-8 h-1 rounded-full mx-auto mb-2.5 sm:hidden opacity-30 bg-current" />
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Headphones size={16} strokeWidth={2.2} style={{ color: theme.accent }} />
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
                      triggerTouch();
                      setReciter(rec.id);
                      if (currentSurah) {
                        playSurah(currentSurah, rec.id);
                      }
                      setShowReciterModal(false);
                    }}
                    className="w-full min-h-[40px] flex items-center justify-between px-3 py-2 rounded-xl border transition-colors cursor-pointer"
                    style={{
                      borderColor: active ? theme.accent : theme.border,
                      backgroundColor: active ? theme.primaryLight : theme.cardElevated,
                      fontWeight: active ? 700 : 500,
                    }}
                  >
                    <span className="text-sm">{rec.name}</span>
                    {active && (
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                        style={{ backgroundColor: goldFill, color: goldInk }}
                      >
                        <Check size={14} strokeWidth={2.8} />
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
