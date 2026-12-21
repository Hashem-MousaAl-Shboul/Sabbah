import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { BookOpenText, Pause, Play, Repeat, Repeat1, SkipBack, SkipForward, X } from 'lucide-react-native';
import { useQuranAudio } from '@/hooks/useQuranAudio';
import { useReciterStore } from '@/hooks/useReciterStore';
import { RECITER_NAMES } from '@/utils/ttsService';
import { toArabicDigits } from '@/utils/quranApi';
import { getSurahByNumber } from '@/utils/quranData';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTheme } from '@/theme/useTheme';

interface QuranMiniPlayerProps {
  onOpenReader: (surahNumber: number) => void;
  bottomOffset?: number;
}

export function QuranMiniPlayer({ onOpenReader, bottomOffset = 64 }: QuranMiniPlayerProps) {
  const {
    currentSurah,
    currentAyah,
    totalAyahs,
    isPlaying,
    isLoading,
    position,
    duration,
    repeatMode,
    togglePlayPause,
    prevAyah,
    nextAyah,
    toggleRepeatMode,
    stop,
  } = useQuranAudio();
  const { selectedReciter } = useReciterStore();
  const { t } = useLanguageStore();
  const theme = useTheme();

  if (!currentSurah) return null;

  const surah = getSurahByNumber(currentSurah);
  const ayahFraction = duration > 0 ? Math.min(1, position / duration) : 0;
  const progressPct =
    totalAyahs > 0 && currentAyah
      ? Math.min(100, ((currentAyah - 1 + ayahFraction) / totalAyahs) * 100)
      : duration > 0
        ? Math.min(100, (position / duration) * 100)
        : 0;

  const isGolden = theme.isGolden;
  const isDarkLike = theme.isDarkLike;

  const bg = isGolden
    ? 'rgba(26, 22, 12, 0.97)'
    : isDarkLike
      ? 'rgba(27, 67, 50, 0.96)'
      : 'rgba(255, 255, 255, 0.97)';
  const borderCol = isGolden
    ? '#F5C451'
    : isDarkLike
      ? 'rgba(212, 168, 83, 0.35)'
      : '#D9E1DC';
  const titleColor = isGolden ? '#FFF7DF' : isDarkLike ? '#FFFFFF' : '#1B4332';
  const subColor = isGolden ? '#F5C451' : isDarkLike ? '#DCEBE4' : '#5D6F66';
  const accentFill = isGolden ? '#FFD166' : '#D4A853';
  const accentText = isGolden ? '#0B0A07' : '#173B2D';

  return (
    <View style={[styles.container, { bottom: bottomOffset }]}>
      <View style={[styles.card, { backgroundColor: bg, borderColor: borderCol }]}>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${progressPct}%`, backgroundColor: accentFill },
            ]}
          />
        </View>

        <View style={styles.row}>
          <Pressable
            onPress={() => onOpenReader(currentSurah)}
            style={styles.infoTap}
          >
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: isGolden
                    ? 'rgba(245, 196, 81, 0.22)'
                    : 'rgba(212, 168, 83, 0.2)',
                },
              ]}
            >
              <BookOpenText size={15} color={accentFill} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: titleColor }]} numberOfLines={1}>
                {t('surah')} {surah?.name ?? currentSurah}
              </Text>
              <Text style={[styles.subtitle, { color: subColor }]} numberOfLines={1}>
                {RECITER_NAMES[selectedReciter]}
                {currentAyah && totalAyahs > 0
                  ? ` · الآية ${toArabicDigits(currentAyah)} / ${toArabicDigits(totalAyahs)}`
                  : ''}
              </Text>
            </View>
          </Pressable>

          <View style={styles.controls}>
            <Pressable onPress={prevAyah} style={styles.iconBtn}>
              <SkipBack size={13} color={subColor} />
            </Pressable>

            <Pressable
              onPress={togglePlayPause}
              style={[styles.playBtn, { backgroundColor: accentFill }]}
              accessibilityLabel={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={accentText} />
              ) : isPlaying ? (
                <Pause size={13} color={accentText} fill={accentText} />
              ) : (
                <Play size={13} color={accentText} fill={accentText} />
              )}
            </Pressable>

            <Pressable onPress={nextAyah} style={styles.iconBtn}>
              <SkipForward size={13} color={subColor} />
            </Pressable>

            <Pressable onPress={toggleRepeatMode} style={styles.iconBtn}>
              {repeatMode === 'ayah' ? (
                <Repeat1 size={13} color={accentFill} />
              ) : (
                <Repeat
                  size={13}
                  color={repeatMode === 'surah' ? accentFill : subColor}
                />
              )}
            </Pressable>

            <Pressable onPress={stop} style={styles.iconBtn}>
              <X size={13} color={subColor} />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 10,
    right: 10,
    zIndex: 30,
  },
  card: {
    borderRadius: 13,
    borderWidth: 1,
    overflow: 'hidden',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  progressTrack: {
    width: '100%',
    height: 2.5,
    backgroundColor: 'rgba(0,0,0,0.16)',
  },
  progressFill: { height: '100%' },
  row: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },
  infoTap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 11, fontWeight: '800' },
  subtitle: { fontSize: 9.5, marginTop: 1 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  playBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: {
    width: 24,
    height: 28,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
