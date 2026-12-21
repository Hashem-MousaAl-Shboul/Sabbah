import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Bookmark, BookOpen, Heart, Pause, Play, Search, Trash2 } from 'lucide-react-native';
import { ThemedBackground } from '@/components/ThemedBackground';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useQuranStore } from '@/providers/QuranProvider';
import { useReciterStore } from '@/hooks/useReciterStore';
import { useQuranAudio } from '@/hooks/useQuranAudio';
import { RECITER_NAMES } from '@/utils/ttsService';
import {
  HIZB_STARTS,
  JUZ_STARTS,
  SURAHS,
  getSurahByNumber,
  getSurahTypeLabel,
} from '@/utils/quranData';
import {
  normalizeArabicText,
  searchQuranVerses,
  toArabicDigits,
  type QuranSearchHit,
} from '@/utils/quranApi';

interface QuranScreenProps {
  onOpenSurah: (surahNumber: number, ayahNumber?: number) => void;
}

type QuranTab = 'surah' | 'juz' | 'hizb' | 'bookmarks' | 'favorites';

export function QuranScreen({ onOpenSurah }: QuranScreenProps) {
  const theme = useTheme();
  const { currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const {
    lastRead,
    favoriteSurahs,
    toggleFavoriteSurah,
    bookmarks,
    removeBookmark,
  } = useQuranStore();
  const { selectedReciter, setReciter, availableReciters } = useReciterStore();
  const { currentSurah, isPlaying, playSurah, togglePlayPause } = useQuranAudio();

  const [tab, setTab] = useState<QuranTab>('surah');
  const [query, setQuery] = useState('');
  const [ayahHits, setAyahHits] = useState<QuranSearchHit[]>([]);
  const [searchingAyahs, setSearchingAyahs] = useState(false);

  const filteredSurahs = useMemo(() => {
    const q = query.trim();
    if (!q) return SURAHS;
    const normQ = normalizeArabicText(q);
    const lowQ = q.toLowerCase();
    return SURAHS.filter(
      (s) =>
        normalizeArabicText(s.name).includes(normQ) ||
        s.englishName.toLowerCase().includes(lowQ) ||
        String(s.number) === q
    );
  }, [query]);

  useEffect(() => {
    const cleaned = query.trim();
    if (cleaned.length < 3) {
      setAyahHits([]);
      setSearchingAyahs(false);
      return;
    }
    let cancelled = false;
    setSearchingAyahs(true);
    const timer = setTimeout(() => {
      void searchQuranVerses(cleaned, 20)
        .then((hits) => {
          if (!cancelled) setAyahHits(hits);
        })
        .finally(() => {
          if (!cancelled) setSearchingAyahs(false);
        });
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const favoriteSurahItems = useMemo(
    () => SURAHS.filter((s) => favoriteSurahs.includes(s.number)),
    [favoriteSurahs]
  );

  return (
    <ThemedBackground>
      <View style={styles.container}>
        <Text style={[styles.title, { color: theme.text }]}>
          {isArabic ? 'القرآن الكريم' : 'The Noble Quran'}
        </Text>

        {/* Continue Reading Card */}
        {lastRead && (
          <Pressable
            onPress={() => onOpenSurah(lastRead.surahNumber, lastRead.ayahNumber)}
            style={[styles.resumeCard, { backgroundColor: theme.card, borderColor: theme.accent }]}
          >
            <BookOpen size={17} color={theme.accent} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.resumeLabel, { color: theme.accent }]}>
                {isArabic ? 'متابعة القراءة' : 'Continue Reading'}
              </Text>
              <Text style={[styles.resumeTitle, { color: theme.text }]}>
                {lastRead.surahName} ·{' '}
                {isArabic
                  ? `الآية ${toArabicDigits(lastRead.ayahNumber)}`
                  : `Ayah ${lastRead.ayahNumber}`}
              </Text>
            </View>
          </Pressable>
        )}

        {/* Reciter Picker Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.reciterScroll}
          contentContainerStyle={{ gap: 5 }}
        >
          {availableReciters.map((r) => {
            const active = selectedReciter === r.id;
            return (
              <Pressable
                key={r.id}
                onPress={() => setReciter(r.id)}
                style={[
                  styles.reciterChip,
                  {
                    backgroundColor: active ? theme.primaryLight : theme.card,
                    borderColor: active ? theme.accent : theme.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '800',
                    color: active ? theme.accent : theme.textSecondary,
                  }}
                >
                  {RECITER_NAMES[r.id] || r.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Search Input */}
        <View style={[styles.searchBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Search size={15} color={theme.textSecondary} />
          <TextInput
            placeholder={
              isArabic
                ? 'ابحث باسم السورة، الرقم، أو كلمات من الآيات...'
                : 'Search Surah name, number, or ayah text...'
            }
            placeholderTextColor={theme.textSecondary}
            value={query}
            onChangeText={setQuery}
            style={[styles.searchInput, { color: theme.text }]}
          />
          {searchingAyahs && <ActivityIndicator size="small" color={theme.accent} />}
        </View>

        {/* Navigation Tabs */}
        {!query.trim() && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.tabsScroll}
            contentContainerStyle={{ gap: 5 }}
          >
            {[
              { id: 'surah', labelAr: 'السور', labelEn: 'Surahs' },
              { id: 'juz', labelAr: 'الأجزاء', labelEn: 'Juz' },
              { id: 'hizb', labelAr: 'الأحزاب', labelEn: 'Hizb' },
              { id: 'bookmarks', labelAr: `العلامات (${bookmarks.length})`, labelEn: `Bookmarks (${bookmarks.length})` },
              { id: 'favorites', labelAr: `المفضلة (${favoriteSurahs.length})`, labelEn: `Favorites (${favoriteSurahs.length})` },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setTab(item.id as QuranTab)}
                  style={[
                    styles.tabChip,
                    {
                      backgroundColor: active ? theme.buttonBg : theme.card,
                      borderColor: active ? theme.buttonBg : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontWeight: '800',
                      color: active ? theme.buttonText : theme.text,
                    }}
                  >
                    {isArabic ? item.labelAr : item.labelEn}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Search Results Mode */}
        {query.trim().length > 0 ? (
          <ScrollView contentContainerStyle={{ paddingBottom: 86 }}>
            {filteredSurahs.map((item) => {
              const isFav = favoriteSurahs.includes(item.number);
              return (
                <Pressable
                  key={item.number}
                  onPress={() => onOpenSurah(item.number)}
                  style={[styles.surahRow, { backgroundColor: theme.card, borderColor: theme.border }]}
                >
                  <View style={[styles.numBadge, { backgroundColor: theme.primaryLight }]}>
                    <Text style={[styles.numText, { color: theme.accent }]}>{item.number}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.surahName, { color: theme.text }]}>{item.name}</Text>
                    <Text style={[styles.surahMeta, { color: theme.textSecondary }]}>
                      {item.englishName} · {item.numberOfAyahs} {isArabic ? 'آية' : 'Ayahs'}
                    </Text>
                  </View>
                  <Pressable onPress={() => toggleFavoriteSurah(item.number)} style={styles.favBtn}>
                    <Heart
                      size={18}
                      color={isFav ? '#D4A853' : theme.textSecondary}
                      fill={isFav ? '#D4A853' : 'transparent'}
                    />
                  </Pressable>
                </Pressable>
              );
            })}

            {ayahHits.length > 0 && (
              <>
                <Text style={[styles.subHeading, { color: theme.accent }]}>
                  {isArabic ? `نتائج في الآيات (${ayahHits.length})` : `Matching Ayahs (${ayahHits.length})`}
                </Text>
                {ayahHits.map((hit) => (
                  <Pressable
                    key={`${hit.surahNumber}:${hit.numberInSurah}`}
                    onPress={() => onOpenSurah(hit.surahNumber, hit.numberInSurah)}
                    style={[styles.hitCard, { backgroundColor: theme.card, borderColor: theme.border }]}
                  >
                    <Text style={[styles.hitMeta, { color: theme.accent }]}>
                      {hit.surahName} · {isArabic ? `الآية ${toArabicDigits(hit.numberInSurah)}` : `Ayah ${hit.numberInSurah}`}
                    </Text>
                    <Text style={[styles.hitText, { color: theme.text }]}>{hit.arabicText}</Text>
                  </Pressable>
                ))}
              </>
            )}
          </ScrollView>
        ) : tab === 'surah' ? (
          <FlatList
            data={SURAHS}
            keyExtractor={(item) => String(item.number)}
            contentContainerStyle={{ paddingBottom: 86 }}
            renderItem={({ item }) => {
              const isFav = favoriteSurahs.includes(item.number);
              const isThisPlaying = currentSurah === item.number && isPlaying;
              return (
                <Pressable
                  onPress={() => onOpenSurah(item.number)}
                  style={[styles.surahRow, { backgroundColor: theme.card, borderColor: theme.border }]}
                >
                  <View style={[styles.numBadge, { backgroundColor: theme.primaryLight }]}>
                    <Text style={[styles.numText, { color: theme.accent }]}>{item.number}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.surahName, { color: theme.text }]}>{item.name}</Text>
                    <Text style={[styles.surahMeta, { color: theme.textSecondary }]}>
                      {getSurahTypeLabel(item.revelationType)} · {item.numberOfAyahs}{' '}
                      {isArabic ? 'آية' : 'Ayahs'}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => {
                      if (currentSurah === item.number) {
                        togglePlayPause();
                      } else {
                        playSurah(item.number, selectedReciter);
                      }
                    }}
                    style={[styles.playIconBtn, { backgroundColor: theme.primaryLight }]}
                  >
                    {isThisPlaying ? (
                      <Pause size={15} color={theme.accent} />
                    ) : (
                      <Play size={15} color={theme.accent} />
                    )}
                  </Pressable>

                  <Pressable onPress={() => toggleFavoriteSurah(item.number)} style={styles.favBtn}>
                    <Heart
                      size={18}
                      color={isFav ? '#D4A853' : theme.textSecondary}
                      fill={isFav ? '#D4A853' : 'transparent'}
                    />
                  </Pressable>
                </Pressable>
              );
            }}
          />
        ) : tab === 'juz' ? (
          <FlatList
            data={JUZ_STARTS}
            keyExtractor={(item) => String(item.number)}
            contentContainerStyle={{ paddingBottom: 86 }}
            renderItem={({ item }) => {
              const surah = getSurahByNumber(item.startSurah);
              return (
                <Pressable
                  onPress={() => onOpenSurah(item.startSurah, item.startAyah)}
                  style={[styles.surahRow, { backgroundColor: theme.card, borderColor: theme.border }]}
                >
                  <View style={[styles.numBadge, { backgroundColor: theme.primaryLight }]}>
                    <Text style={[styles.numText, { color: theme.accent }]}>{item.number}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.surahName, { color: theme.text }]}>
                      {isArabic ? `الجزء ${toArabicDigits(item.number)}` : `Juz ${item.number}`}
                    </Text>
                    <Text style={[styles.surahMeta, { color: theme.textSecondary }]}>
                      {surah?.name} · {isArabic ? `الآية ${toArabicDigits(item.startAyah)}` : `Ayah ${item.startAyah}`}
                    </Text>
                  </View>
                </Pressable>
              );
            }}
          />
        ) : tab === 'hizb' ? (
          <FlatList
            data={HIZB_STARTS}
            keyExtractor={(item) => String(item.number)}
            contentContainerStyle={{ paddingBottom: 86 }}
            renderItem={({ item }) => {
              const surah = getSurahByNumber(item.startSurah);
              return (
                <Pressable
                  onPress={() => onOpenSurah(item.startSurah, item.startAyah)}
                  style={[styles.surahRow, { backgroundColor: theme.card, borderColor: theme.border }]}
                >
                  <View style={[styles.numBadge, { backgroundColor: theme.primaryLight }]}>
                    <Text style={[styles.numText, { color: theme.accent }]}>{item.number}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.surahName, { color: theme.text }]}>
                      {isArabic ? `الحزب ${toArabicDigits(item.number)}` : `Hizb ${item.number}`}
                    </Text>
                    <Text style={[styles.surahMeta, { color: theme.textSecondary }]}>
                      {surah?.name} · {isArabic ? `الآية ${toArabicDigits(item.startAyah)}` : `Ayah ${item.startAyah}`}
                    </Text>
                  </View>
                </Pressable>
              );
            }}
          />
        ) : tab === 'bookmarks' ? (
          <FlatList
            data={bookmarks}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: 86 }}
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                {isArabic ? 'لا توجد علامات مرجعية محفوظة بعد' : 'No bookmarks saved yet'}
              </Text>
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => onOpenSurah(item.surahNumber, item.ayahNumber)}
                style={[styles.surahRow, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                <Bookmark size={18} color={theme.accent} fill={theme.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.surahName, { color: theme.text }]}>{item.surahName}</Text>
                  <Text style={[styles.surahMeta, { color: theme.textSecondary }]}>
                    {isArabic ? `الآية ${toArabicDigits(item.ayahNumber)}` : `Ayah ${item.ayahNumber}`}
                  </Text>
                </View>
                <Pressable onPress={() => removeBookmark(item.id)} style={{ padding: 6 }}>
                  <Trash2 size={16} color="#F43F5E" />
                </Pressable>
              </Pressable>
            )}
          />
        ) : (
          <FlatList
            data={favoriteSurahItems}
            keyExtractor={(item) => String(item.number)}
            contentContainerStyle={{ paddingBottom: 86 }}
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                {isArabic ? 'لم تضف أي سورة إلى المفضلة بعد' : 'No favorite surahs yet'}
              </Text>
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => onOpenSurah(item.number)}
                style={[styles.surahRow, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                <View style={[styles.numBadge, { backgroundColor: theme.primaryLight }]}>
                  <Text style={[styles.numText, { color: theme.accent }]}>{item.number}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.surahName, { color: theme.text }]}>{item.name}</Text>
                  <Text style={[styles.surahMeta, { color: theme.textSecondary }]}>
                    {item.englishName} · {item.numberOfAyahs} {isArabic ? 'آية' : 'Ayahs'}
                  </Text>
                </View>
                <Pressable onPress={() => toggleFavoriteSurah(item.number)} style={styles.favBtn}>
                  <Heart size={18} color="#D4A853" fill="#D4A853" />
                </Pressable>
              </Pressable>
            )}
          />
        )}
      </View>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 10, paddingTop: 4 },
  title: { fontSize: 16, fontWeight: '900', marginBottom: 6 },
  resumeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: 12,
    borderWidth: 1.2,
    marginBottom: 6,
  },
  resumeLabel: { fontSize: 9.5, fontWeight: '800' },
  resumeTitle: { fontSize: 12, fontWeight: '800', marginTop: 1 },
  reciterScroll: { maxHeight: 29, marginBottom: 6 },
  reciterChip: {
    height: 26,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 6,
  },
  searchInput: { flex: 1, paddingVertical: 6, fontSize: 11 },
  tabsScroll: { maxHeight: 30, marginBottom: 6 },
  tabChip: {
    height: 27,
    paddingHorizontal: 9,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
  },
  surahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 5,
  },
  numBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numText: { fontSize: 11, fontWeight: '900' },
  surahName: { fontSize: 12.5, fontWeight: '800' },
  surahMeta: { fontSize: 10, marginTop: 1 },
  playIconBtn: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favBtn: { padding: 4 },
  subHeading: { fontSize: 11, fontWeight: '800', marginVertical: 6 },
  hitCard: {
    padding: 9,
    borderRadius: 11,
    borderWidth: 1,
    marginBottom: 5,
    gap: 3,
  },
  hitMeta: { fontSize: 10, fontWeight: '800' },
  hitText: { fontSize: 12.5, lineHeight: 21, textAlign: 'right' },
  emptyText: { textAlign: 'center', marginTop: 24, fontSize: 11.5, fontWeight: '700' },
});
