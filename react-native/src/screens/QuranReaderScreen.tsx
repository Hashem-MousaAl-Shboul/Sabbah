import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewToken,
} from 'react-native';
import {
  ArrowRight,
  Bookmark,
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Pause,
  Play,
  Plus,
} from 'lucide-react-native';
import { ThemedBackground } from '@/components/ThemedBackground';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useQuranStore } from '@/providers/QuranProvider';
import { useReciterStore } from '@/hooks/useReciterStore';
import { useQuranAudio } from '@/hooks/useQuranAudio';
import {
  fetchMultiSurahTafsir,
  fetchPageVerses,
  fetchSurahTafsir,
  fetchSurahText,
  toArabicDigits,
  type Verse,
} from '@/utils/quranApi';
import { TOTAL_PAGES, getSurahByNumber } from '@/utils/quranData';
import { recordVersesRead } from '@/utils/recitationStats';

interface QuranReaderScreenProps {
  surahNumber: number;
  initialAyah?: number;
  onBack: () => void;
}

export function QuranReaderScreen({
  surahNumber,
  initialAyah,
  onBack,
}: QuranReaderScreenProps) {
  const theme = useTheme();
  const { currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const {
    fontSize,
    setFontSize,
    setLastRead,
    bookmarks,
    toggleBookmark,
    isFavoriteSurah,
    toggleFavoriteSurah,
  } = useQuranStore();
  const { selectedReciter } = useReciterStore();
  const {
    currentSurah,
    currentAyah,
    isPlaying,
    playSurah,
    playAyah,
    togglePlayPause,
  } = useQuranAudio();

  const meta = getSurahByNumber(surahNumber);
  const [viewMode, setViewMode] = useState<'surah' | 'page'>('surah');
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [verses, setVerses] = useState<Verse[]>([]);
  const [loading, setLoading] = useState(true);
  const [tafsirMap, setTafsirMap] = useState<Record<string, string>>({});
  const [showAllTafsir, setShowAllTafsir] = useState(false);
  const [openTafsirKey, setOpenTafsirKey] = useState<string | null>(null);
  const viewabilityConfigRef = useRef({
    itemVisiblePercentThreshold: 35,
    minimumViewTime: 600,
  });
  const onViewableItemsChangedRef = useRef(
    ({ viewableItems }: { viewableItems: Array<ViewToken<Verse>> }) => {
      const keys: string[] = [];
      for (const token of viewableItems) {
        const item = token.item;
        if (item && item.surahNumber > 0 && item.numberInSurah > 0) {
          keys.push(`${item.surahNumber}:${item.numberInSurah}`);
        }
      }
      if (keys.length > 0) {
        recordVersesRead(keys);
      }
    }
  );

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    if (viewMode === 'surah') {
      void Promise.all([
        fetchSurahText(surahNumber),
        fetchSurahTafsir(surahNumber),
      ])
        .then(([res, tMap]) => {
          if (!mounted) return;
          setVerses(res.verses);
          if (res.verses[0]?.page) setPageNumber(res.verses[0].page);
          const keyed: Record<string, string> = {};
          for (const [ayahNo, text] of Object.entries(tMap)) {
            keyed[`${surahNumber}-${ayahNo}`] = text;
          }
          setTafsirMap(keyed);
          setLastRead({
            surahNumber,
            surahName: meta?.name ?? res.surahName,
            ayahNumber: initialAyah || 1,
          });
        })
        .finally(() => mounted && setLoading(false));
    } else {
      void fetchPageVerses(pageNumber)
        .then(async (res) => {
          if (!mounted) return;
          setVerses(res.verses);
          const surahNums = res.verses.map((v) => v.surahNumber);
          const multi = await fetchMultiSurahTafsir(surahNums);
          if (mounted) setTafsirMap(multi);
        })
        .finally(() => mounted && setLoading(false));
    }

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surahNumber, viewMode, pageNumber]);

  const isSurahPlaying = currentSurah === surahNumber && isPlaying;
  const isFav = isFavoriteSurah(surahNumber);

  return (
    <ThemedBackground>
      {/* Top Bar */}
      <View style={[styles.topBar, { borderBottomColor: theme.border }]}>
        <Pressable onPress={onBack} style={styles.iconBtn}>
          <ArrowRight size={19} color={theme.text} />
        </Pressable>

        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={[styles.surahTitle, { color: theme.text }]} numberOfLines={1}>
            {viewMode === 'surah'
              ? meta?.name ?? `سورة ${surahNumber}`
              : isArabic
                ? `صفحة ${toArabicDigits(pageNumber)} / ${toArabicDigits(TOTAL_PAGES)}`
                : `Page ${pageNumber} / ${TOTAL_PAGES}`}
          </Text>
        </View>

        <View style={styles.controls}>
          <Pressable onPress={() => toggleFavoriteSurah(surahNumber)} style={styles.iconBtn}>
            <Heart
              size={15}
              color={isFav ? '#D4A853' : theme.textSecondary}
              fill={isFav ? '#D4A853' : 'transparent'}
            />
          </Pressable>
          <Pressable
            onPress={() => {
              if (currentSurah === surahNumber) {
                togglePlayPause();
              } else {
                playSurah(surahNumber, selectedReciter, initialAyah || 1);
              }
            }}
            style={styles.iconBtn}
          >
            {isSurahPlaying ? (
              <Pause size={15} color={theme.accent} />
            ) : (
              <Play size={15} color={theme.accent} />
            )}
          </Pressable>
        </View>
      </View>

      {/* Reader Utility Strip */}
      <View style={[styles.subStrip, { borderBottomColor: theme.border, backgroundColor: theme.card }]}>
        <View style={styles.modeToggle}>
          <Pressable
            onPress={() => setViewMode('surah')}
            style={[
              styles.modePill,
              viewMode === 'surah' && { backgroundColor: theme.buttonBg },
            ]}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: '800',
                color: viewMode === 'surah' ? theme.buttonText : theme.text,
              }}
            >
              {isArabic ? 'السورة' : 'Surah'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setViewMode('page')}
            style={[
              styles.modePill,
              viewMode === 'page' && { backgroundColor: theme.buttonBg },
            ]}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: '800',
                color: viewMode === 'page' ? theme.buttonText : theme.text,
              }}
            >
              {isArabic ? 'المصحف (صفحة)' : 'Mushaf Page'}
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => setShowAllTafsir((prev) => !prev)}
          style={[
            styles.tafsirToggleBtn,
            {
              borderColor: showAllTafsir ? theme.accent : theme.border,
              backgroundColor: showAllTafsir ? theme.primaryLight : 'transparent',
            },
          ]}
        >
          <BookOpenText size={12} color={theme.accent} />
          <Text style={{ fontSize: 10, fontWeight: '800', color: theme.text }}>
            {isArabic ? 'التفسير' : 'Tafsir'}
          </Text>
        </Pressable>

        <View style={styles.fontControls}>
          <Pressable onPress={() => setFontSize(fontSize - 2)} style={styles.smallBtn}>
            <Minus size={13} color={theme.text} />
          </Pressable>
          <Text style={{ fontSize: 10, fontWeight: '800', color: theme.accent }}>{fontSize}</Text>
          <Pressable onPress={() => setFontSize(fontSize + 2)} style={styles.smallBtn}>
            <Plus size={13} color={theme.text} />
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={theme.accent} />
        </View>
      ) : (
        <FlatList
          data={verses}
          keyExtractor={(item) => `${item.surahNumber}-${item.numberInSurah}`}
          contentContainerStyle={{ padding: 11, paddingBottom: 86 }}
          viewabilityConfig={viewabilityConfigRef.current}
          onViewableItemsChanged={onViewableItemsChangedRef.current}
          ListHeaderComponent={
            viewMode === 'surah' && surahNumber !== 1 && surahNumber !== 9 ? (
              <Text style={[styles.bismillah, { color: theme.accent }]}>
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </Text>
            ) : null
          }
          renderItem={({ item }) => {
            const ayahKey = `${item.surahNumber}-${item.numberInSurah}`;
            const bookmarked = bookmarks.some(
              (b) =>
                b.surahNumber === item.surahNumber &&
                b.ayahNumber === item.numberInSurah
            );
            const isHighlighted =
              currentSurah === item.surahNumber && currentAyah === item.numberInSurah;
            const tafsirText = tafsirMap[ayahKey];
            const showTafsir = showAllTafsir || openTafsirKey === ayahKey;

            return (
              <Pressable
                onPress={() => {
                  recordVersesRead([`${item.surahNumber}:${item.numberInSurah}`]);
                  setOpenTafsirKey(openTafsirKey === ayahKey ? null : ayahKey);
                }}
                style={[
                  styles.ayahCard,
                  {
                    backgroundColor: isHighlighted ? theme.primaryLight : theme.card,
                    borderColor: isHighlighted ? theme.accent : theme.border,
                  },
                ]}
              >
                {viewMode === 'page' && item.numberInSurah === 1 && (
                  <Text style={[styles.surahBanner, { color: theme.accent }]}>
                    سورة {item.surahName}
                  </Text>
                )}
                <Text
                  style={[
                    styles.ayahText,
                    {
                      color: theme.text,
                      fontSize: Math.max(15, Math.round(fontSize * 0.85)),
                      lineHeight: Math.round(Math.max(15, fontSize * 0.85) * 1.65),
                    },
                  ]}
                >
                  {item.arabicText}{' '}
                  <Text style={{ color: theme.accent }}>
                    ﴿{toArabicDigits(item.numberInSurah)}﴾
                  </Text>
                </Text>

                <View style={styles.ayahFooter}>
                  <Pressable
                    onPress={() =>
                      playAyah(item.surahNumber, item.numberInSurah, selectedReciter)
                    }
                    style={styles.ayahActionBtn}
                  >
                    <Play size={11} color={theme.accent} />
                    <Text style={{ fontSize: 10, fontWeight: '700', color: theme.accent }}>
                      {isArabic ? 'استماع' : 'Listen'}
                    </Text>
                  </Pressable>

                  <Text style={{ fontSize: 10, color: theme.textSecondary }}>
                    {isArabic ? 'اضغط للتفسير الميسر' : 'Tap for Tafsir'}
                  </Text>

                  <Pressable
                    onPress={() => {
                      recordVersesRead([`${item.surahNumber}:${item.numberInSurah}`]);
                      toggleBookmark({
                        surahNumber: item.surahNumber,
                        surahName: item.surahName || meta?.name || '',
                        ayahNumber: item.numberInSurah,
                      });
                    }}
                    style={{ padding: 3 }}
                  >
                    <Bookmark
                      size={14}
                      color={bookmarked ? theme.accent : theme.textSecondary}
                      fill={bookmarked ? theme.accent : 'transparent'}
                    />
                  </Pressable>
                </View>

                {showTafsir && (
                  <View style={[styles.tafsirBox, { borderTopColor: theme.border }]}>
                    <Text style={[styles.tafsirLabel, { color: theme.accent }]}>
                      {isArabic ? 'التفسير الميسر' : 'Tafsir Al-Muyassar'}
                    </Text>
                    <Text style={[styles.tafsirText, { color: theme.textSecondary }]}>
                      {tafsirText ||
                        (isArabic ? 'التفسير غير متوفر حالياً' : 'Unavailable')}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          }}
        />
      )}

      {/* Mushaf Page Footer Navigation */}
      {viewMode === 'page' && (
        <View style={[styles.pageFooter, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
          <Pressable
            onPress={() => setPageNumber((p) => Math.max(1, p - 1))}
            disabled={pageNumber <= 1}
            style={[styles.pageNavBtn, { borderColor: theme.border, opacity: pageNumber <= 1 ? 0.4 : 1 }]}
          >
            <ChevronRight size={16} color={theme.text} />
            <Text style={{ fontSize: 12, fontWeight: '800', color: theme.text }}>
              {isArabic ? 'السابقة' : 'Prev'}
            </Text>
          </Pressable>

          <Text style={{ fontSize: 13, fontWeight: '800', color: theme.accent }}>
            {toArabicDigits(pageNumber)} / {toArabicDigits(TOTAL_PAGES)}
          </Text>

          <Pressable
            onPress={() => setPageNumber((p) => Math.min(TOTAL_PAGES, p + 1))}
            disabled={pageNumber >= TOTAL_PAGES}
            style={[styles.pageNavBtn, { borderColor: theme.border, opacity: pageNumber >= TOTAL_PAGES ? 0.4 : 1 }]}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: theme.text }}>
              {isArabic ? 'التالية' : 'Next'}
            </Text>
            <ChevronLeft size={16} color={theme.text} />
          </Pressable>
        </View>
      )}
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderBottomWidth: 1,
  },
  surahTitle: { fontSize: 13.5, fontWeight: '900' },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  iconBtn: { padding: 5 },
  subStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderBottomWidth: 1,
    gap: 5,
  },
  modeToggle: { flexDirection: 'row', gap: 3 },
  modePill: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 7,
  },
  tafsirToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 7,
    borderWidth: 1,
  },
  fontControls: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  smallBtn: { padding: 3 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bismillah: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  surahBanner: {
    fontSize: 11.5,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 5,
  },
  ayahCard: {
    padding: 9,
    borderRadius: 11,
    borderWidth: 1,
    marginBottom: 6,
  },
  ayahText: { lineHeight: 30, textAlign: 'right', fontWeight: '600' },
  ayahFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  ayahActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 2,
  },
  tafsirBox: { marginTop: 6, paddingTop: 6, borderTopWidth: 1, gap: 2 },
  tafsirLabel: { fontSize: 9.5, fontWeight: '800', textAlign: 'right' },
  tafsirText: { fontSize: 11, lineHeight: 18, textAlign: 'right' },
  pageFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderTopWidth: 1,
  },
  pageNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
});
