import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { BellRing, Pause, Play, X } from 'lucide-react-native';
import { useAdhanStore } from '@/hooks/useAdhanStore';
import { useQuranAudio } from '@/hooks/useQuranAudio';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTheme } from '@/theme/useTheme';
import { formatAudioClock, getMuezzinById } from '@/utils/adhanAudioService';

interface AdhanMiniPlayerProps {
  onOpenAdhan: () => void;
  hidden?: boolean;
  baseBottomOffset?: number;
}

export function AdhanMiniPlayer({
  onOpenAdhan,
  hidden = false,
  baseBottomOffset = 64,
}: AdhanMiniPlayerProps) {
  const {
    isAdhanPlaying,
    isAdhanPaused,
    isAdhanLoading,
    playingMuezzinId,
    adhanCurrentTime,
    adhanDuration,
    toggleMuezzinPlayback,
    stopAdhan,
  } = useAdhanStore();
  const { currentSurah } = useQuranAudio();
  const { currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const theme = useTheme();

  if (
    hidden ||
    !playingMuezzinId ||
    (!isAdhanPlaying && !isAdhanPaused && !isAdhanLoading)
  ) {
    return null;
  }

  const muezzin = getMuezzinById(playingMuezzinId);
  const progressPct =
    adhanDuration > 0 ? Math.min(100, (adhanCurrentTime / adhanDuration) * 100) : 0;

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

  const bottomOffset = currentSurah ? baseBottomOffset + 54 : baseBottomOffset;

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
          <Pressable onPress={onOpenAdhan} style={styles.infoTap}>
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
              <BellRing size={15} color={accentFill} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: titleColor }]} numberOfLines={1}>
                {isArabic ? muezzin.nameAr : muezzin.nameEn}
              </Text>
              <Text style={[styles.subtitle, { color: subColor }]} numberOfLines={1}>
                {isAdhanLoading
                  ? isArabic
                    ? 'جاري تحميل الأذان...'
                    : 'Loading Adhan...'
                  : adhanDuration > 0
                    ? `${formatAudioClock(adhanCurrentTime)} / ${formatAudioClock(adhanDuration)}`
                    : isArabic
                      ? muezzin.originAr
                      : muezzin.originEn}
              </Text>
            </View>
          </Pressable>

          <View style={styles.controls}>
            <Pressable
              onPress={() => void toggleMuezzinPlayback(muezzin.id)}
              style={[styles.playBtn, { backgroundColor: accentFill }]}
              accessibilityLabel={
                isAdhanPlaying
                  ? isArabic
                    ? 'إيقاف مؤقت'
                    : 'Pause'
                  : isArabic
                    ? 'تشغيل'
                    : 'Play'
              }
            >
              {isAdhanLoading ? (
                <ActivityIndicator size="small" color={accentText} />
              ) : isAdhanPlaying ? (
                <Pause size={13} color={accentText} fill={accentText} />
              ) : (
                <Play size={13} color={accentText} fill={accentText} />
              )}
            </Pressable>

            <Pressable onPress={stopAdhan} style={styles.iconBtn}>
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
    zIndex: 31,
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
  controls: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  playBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: {
    width: 26,
    height: 28,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
