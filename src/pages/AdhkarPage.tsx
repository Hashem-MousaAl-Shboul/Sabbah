import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpLeft,
  AudioLines,
  BedDouble,
  CircleDot,
  Clock,
  Copy,
  Heart,
  Loader2,
  Moon,
  Play,
  RotateCcw,
  Search,
  Share2,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  Star,
  Sun,
  Sunrise,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { UnifiedHeader } from '@/components/UnifiedHeader';
import { PolygonCounter } from '@/components/PolygonCounter';
import { ADHKAR_LIST, DHIKR_CATEGORIES } from '@/constants/dhikr';
import { useAdhkarCountsStore } from '@/hooks/useAdhkarCountsStore';
import { useFavoritesStore } from '@/hooks/useFavoritesStore';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useScreenRouter } from '@/hooks/useScreenRouter';
import { useDialog } from '@/hooks/useDialog';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useTheme } from '@/theme/useTheme';
import { copyToClipboard, shareText } from '@/utils/globalUtils';
import { hapticService } from '@/utils/hapticService';
import { soundService } from '@/utils/soundService';
import {
  adhkarAudioService,
  HISN_RECITER_NAME_AR,
  SUDAIS_RECITER_NAME_AR,
  type AdhkarAudioState,
} from '@/utils/adhkarAudioService';
import { normalizeArabicText } from '@/utils/quranApi';

const CATEGORY_MAP = new Map(DHIKR_CATEGORIES.map((c) => [c.id, c]));

const ADHKAR_SEARCH_INDEX = new Map(
  ADHKAR_LIST.map((item) => {
    const cat = CATEGORY_MAP.get(item.category);
    return [
      item.id,
      {
        normText: normalizeArabicText(item.arabicText),
        normTitle: item.title ? normalizeArabicText(item.title) : '',
        normCat: cat ? normalizeArabicText(cat.nameArabic) : '',
        lowerCatId: item.category.toLowerCase(),
        lowerCatName: cat ? cat.name.toLowerCase() : '',
      },
    ] as const;
  })
);

function getCategoryIcon(iconName: string, color: string) {
  switch (iconName) {
    case 'sun':
      return <Sun size={15} strokeWidth={2.1} color={color} />;
    case 'sunrise':
      return <Sunrise size={15} strokeWidth={2.1} color={color} />;
    case 'moon':
      return <Moon size={15} strokeWidth={2.1} color={color} />;
    case 'bed':
      return <BedDouble size={15} strokeWidth={2.1} color={color} />;
    case 'clock':
      return <Clock size={15} strokeWidth={2.1} color={color} />;
    case 'heart':
      return <Heart size={15} strokeWidth={2.1} color={color} />;
    case 'star':
      return <Star size={15} strokeWidth={2.1} color={color} />;
    default:
      return <Sparkles size={15} strokeWidth={2.1} color={color} />;
  }
}

export function AdhkarPage() {
  const { t, currentLanguage, isRTL } = useLanguageStore();
  const { activeTab: routerTab, routeParams, clearRouteParams, navigateTo } = useScreenRouter();
  const { getCount, incrementAdhkarCount, decrementAdhkarCount, resetAdhkarCount } =
    useAdhkarCountsStore();
  const { favorites, isFavorite, toggleFavorite } = useFavoritesStore();
  const { showToast } = useDialog();
  const { settings, updateSettings, saveDhikrPreset } = useTasbihStore();
  const theme = useTheme();
  const isGolden = theme.isGolden;
  const isDarkLike = theme.isDarkLike;

  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    if (routerTab !== 'adhkar') return;
    if (routeParams.category) {
      setSelectedCategory(routeParams.category);
      clearRouteParams();
    }
  }, [routerTab, routeParams.category, clearRouteParams]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [audioState, setAudioState] = useState<AdhkarAudioState>(() =>
    adhkarAudioService.getState()
  );
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});
  const lastAutoJumpKeyRef = useRef<string>('');
  const selectedCategoryRef = useRef<string>(selectedCategory);
  selectedCategoryRef.current = selectedCategory;

  useEffect(() => {
    const unsub = adhkarAudioService.subscribe(setAudioState);
    return () => {
      unsub();
      adhkarAudioService.stop();
    };
  }, []);

  useEffect(() => {
    adhkarAudioService.setPlaybackSpeed(settings.ttsSpeed || 1);
  }, [settings.ttsSpeed]);

  useEffect(() => {
    if (!audioState.autoAdvance || !audioState.activeId) return;
    const cardEl = cardRefs.current[audioState.activeId];
    if (cardEl) {
      cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [audioState.autoAdvance, audioState.activeId]);

  const filterChips = useMemo(() => {
    const allChip = DHIKR_CATEGORIES[0];
    const favChip = {
      id: 'favorites',
      name: 'Favorites',
      nameArabic: t('favorites') || 'المفضلة',
      icon: 'star',
    };
    return [allChip, favChip, ...DHIKR_CATEGORIES.slice(1)];
  }, [t]);

  const normQuery = useMemo(() => normalizeArabicText(searchQuery), [searchQuery]);
  const strippedNormQuery = useMemo(
    () => normQuery.replace(/^(اذكار|ادعيه|دعاء|ذكر)\s+/u, '').trim(),
    [normQuery]
  );
  const rawLowerQuery = useMemo(() => searchQuery.trim().toLowerCase(), [searchQuery]);

  const matchesSearch = useMemo(() => {
    return (item: (typeof ADHKAR_LIST)[number]) => {
      if (!normQuery && !rawLowerQuery) return true;
      const indexed = ADHKAR_SEARCH_INDEX.get(item.id);
      if (!indexed) return false;
      return (
        indexed.normText.includes(normQuery) ||
        indexed.normTitle.includes(normQuery) ||
        (strippedNormQuery.length > 0 &&
          (indexed.normText.includes(strippedNormQuery) ||
            indexed.normTitle.includes(strippedNormQuery) ||
            indexed.normCat.includes(strippedNormQuery))) ||
        indexed.normCat.includes(normQuery) ||
        indexed.lowerCatId.includes(rawLowerQuery) ||
        indexed.lowerCatName.includes(rawLowerQuery)
      );
    };
  }, [normQuery, strippedNormQuery, rawLowerQuery]);

  const matchingCategoryChips = useMemo(() => {
    if (!normQuery && !rawLowerQuery) return [];
    const targetNorm = strippedNormQuery || normQuery;
    return filterChips.filter(
      (cat) =>
        normalizeArabicText(cat.nameArabic).includes(targetNorm) ||
        cat.name.toLowerCase().includes(rawLowerQuery)
    );
  }, [filterChips, normQuery, strippedNormQuery, rawLowerQuery]);

  const filteredAdhkar = useMemo(() => {
    let list = ADHKAR_LIST;
    if (selectedCategory === 'favorites') {
      list = list.filter((item) => favorites.includes(item.id));
    } else if (selectedCategory !== 'all') {
      list = list.filter((item) => item.category === selectedCategory);
    }

    if (normQuery || rawLowerQuery) {
      list = list.filter(matchesSearch);
    }
    return list;
  }, [selectedCategory, favorites, normQuery, rawLowerQuery, matchesSearch]);

  const crossCategoryMatches = useMemo(() => {
    if (selectedCategory === 'all' || (!normQuery && !rawLowerQuery)) return [];
    return ADHKAR_LIST.filter(
      (item) => item.category !== selectedCategory && matchesSearch(item)
    );
  }, [selectedCategory, normQuery, rawLowerQuery, matchesSearch]);

  // Automatic instant jump between category icons as soon as the user types in Search
  useEffect(() => {
    const queryKey = `${normQuery}|${rawLowerQuery}`;
    if (!normQuery && !rawLowerQuery) {
      lastAutoJumpKeyRef.current = '';
      setHighlightedId(null);
      return;
    }
    if (normQuery.length < 2 && rawLowerQuery.length < 2) {
      return;
    }
    if (lastAutoJumpKeyRef.current === queryKey) {
      return;
    }
    lastAutoJumpKeyRef.current = queryKey;

    // 1. Direct category name match (e.g. "النوم", "أذكار النوم", "المساء", "الصباح", "الاستيقاظ", "بعد الصلاة", "أدعية", "المفضلة", "الكل")
    if (matchingCategoryChips.length > 0) {
      const targetNorm = strippedNormQuery || normQuery;
      const exactMatch = matchingCategoryChips.find(
        (c) =>
          normalizeArabicText(c.nameArabic) === targetNorm ||
          c.name.toLowerCase() === rawLowerQuery
      );
      const targetCat = exactMatch ?? matchingCategoryChips[0];
      setSelectedCategory(targetCat.id);
      setHighlightedId(null);
      return;
    }

    // 2. Direct Dhikr content/title match -> switch immediately to that Dhikr's category icon
    const allMatches = ADHKAR_LIST.filter(matchesSearch);
    if (allMatches.length > 0) {
      const currentCat = selectedCategoryRef.current;
      if (currentCat === 'favorites') {
        const favMatch = allMatches.find((m) => favorites.includes(m.id));
        if (favMatch) {
          setHighlightedId(favMatch.id);
          return;
        }
      }
      if (currentCat !== 'all') {
        const inCurrent = allMatches.find((m) => m.category === currentCat);
        if (inCurrent) {
          setHighlightedId(inCurrent.id);
          return;
        }
      }
      setSelectedCategory(allMatches[0].category);
      setHighlightedId(allMatches[0].id);
    } else {
      setHighlightedId(null);
    }
  }, [
    normQuery,
    strippedNormQuery,
    rawLowerQuery,
    matchingCategoryChips,
    matchesSearch,
    favorites,
  ]);

  useEffect(() => {
    const chipEl = chipRefs.current[selectedCategory];
    if (chipEl) {
      chipEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [selectedCategory]);

  const getCategoryMeta = (catId: string) => {
    return DHIKR_CATEGORIES.find((c) => c.id === catId);
  };

  const getCategoryTitle = (catId: string) => {
    const found = getCategoryMeta(catId);
    if (!found) return catId;
    return currentLanguage === 'ar' || currentLanguage === 'ur'
      ? found.nameArabic
      : found.name;
  };

  const handleSelectCategory = (catId: string, scrollToCardId?: string) => {
    if (settings.vibration) {
      hapticService.trigger('select');
    }
    setSelectedCategory(catId);
    if (scrollToCardId) {
      window.setTimeout(() => {
        const cardEl = cardRefs.current[scrollToCardId];
        if (cardEl) {
          cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setHighlightedId(scrollToCardId);
          window.setTimeout(() => {
            setHighlightedId((curr) => (curr === scrollToCardId ? null : curr));
          }, 1600);
        }
      }, 90);
    }
  };

  const handleQuickSearchIconClick = () => {
    if (settings.vibration) {
      hapticService.trigger('select');
    }
    window.setTimeout(() => {
      searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      searchInputRef.current?.focus();
    }, 40);
  };

  const handleJumpToTopSearchResult = () => {
    if (matchingCategoryChips.length > 0 && filteredAdhkar.length === 0) {
      handleSelectCategory(matchingCategoryChips[0].id);
      return;
    }
    const target = filteredAdhkar[0] ?? crossCategoryMatches[0];
    if (!target) {
      searchInputRef.current?.focus();
      return;
    }
    handleSelectCategory(target.category, target.id);
  };

  const handleTapCounter = (id: string, repeatCount?: number) => {
    const next = incrementAdhkarCount(id);
    const hitTarget = Boolean(repeatCount && next === repeatCount);
    const perCountEnabled = settings.hapticPerCountEnabled ?? true;
    const interval = Math.max(1, Math.min(1000, Math.round(settings.hapticCountInterval || 1)));
    if (settings.vibration) {
      if (hitTarget) {
        hapticService.trigger('complete');
      } else if (perCountEnabled) {
        if (interval === 1) {
          hapticService.trigger('tap');
        } else if (next % interval === 0) {
          hapticService.trigger('milestone');
        }
      }
    }
    if (settings.sound) {
      if (repeatCount && next === repeatCount) {
        soundService.playCompletionSync();
      } else if (next > 0 && next % 33 === 0) {
        soundService.playMilestoneSync();
      } else {
        soundService.playClickSync();
      }
    }
    if (repeatCount && next === repeatCount) {
      showToast(t('dhikrCompleted') || 'تقبل الله، أتممت الذكر', 'success');
    }
  };

  const handleCopy = async (text: string, title?: string) => {
    const full = title ? `${title}\n${text}` : text;
    const ok = await copyToClipboard(full);
    if (ok) {
      showToast(t('copiedToClipboard') || 'تم النسخ إلى الحافظة', 'success');
    }
  };

  const handleShare = async (text: string, title?: string) => {
    const full = title ? `${title}\n\n${text}` : text;
    const result = await shareText(title || t('adhkar'), full);
    if (result === 'copied') {
      showToast(t('copiedToClipboard') || 'تم نسخ الذكر للمشاركة', 'success');
    }
  };

  const handlePracticeInTasbih = (item: (typeof ADHKAR_LIST)[number]) => {
    const shortTitle = (item.title || item.arabicText.slice(0, 42)).trim();
    saveDhikrPreset(
      {
        arabicText: item.arabicText.length <= 120 ? item.arabicText : shortTitle,
        transliteration: shortTitle,
        translation: getCategoryTitle(item.category),
        targetCount: Math.max(1, item.repeatCount ?? 33),
        color: '#2D8B6F',
        category: item.category,
      },
      true
    );
    showToast(
      currentLanguage === 'ar' || currentLanguage === 'ur'
        ? `تم تفعيل الذكر في المسبحة (${item.repeatCount ?? 33}×)`
        : `Activated in Tasbih (${item.repeatCount ?? 33}×)`,
      'success'
    );
    navigateTo('tasbih', { type: 'tabs' }, { params: { section: 'counter' } });
  };

  const handleSpeak = (id: string, text: string, title?: string) => {
    if (settings.vibration) {
      hapticService.trigger('select');
    }
    adhkarAudioService.togglePlay(id, text, {
      title,
      ttsSpeed: settings.ttsSpeed,
      queue: filteredAdhkar.map((item) => ({
        id: item.id,
        arabicText: item.arabicText,
        title: item.title,
      })),
    });
  };

  const handlePlayAll = () => {
    if (filteredAdhkar.length === 0) return;
    if (settings.vibration) {
      hapticService.trigger('select');
    }
    adhkarAudioService.playPlaylist(
      filteredAdhkar.map((item) => ({
        id: item.id,
        arabicText: item.arabicText,
        title: item.title,
      })),
      { ttsSpeed: settings.ttsSpeed }
    );
  };

  const handleSelectSpeed = (speed: number) => {
    if (settings.vibration) {
      hapticService.trigger('select');
    }
    updateSettings({ ttsSpeed: speed });
    adhkarAudioService.setPlaybackSpeed(speed);
  };

  return (
    <div className="flex-1 flex flex-col pb-22">
      <UnifiedHeader
        title={t('adhkar') || 'الأذكار'}
        subtitle={t('tapToRead') || 'أذكار المسلم اليومية'}
        leftAction={
          <button
            type="button"
            onClick={handleQuickSearchIconClick}
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-95 cursor-pointer border"
            style={
              searchQuery.trim().length > 0
                ? {
                    backgroundColor: isGolden ? '#F5C451' : '#D4A853',
                    color: isGolden ? '#0B0A07' : '#173B2D',
                    borderColor: isGolden ? '#F5C451' : '#D4A853',
                  }
                : {
                    backgroundColor: isGolden
                      ? 'rgba(245, 196, 81, 0.12)'
                      : isDarkLike
                        ? 'rgba(255,255,255,0.06)'
                        : 'rgba(27,67,50,0.05)',
                    color: isGolden || isDarkLike ? '#F5C451' : '#1B4332',
                    borderColor: isGolden
                      ? 'rgba(245, 196, 81, 0.34)'
                      : isDarkLike
                        ? 'rgba(255,255,255,0.1)'
                        : 'rgba(27,67,50,0.09)',
                  }
            }
            aria-label="البحث السريع في الأذكار"
            title="البحث والانتقال بين الأذكار"
          >
            <Search size={16} strokeWidth={2.2} />
          </button>
        }
      />

      <main className="w-full max-w-5xl mx-auto px-3 sm:px-6 flex-1 flex flex-col gap-2.5">
        {/* Search Input */}
        <div className="relative">
          <button
            type="button"
            onClick={handleJumpToTopSearchResult}
            className="absolute top-1/2 -translate-y-1/2 start-1.5 w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
            style={{ color: isGolden ? theme.accent : theme.textSecondary }}
            aria-label="تنفيذ البحث والانتقال للنتيجة"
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
                handleJumpToTopSearchResult();
              }
            }}
            placeholder="ابحث في الأذكار أو التصنيفات (الصباح، النوم، الاستيقاظ)..."
            className="w-full min-h-[38px] ps-9 pe-9 py-1.5 rounded-xl border text-xs focus:outline-none surface-card"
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
              className="absolute top-1/2 -translate-y-1/2 end-1.5 w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
              style={{ color: theme.textSecondary }}
              aria-label="مسح البحث"
            >
              <X size={14} strokeWidth={2.2} />
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {filterChips.map((cat) => {
            const active = selectedCategory === cat.id;
            const isMatchingQuery = matchingCategoryChips.some((m) => m.id === cat.id);
            const label =
              currentLanguage === 'ar' || currentLanguage === 'ur'
                ? cat.nameArabic
                : cat.name;
            const activeBg = isGolden ? '#F5C451' : isDarkLike ? '#D4A853' : '#1B4332';
            const activeText = isGolden ? '#0B0A07' : isDarkLike ? '#173B2D' : '#FFFFFF';
            return (
              <button
                key={cat.id}
                ref={(el) => {
                  chipRefs.current[cat.id] = el;
                }}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className="shrink-0 min-h-[34px] flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                style={
                  active
                    ? {
                        backgroundColor: activeBg,
                        color: activeText,
                        borderColor: activeBg,
                      }
                    : {
                        backgroundColor: theme.card,
                        color: theme.text,
                        borderColor: isMatchingQuery ? theme.accent : theme.border,
                      }
                }
              >
                {getCategoryIcon(cat.icon, active ? activeText : theme.accent)}
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Unified Utility Deck: Audio Strip + Controls + List Completion Progress */}
        <section
          className="rounded-2xl border overflow-hidden divide-y surface-card"
          style={{
            backgroundColor: audioState.activeId ? theme.cardElevated : theme.card,
            borderColor: audioState.activeId ? theme.accent : theme.border,
          }}
        >
          <div className="px-3 py-2 flex items-center justify-between gap-2" style={{ borderColor: theme.border }}>
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: isGolden
                    ? 'rgba(245, 196, 81, 0.16)'
                    : isDarkLike
                      ? 'rgba(212, 168, 83, 0.16)'
                      : 'rgba(27, 67, 50, 0.08)',
                  color: theme.accent,
                }}
              >
                {audioState.isLoading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <AudioLines
                    size={16}
                    className={audioState.isPlaying ? 'animate-pulse' : undefined}
                  />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold truncate" style={{ color: theme.text }}>
                  {audioState.activeId
                    ? audioState.activeTitle || SUDAIS_RECITER_NAME_AR
                    : `صوتيات الأذكار · ${SUDAIS_RECITER_NAME_AR}`}
                </p>
                <p className="text-[11px] truncate tabular-nums" style={{ color: theme.textSecondary }}>
                  {audioState.activeId
                    ? audioState.source === 'sudais_quran'
                      ? audioState.trackCount > 1
                        ? `تلاوة ${SUDAIS_RECITER_NAME_AR} (${audioState.trackIndex + 1}/${audioState.trackCount})`
                        : audioState.queueCount > 1 && audioState.autoAdvance
                          ? `تلاوة ${SUDAIS_RECITER_NAME_AR} · ${audioState.queueIndex + 1}/${audioState.queueCount}`
                          : `تلاوة مباشرة بصوت ${SUDAIS_RECITER_NAME_AR}`
                      : audioState.source === 'hisn_mp3'
                        ? audioState.queueCount > 1 && audioState.autoAdvance
                          ? `${HISN_RECITER_NAME_AR} · ${audioState.queueIndex + 1}/${audioState.queueCount}`
                          : `${HISN_RECITER_NAME_AR} (الأذكار النبوية غير مسجلة بصوت السديس)`
                        : audioState.queueCount > 1 && audioState.autoAdvance
                          ? `قراءة عربية صوتية · ${audioState.queueIndex + 1}/${audioState.queueCount}`
                          : 'قراءة عربية صوتية للذكر'
                    : 'تلاوة السديس للأذكار القرآنية، وتسجيل حصن المسلم للأذكار النبوية'}
                </p>
              </div>
            </div>

            {audioState.activeId ? (
              <div className="flex items-center gap-1.5 shrink-0">
                {audioState.queueCount > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => adhkarAudioService.playPrevious()}
                      disabled={audioState.queueIndex <= 0}
                      className="w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-opacity disabled:opacity-35 hover:opacity-85"
                      style={{
                        borderColor: theme.border,
                        color: theme.text,
                      }}
                      aria-label="الذكر السابق"
                      title="الذكر السابق"
                    >
                      <SkipBack size={14} className={isRTL ? '-scale-x-100' : undefined} />
                    </button>
                    <button
                      type="button"
                      onClick={() => adhkarAudioService.playNext()}
                      disabled={audioState.queueIndex >= audioState.queueCount - 1}
                      className="w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-opacity disabled:opacity-35 hover:opacity-85"
                      style={{
                        borderColor: theme.border,
                        color: theme.text,
                      }}
                      aria-label="الذكر التالي"
                      title="الذكر التالي"
                    >
                      <SkipForward size={14} className={isRTL ? '-scale-x-100' : undefined} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => adhkarAudioService.stop()}
                  className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 shrink-0 cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: theme.buttonBg,
                    color: theme.buttonText,
                  }}
                  aria-label="إيقاف الصوت"
                >
                  <Square size={11} fill="currentColor" />
                  <span>إيقاف</span>
                </button>
              </div>
            ) : (
              filteredAdhkar.length > 0 && (
                <button
                  type="button"
                  onClick={handlePlayAll}
                  className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-extrabold flex items-center gap-1 shrink-0 cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: theme.buttonBg,
                    color: theme.buttonText,
                  }}
                  aria-label="تشغيل جميع الأذكار المعروضة"
                >
                  <Play size={12} fill="currentColor" className={isRTL ? '-scale-x-100' : undefined} />
                  <span>تشغيل الكل</span>
                </button>
              )
            )}
          </div>

          <div
            className="px-4 py-2 flex items-center justify-between gap-2 flex-wrap"
            style={{ borderColor: theme.border }}
          >
            <button
              type="button"
              onClick={() => {
                const nextSound = !settings.sound;
                updateSettings({ sound: nextSound });
                if (nextSound) {
                  soundService.playClickSync();
                }
              }}
              className="min-h-[36px] px-2.5 py-1 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              style={{
                borderColor: settings.sound ? theme.accent : theme.border,
                color: settings.sound ? theme.text : theme.textSecondary,
                backgroundColor: settings.sound
                  ? isGolden
                    ? 'rgba(245, 196, 81, 0.12)'
                    : isDarkLike
                      ? 'rgba(212, 168, 83, 0.14)'
                      : 'rgba(27, 67, 50, 0.06)'
                  : 'transparent',
              }}
              aria-label={settings.sound ? 'كتم صوت العداد' : 'تفعيل صوت العداد'}
            >
              {settings.sound ? (
                <Volume2 size={14} style={{ color: theme.accent }} />
              ) : (
                <VolumeX size={14} />
              )}
              <span>{settings.sound ? 'صوت العداد: مفعل' : 'صوت العداد: صامت'}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold" style={{ color: theme.textSecondary }}>
                السرعة
              </span>
              {[0.85, 1, 1.15].map((spd) => {
                const currentSpeed = Math.round((settings.ttsSpeed || 1) * 100) / 100;
                const active = Math.abs(currentSpeed - spd) < 0.06;
                return (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => handleSelectSpeed(spd)}
                    className="min-h-[34px] min-w-[44px] px-2 rounded-xl border text-[11px] font-extrabold tabular-nums cursor-pointer transition-colors"
                    style={
                      active
                        ? {
                            backgroundColor: theme.buttonBg,
                            color: theme.buttonText,
                            borderColor: theme.buttonBg,
                          }
                        : {
                            backgroundColor: 'transparent',
                            color: theme.textSecondary,
                            borderColor: theme.border,
                          }
                    }
                  >
                    {spd}x
                  </button>
                );
              })}
            </div>
          </div>

          {filteredAdhkar.length > 0 &&
            (() => {
              const doneCount = filteredAdhkar.filter(
                (item) => getCount(item.id) >= (item.repeatCount ?? 1)
              ).length;
              const totalCount = filteredAdhkar.length;
              const pct = Math.round((doneCount / totalCount) * 100);
              return (
                <div
                  className="px-4 py-2 flex items-center justify-between gap-3"
                  style={{ borderColor: theme.border }}
                >
                  <div className="flex items-center gap-2 text-xs font-bold tabular-nums" style={{ color: theme.text }}>
                    <span>إنجاز القائمة</span>
                    <span aria-hidden="true" style={{ color: theme.textSecondary }}>·</span>
                    <span style={{ color: theme.accent }}>
                      {doneCount} / {totalCount}
                    </span>
                  </div>
                  <div
                    className="flex-1 max-w-[200px] h-1.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: theme.progressTrack }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isGolden ? '#F5C451' : '#2D8B6F',
                      }}
                    />
                  </div>
                  <span
                    className="text-xs font-extrabold tabular-nums"
                    style={{ color: theme.textSecondary }}
                  >
                    {pct}%
                  </span>
                </div>
              );
            })()}
        </section>

        {/* Quick Category Icon Jump Strip when Search Matches Other Categories */}
        {matchingCategoryChips.some((c) => c.id !== selectedCategory) && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <span className="text-[11px] font-bold shrink-0" style={{ color: theme.textSecondary }}>
              انتقال سريع للأيقونة:
            </span>
            {matchingCategoryChips.map((cat) => {
              const label =
                currentLanguage === 'ar' || currentLanguage === 'ur'
                  ? cat.nameArabic
                  : cat.name;
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={`jump-${cat.id}`}
                  type="button"
                  onClick={() => {
                    handleSelectCategory(cat.id);
                    setSearchQuery('');
                  }}
                  className="shrink-0 min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer transition-all active:scale-95"
                  style={{
                    backgroundColor: active ? theme.primaryLight : theme.card,
                    borderColor: theme.accent,
                    color: theme.accent,
                  }}
                >
                  {getCategoryIcon(cat.icon, theme.accent)}
                  <span>{label}</span>
                  <ArrowUpLeft size={13} strokeWidth={2.2} />
                </button>
              );
            })}
          </div>
        )}

        {/* Adhkar Cards List */}
        {filteredAdhkar.length === 0 ? (
          <div className="flex flex-col gap-4">
            <div
              className="rounded-2xl p-6 text-center border surface-card"
              style={{
                backgroundColor: theme.card,
                borderColor: theme.border,
                color: theme.text,
              }}
            >
              <p className="font-extrabold text-lg mb-1">
                {crossCategoryMatches.length > 0
                  ? `لم يُعثر على نتائج في «${
                      selectedCategory === 'favorites'
                        ? t('favorites') || 'المفضلة'
                        : getCategoryTitle(selectedCategory)
                    }»، لكن توجد ${crossCategoryMatches.length} نتيجة في تصنيفات أخرى`
                  : searchQuery.trim().length > 0
                    ? 'لا يوجد'
                    : t('noAdhkarInCategory') || 'لا توجد أذكار في هذا التصنيف'}
              </p>
              <p className="text-xs mb-4" style={{ color: theme.textSecondary }}>
                {crossCategoryMatches.length > 0
                  ? 'اضغط على أي نتيجة بالأسفل للانتقال مباشرة إلى تصنيفها وأيقونتها'
                  : searchQuery.trim().length > 0
                    ? `لا توجد نتائج مطابقة لـ «${searchQuery.trim()}»`
                    : t('tryAnotherCategory') || 'جرب اختيار تصنيف آخر أو تعديل البحث'}
              </p>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {searchQuery.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      searchInputRef.current?.focus();
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer"
                    style={{
                      backgroundColor: isGolden ? '#F5C451' : '#D4A853',
                      color: isGolden ? '#0B0A07' : '#173B2D',
                    }}
                  >
                    مسح البحث
                  </button>
                )}
                {selectedCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => handleSelectCategory('all')}
                    className="min-h-[40px] px-4 py-2 rounded-xl border text-xs font-extrabold cursor-pointer"
                    style={{
                      backgroundColor: theme.cardElevated,
                      borderColor: theme.border,
                      color: theme.text,
                    }}
                  >
                    عرض جميع التصنيفات
                  </button>
                )}
              </div>
            </div>

            {crossCategoryMatches.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {crossCategoryMatches.map((hit) => {
                  const catMeta = getCategoryMeta(hit.category);
                  return (
                    <button
                      key={`cross-${hit.id}`}
                      type="button"
                      onClick={() => handleSelectCategory(hit.category, hit.id)}
                      className="rounded-2xl p-4 border text-start flex flex-col gap-2 transition-all active:scale-[0.98] cursor-pointer surface-card"
                      style={{
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span
                          className="inline-flex items-center gap-1.5 text-xs font-extrabold"
                          style={{ color: theme.accent }}
                        >
                          {getCategoryIcon(catMeta?.icon ?? 'sparkles', theme.accent)}
                          <span>{getCategoryTitle(hit.category)}</span>
                        </span>
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-bold"
                          style={{ color: theme.textSecondary }}
                        >
                          <span>انتقال</span>
                          <ArrowUpLeft size={13} strokeWidth={2.2} style={{ color: theme.accent }} />
                        </span>
                      </div>
                      {hit.title && (
                        <p className="text-xs font-bold" style={{ color: theme.text }}>
                          {hit.title}
                        </p>
                      )}
                      <p
                        className="font-quran text-base leading-relaxed line-clamp-2"
                        style={{ color: theme.textSecondary }}
                      >
                        {hit.arabicText}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-stretch">
            {filteredAdhkar.map((item) => {
              const count = getCount(item.id);
              const target = item.repeatCount ?? 1;
              const fav = isFavorite(item.id);
              const isActiveAudio = audioState.activeId === item.id;
              const isLoadingAudio = isActiveAudio && audioState.isLoading;
              const isSpeaking = isActiveAudio && (audioState.isPlaying || audioState.isLoading);
              const audioKind = adhkarAudioService.getAudioSourceKind(item.id);
              const hasSudaisTrack = audioKind === 'sudais_quran';
              const isDone = count >= target;
              const isHighlighted = highlightedId === item.id;
              const catMeta = getCategoryMeta(item.category);

              return (
                <article
                  key={item.id}
                  ref={(el) => {
                    cardRefs.current[item.id] = el;
                  }}
                  className="cv-auto surface-card rounded-[18px] border overflow-hidden flex flex-col justify-between transition-colors px-3.5 py-3"
                  style={{
                    backgroundColor: theme.card,
                    borderColor: isHighlighted
                      ? isGolden
                        ? '#FFD166'
                        : '#D4A853'
                      : isDone
                        ? isGolden
                          ? '#FFD166'
                          : '#2D8B6F'
                        : theme.border,
                    boxShadow: isHighlighted
                      ? `0 0 0 2px ${isGolden ? 'rgba(255, 209, 102, 0.45)' : 'rgba(212, 168, 83, 0.35)'}`
                      : undefined,
                  }}
                >
                  {/* Clean Editorial Header */}
                  <div
                    className="pb-3 border-b flex items-center justify-between gap-2"
                    style={{ borderColor: theme.border }}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectCategory(item.category, item.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold truncate cursor-pointer hover:underline"
                      style={{ color: theme.accent }}
                      title={`الانتقال إلى تصنيف ${getCategoryTitle(item.category)}`}
                    >
                      {getCategoryIcon(catMeta?.icon ?? 'sparkles', theme.accent)}
                      <span className="truncate">{getCategoryTitle(item.category)}</span>
                      {selectedCategory !== item.category && (
                        <ArrowUpLeft size={12} strokeWidth={2.2} className="shrink-0" />
                      )}
                    </button>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => handleSpeak(item.id, item.arabicText, item.title)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                        style={
                          isSpeaking
                            ? { backgroundColor: theme.buttonBg, color: theme.buttonText }
                            : { color: hasSudaisTrack ? theme.accent : theme.text }
                        }
                        aria-label={
                          audioKind === 'sudais_quran'
                            ? `استماع بصوت ${SUDAIS_RECITER_NAME_AR}`
                            : audioKind === 'hisn_mp3'
                              ? `استماع بتسجيل ${HISN_RECITER_NAME_AR}`
                              : t('listenToDhikr') || 'استماع للذكر'
                        }
                        title={
                          audioKind === 'sudais_quran'
                            ? `استماع بصوت ${SUDAIS_RECITER_NAME_AR}`
                            : audioKind === 'hisn_mp3'
                              ? `استماع بتسجيل ${HISN_RECITER_NAME_AR}`
                              : t('listenToDhikr') || 'استماع للذكر'
                        }
                      >
                        {isLoadingAudio ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : isSpeaking ? (
                          <Square size={14} />
                        ) : (
                          <Volume2 size={14} />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleCopy(item.arabicText, item.title)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                        style={{ color: theme.text }}
                        aria-label="نسخ"
                        title="نسخ"
                      >
                        <Copy size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleShare(item.arabicText, item.title)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                        style={{ color: theme.text }}
                        aria-label={t('share') || 'مشاركة'}
                        title={t('share') || 'مشاركة'}
                      >
                        <Share2 size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePracticeInTasbih(item)}
                        className="h-8 px-2 rounded-lg flex items-center gap-1 text-[10.5px] font-extrabold hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
                        style={{ color: theme.accent }}
                        aria-label={
                          currentLanguage === 'ar' || currentLanguage === 'ur'
                            ? 'التسبيح بهذا الذكر في المسبحة'
                            : 'Practice in Tasbih'
                        }
                        title={
                          currentLanguage === 'ar' || currentLanguage === 'ur'
                            ? 'التسبيح بهذا الذكر في المسبحة'
                            : 'Practice in Tasbih'
                        }
                      >
                        <CircleDot size={13} strokeWidth={2.2} />
                        <span className="hidden sm:inline">
                          {currentLanguage === 'ar' || currentLanguage === 'ur' ? 'للمسبحة' : 'Tasbih'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleFavorite(item.id)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                        aria-label="مفضلة"
                        title="مفضلة"
                      >
                        <Star
                          size={15}
                          color={fav ? theme.accent : theme.textSecondary}
                          fill={fav ? theme.accent : 'none'}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Generous Calligraphy Body */}
                  <div className="py-3.5 flex-1 flex flex-col justify-center" style={{ color: theme.text }}>
                    {item.title && (
                      <p
                        className="text-center text-[11px] font-extrabold mb-2"
                        style={{ color: isGolden ? '#FFD166' : theme.accent }}
                      >
                        {item.title}
                      </p>
                    )}

                    <p
                      className="font-quran text-[19px] leading-[1.95] text-center whitespace-pre-line"
                      style={{ color: theme.text }}
                    >
                      {item.arabicText}
                    </p>
                  </div>

                  {/* Counter Footer */}
                  <div
                    className="pt-2.5 border-t flex items-center justify-between gap-2.5"
                    style={{ borderColor: theme.border }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        decrementAdhkarCount(item.id);
                        if (settings.vibration) hapticService.trigger('undo');
                      }}
                      disabled={count <= 0}
                      className="w-9 h-9 rounded-xl border flex items-center justify-center disabled:opacity-40 transition-colors cursor-pointer"
                      style={{
                        backgroundColor: 'transparent',
                        borderColor: theme.border,
                        color: theme.text,
                      }}
                      aria-label={t('undo') || 'تراجع'}
                      title={t('undo') || 'تراجع'}
                    >
                      <Undo2 size={15} />
                    </button>

                    <PolygonCounter
                      count={count}
                      target={target}
                      size={68}
                      onPress={() => handleTapCounter(item.id, target)}
                    />

                    <button
                      type="button"
                      onClick={() => {
                        resetAdhkarCount(item.id);
                        if (settings.vibration) hapticService.trigger('reset');
                      }}
                      disabled={count <= 0}
                      className="w-9 h-9 rounded-xl border flex items-center justify-center disabled:opacity-40 transition-colors cursor-pointer"
                      style={{
                        backgroundColor: 'transparent',
                        borderColor: theme.border,
                        color: theme.text,
                      }}
                      aria-label={t('reset') || 'تصفير'}
                      title={t('reset') || 'تصفير'}
                    >
                      <RotateCcw size={15} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {crossCategoryMatches.length > 0 && (
            <section className="flex flex-col gap-2.5 pt-2">
              <p
                className="text-xs font-extrabold px-1 flex items-center gap-1.5"
                style={{ color: theme.accent }}
              >
                <Search size={13} strokeWidth={2.2} />
                <span>نتائج مطابقة في تصنيفات أخرى ({crossCategoryMatches.length})</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {crossCategoryMatches.map((hit) => {
                  const catMeta = getCategoryMeta(hit.category);
                  return (
                    <button
                      key={`cross-more-${hit.id}`}
                      type="button"
                      onClick={() => handleSelectCategory(hit.category, hit.id)}
                      className="rounded-2xl p-4 border text-start flex flex-col gap-2 transition-all active:scale-[0.98] cursor-pointer"
                      style={{
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span
                          className="inline-flex items-center gap-1.5 text-xs font-extrabold"
                          style={{ color: theme.accent }}
                        >
                          {getCategoryIcon(catMeta?.icon ?? 'sparkles', theme.accent)}
                          <span>{getCategoryTitle(hit.category)}</span>
                        </span>
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-bold"
                          style={{ color: theme.textSecondary }}
                        >
                          <span>انتقال</span>
                          <ArrowUpLeft size={13} strokeWidth={2.2} style={{ color: theme.accent }} />
                        </span>
                      </div>
                      {hit.title && (
                        <p className="text-xs font-bold" style={{ color: theme.text }}>
                          {hit.title}
                        </p>
                      )}
                      <p
                        className="font-quran text-base leading-relaxed line-clamp-2"
                        style={{ color: theme.textSecondary }}
                      >
                        {hit.arabicText}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
          </div>
        )}
      </main>
    </div>
  );
}
