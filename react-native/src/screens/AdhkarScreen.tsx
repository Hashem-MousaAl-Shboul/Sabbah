import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  CircleDot,
  Heart,
  Minus,
  Pause,
  Play,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  X,
} from 'lucide-react-native';
import { ThemedBackground } from '@/components/ThemedBackground';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useAdhkarCountsStore } from '@/providers/AdhkarCountsProvider';
import { useFavoritesStore } from '@/hooks/useFavoritesStore';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useDialog } from '@/providers/DialogProvider';
import { ADHKAR_LIST, DHIKR_CATEGORIES } from '@/constants/dhikr';
import { hapticService } from '@/utils/hapticService';
import {
  adhkarAudioService,
  type AdhkarAudioSource,
  type AdhkarAudioState,
  type AdhkarQueueItem,
} from '@/utils/adhkarAudioService';

const SPEED_OPTIONS = [0.75, 0.9, 1.0, 1.15];

function getSourceBadge(source: AdhkarAudioSource, isArabic: boolean): string {
  if (source === 'sudais_quran') {
    return isArabic ? 'الشيخ السديس' : 'Al-Sudais';
  }
  if (source === 'hisn_mp3') {
    return isArabic ? 'حصن المسلم' : 'Hisn Al-Muslim';
  }
  return isArabic ? 'نطق عربي' : 'Arabic Voice';
}

export function AdhkarScreen() {
  const theme = useTheme();
  const { currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const {
    counts,
    incrementAdhkar,
    decrementAdhkar,
    resetAdhkar,
    resetAllAdhkarCounts,
  } = useAdhkarCountsStore();
  const { isFavorite, toggleFavorite } = useFavoritesStore();
  const { settings, saveDhikrPreset } = useTasbihStore();
  const { showConfirm, showToast } = useDialog();
  const router = useRouter();

  const [category, setCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [speed, setSpeed] = useState<number>(settings.ttsSpeed || 1.0);
  const [audioState, setAudioState] = useState<AdhkarAudioState>(() =>
    adhkarAudioService.getState()
  );

  useEffect(() => {
    const unsub = adhkarAudioService.subscribe(setAudioState);
    return unsub;
  }, []);

  const categories = useMemo(
    () => [
      ...DHIKR_CATEGORIES,
      {
        id: 'favorites',
        name: 'Favorites',
        nameArabic: 'المفضلة',
        icon: 'heart',
      },
    ],
    []
  );

  const items = useMemo(() => {
    let base = ADHKAR_LIST;
    if (category === 'favorites') {
      base = base.filter((a) => isFavorite(a.id));
    } else if (category !== 'all') {
      base = base.filter((a) => a.category === category);
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (a) =>
        (a.title && a.title.toLowerCase().includes(q)) ||
        a.arabicText.toLowerCase().includes(q)
    );
  }, [category, searchQuery, isFavorite]);

  const queueItems = useMemo<AdhkarQueueItem[]>(
    () =>
      items.map((item) => ({
        id: item.id,
        arabicText: item.arabicText,
        title: item.title,
      })),
    [items]
  );

  const completedCount = useMemo(
    () =>
      items.filter((item) => {
        const target = item.repeatCount ?? 1;
        return (counts[item.id] ?? 0) >= target;
      }).length,
    [items, counts]
  );

  const progressPct =
    items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const bodyFontSize =
    settings.fontSize === 'small' ? 13 : settings.fontSize === 'large' ? 17 : 14.5;
  const bodyLineHeight =
    settings.fontSize === 'small' ? 22 : settings.fontSize === 'large' ? 29 : 25;

  const isGolden = theme.isGolden;
  const activeChipText = isGolden ? '#0B0A07' : '#173B2D';

  const handlePlayAll = () => {
    if (queueItems.length === 0) return;
    if (audioState.isPlaying || audioState.isLoading) {
      adhkarAudioService.stop();
      return;
    }
    adhkarAudioService.playPlaylist(queueItems, {
      startIndex: 0,
      ttsSpeed: speed,
    });
  };

  const handleStepSpeed = (nextSpeed: number) => {
    setSpeed(nextSpeed);
    adhkarAudioService.setPlaybackSpeed(nextSpeed);
  };

  return (
    <ThemedBackground>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: theme.text }]}>
              {isArabic ? 'حصن المسلم والأذكار' : 'Hisn Al-Muslim & Adhkar'}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {isArabic
                ? `اكتمل ${completedCount} من ${items.length} (${progressPct}٪)`
                : `${completedCount} of ${items.length} completed (${progressPct}%)`}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={handlePlayAll}
              style={[
                styles.playAllBtn,
                {
                  backgroundColor:
                    audioState.isPlaying || audioState.isLoading
                      ? theme.accent
                      : theme.buttonBg,
                },
              ]}
            >
              {audioState.isPlaying || audioState.isLoading ? (
                <Square
                  size={11}
                  color={audioState.isPlaying ? activeChipText : theme.buttonText}
                  fill={audioState.isPlaying ? activeChipText : theme.buttonText}
                />
              ) : (
                <Play size={11} color={theme.buttonText} fill={theme.buttonText} />
              )}
              <Text
                style={[
                  styles.playAllText,
                  {
                    color:
                      audioState.isPlaying || audioState.isLoading
                        ? activeChipText
                        : theme.buttonText,
                  },
                ]}
              >
                {audioState.isPlaying || audioState.isLoading
                  ? isArabic
                    ? 'إيقاف'
                    : 'Stop'
                  : isArabic
                    ? 'تشغيل الكل'
                    : 'Play All'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                showConfirm({
                  title: isArabic ? 'تصفير عدادات الأذكار' : 'Reset Adhkar Counts',
                  message: isArabic
                    ? 'هل تريد تصفير جميع عدادات الأذكار الحالية؟'
                    : 'Reset all adhkar repetition counters?',
                  onConfirm: () => {
                    resetAllAdhkarCounts();
                    showToast(isArabic ? 'تم التصفير' : 'Counts reset', 'success');
                  },
                })
              }
              style={[
                styles.resetAllBtn,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <RotateCcw size={13} color={theme.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Progress Track */}
        <View style={[styles.progressTrack, { backgroundColor: theme.progressTrack }]}>
          <View
            style={[
              styles.progressFill,
              { width: `${progressPct}%`, backgroundColor: theme.accent },
            ]}
          />
        </View>

        {/* Search Input */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Search size={14} color={theme.textSecondary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={isArabic ? 'ابحث في الأذكار...' : 'Search adhkar...'}
            placeholderTextColor={theme.textSecondary}
            style={[styles.searchInput, { color: theme.text }]}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')} style={{ padding: 3 }}>
              <X size={13} color={theme.textSecondary} />
            </Pressable>
          )}
        </View>

        {/* Category Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.catScroll}
          contentContainerStyle={{ paddingBottom: 3 }}
        >
          {categories.map((cat) => {
            const active = cat.id === category;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setCategory(cat.id)}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: active ? theme.accent : theme.card,
                    borderColor: active ? theme.accent : theme.border,
                  },
                ]}
              >
                <Text style={[styles.catText, { color: active ? activeChipText : theme.text }]}>
                  {isArabic ? cat.nameArabic : cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Active Audio Playback Bar */}
        {(audioState.activeId !== null || audioState.isLoading) && (
          <View
            style={[
              styles.audioBar,
              { backgroundColor: theme.cardElevated, borderColor: theme.accent },
            ]}
          >
            <View style={styles.audioTopRow}>
              <View style={styles.audioTitleWrap}>
                <Volume2 size={14} color={theme.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.audioTitle, { color: theme.text }]} numberOfLines={1}>
                    {audioState.activeTitle || (isArabic ? 'تشغيل الأذكار' : 'Playing Dhikr')}
                  </Text>
                  <Text style={[styles.audioSub, { color: theme.textSecondary }]}>
                    {getSourceBadge(audioState.source, isArabic)}
                    {audioState.queueCount > 1
                      ? ` · ${audioState.queueIndex + 1}/${audioState.queueCount}`
                      : ''}
                  </Text>
                </View>
              </View>

              <View style={styles.audioControls}>
                {audioState.queueCount > 1 && (
                  <Pressable
                    onPress={() => adhkarAudioService.playPrevious()}
                    style={styles.audioIconBtn}
                  >
                    <SkipBack size={13} color={theme.text} />
                  </Pressable>
                )}
                <Pressable
                  onPress={() => adhkarAudioService.stop()}
                  style={[styles.audioStopBtn, { backgroundColor: theme.accent }]}
                >
                  <Pause size={12} color={activeChipText} fill={activeChipText} />
                </Pressable>
                {audioState.queueCount > 1 && (
                  <Pressable
                    onPress={() => adhkarAudioService.playNext()}
                    style={styles.audioIconBtn}
                  >
                    <SkipForward size={13} color={theme.text} />
                  </Pressable>
                )}
              </View>
            </View>

            <View style={styles.speedRow}>
              {SPEED_OPTIONS.map((opt) => {
                const active = Math.abs(speed - opt) < 0.02;
                return (
                  <Pressable
                    key={opt}
                    onPress={() => handleStepSpeed(opt)}
                    style={[
                      styles.speedChip,
                      {
                        borderColor: active ? theme.accent : theme.border,
                        backgroundColor: active ? theme.primaryLight : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.speedText,
                        { color: active ? theme.accent : theme.textSecondary },
                      ]}
                    >
                      {opt}x
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* List */}
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 86 }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                {category === 'favorites'
                  ? isArabic
                    ? 'لم تضف أي أذكار إلى المفضلة بعد'
                    : 'No favorite adhkar yet'
                  : isArabic
                    ? 'لا توجد أذكار مطابقة لبحثك'
                    : 'No matching adhkar found'}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const target = item.repeatCount ?? 1;
            const current = counts[item.id] ?? 0;
            const done = current >= target;
            const fav = isFavorite(item.id);
            const isPlayingThis = audioState.activeId === item.id;

            return (
              <Pressable
                onPress={() => {
                  if (settings.vibration) {
                    hapticService.trigger(current + 1 >= target ? 'complete' : 'tap');
                  }
                  incrementAdhkar(item.id, target);
                }}
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.card,
                    borderColor: isPlayingThis
                      ? theme.accent
                      : done
                        ? '#2D8B6F'
                        : theme.border,
                  },
                ]}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleRow}>
                    {done && <CheckCircle2 size={15} color="#2D8B6F" />}
                    <Text style={[styles.cardTitle, { color: theme.accent }]} numberOfLines={1}>
                      {item.title}
                    </Text>
                  </View>

                  <View style={styles.cardTopActions}>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        adhkarAudioService.togglePlay(item.id, item.arabicText, {
                          title: item.title,
                          ttsSpeed: speed,
                          queue: queueItems,
                        });
                      }}
                      style={[
                        styles.miniBtn,
                        {
                          backgroundColor: isPlayingThis ? theme.accent : 'transparent',
                          borderColor: isPlayingThis ? theme.accent : theme.border,
                        },
                      ]}
                    >
                      {isPlayingThis ? (
                        <Square size={13} color={activeChipText} fill={activeChipText} />
                      ) : (
                        <Volume2 size={14} color={theme.accent} />
                      )}
                    </Pressable>

                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        toggleFavorite(item.id);
                      }}
                      style={[styles.miniBtn, { borderColor: theme.border }]}
                    >
                      <Heart
                        size={14}
                        color={fav ? '#E05A5A' : theme.textSecondary}
                        fill={fav ? '#E05A5A' : 'none'}
                      />
                    </Pressable>

                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        resetAdhkar(item.id);
                      }}
                      style={[styles.miniBtn, { borderColor: theme.border }]}
                    >
                      <RotateCcw size={13} color={theme.textSecondary} />
                    </Pressable>
                  </View>
                </View>

                <Text
                  style={[
                    styles.cardBody,
                    { color: theme.text, fontSize: bodyFontSize, lineHeight: bodyLineHeight },
                  ]}
                >
                  {item.arabicText}
                </Text>

                <View style={styles.footer}>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      decrementAdhkar(item.id);
                    }}
                    disabled={current <= 0}
                    style={[
                      styles.decBtn,
                      { borderColor: theme.border, opacity: current > 0 ? 1 : 0.4 },
                    ]}
                  >
                    <Minus size={14} color={theme.textSecondary} />
                  </Pressable>

                  <View style={styles.footerActions}>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        const shortTitle = (item.title || item.arabicText.slice(0, 40)).trim();
                        saveDhikrPreset(
                          {
                            arabicText:
                              item.arabicText.length <= 120 ? item.arabicText : shortTitle,
                            transliteration: shortTitle,
                            translation: item.category,
                            targetCount: Math.max(1, target),
                            color: '#2D8B6F',
                            category: item.category,
                          },
                          true
                        );
                        showToast(
                          isArabic
                            ? `تم التفعيل في المسبحة (${target}×)`
                            : `Activated in Tasbih (${target}×)`,
                          'success'
                        );
                        router.push('/(tabs)');
                      }}
                      style={[
                        styles.toTasbihBtn,
                        { backgroundColor: theme.primaryLight, borderColor: theme.border },
                      ]}
                    >
                      <CircleDot size={12} color={theme.accent} />
                      <Text style={[styles.toTasbihText, { color: theme.accent }]}>
                        {isArabic ? 'للمسبحة' : 'Tasbih'}
                      </Text>
                    </Pressable>

                    <View
                      style={[
                        styles.countPill,
                        {
                          backgroundColor: done ? 'rgba(45,139,111,0.2)' : theme.primaryLight,
                        },
                      ]}
                    >
                      <Text style={[styles.countText, { color: done ? '#2D8B6F' : theme.accent }]}>
                        {current} / {target}
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            );
          }}
        />
      </View>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 10, paddingTop: 4 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 5,
  },
  title: { fontSize: 15.5, fontWeight: '900' },
  subtitle: { fontSize: 10, fontWeight: '600', marginTop: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  playAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  playAllText: { fontSize: 10, fontWeight: '800' },
  resetAllBtn: {
    width: 27,
    height: 27,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 3.5,
    borderRadius: 99,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: { height: '100%', borderRadius: 99 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    height: 32,
    marginBottom: 6,
  },
  searchInput: { flex: 1, fontSize: 11, textAlign: 'right' },
  catScroll: { maxHeight: 32, marginBottom: 6 },
  catChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
    borderWidth: 1,
    marginRight: 5,
    height: 27,
    justifyContent: 'center',
  },
  catText: { fontSize: 10, fontWeight: '800' },
  audioBar: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 7,
    marginBottom: 6,
    gap: 5,
  },
  audioTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },
  audioTitleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  audioTitle: { fontSize: 10.5, fontWeight: '800' },
  audioSub: { fontSize: 9, marginTop: 1 },
  audioControls: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  audioIconBtn: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioStopBtn: {
    width: 25,
    height: 25,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedRow: { flexDirection: 'row', gap: 4 },
  speedChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    borderWidth: 1,
  },
  speedText: { fontSize: 9.5, fontWeight: '800' },
  emptyBox: { paddingVertical: 24, alignItems: 'center' },
  emptyText: { fontSize: 11.5, fontWeight: '700' },
  card: {
    padding: 10,
    borderRadius: 13,
    borderWidth: 1.1,
    marginBottom: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    gap: 5,
  },
  cardTitleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardTitle: { fontSize: 11, fontWeight: '800', flexShrink: 1 },
  cardTopActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  miniBtn: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { textAlign: 'right', fontWeight: '600' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  decBtn: {
    width: 25,
    height: 25,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toTasbihBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  toTasbihText: { fontSize: 10, fontWeight: '800' },
  countPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  countText: { fontSize: 10.5, fontWeight: '800' },
});
