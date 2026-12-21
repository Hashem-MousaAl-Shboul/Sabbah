import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AudioLines,
  ChevronDown,
  ChevronUp,
  Headphones,
  Minus,
  Pause,
  Play,
  Plus,
  X,
} from 'lucide-react-native';
import { useTheme } from '@/theme/useTheme';
import { hapticService } from '@/utils/hapticService';
import {
  TASBIH_CHANT_OPTIONS,
  tasbihLoopService,
  type TasbihLoopMode,
  type TasbihLoopPace,
  type TasbihLoopState,
} from '@/utils/tasbihLoopService';

interface TasbihFocusAudioBarProps {
  activeDhikrArabic: string;
  activeDhikrTransliteration?: string;
  isArabic: boolean;
  vibrationEnabled: boolean;
}

export function TasbihFocusAudioBar({
  activeDhikrArabic,
  activeDhikrTransliteration,
  isArabic,
  vibrationEnabled,
}: TasbihFocusAudioBarProps) {
  const theme = useTheme();
  const isGolden = theme.isGolden;
  const isDarkLike = theme.isDarkLike;

  const [loopState, setLoopState] = useState<TasbihLoopState>(() =>
    tasbihLoopService.getState()
  );
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    return tasbihLoopService.subscribe(setLoopState);
  }, []);

  useEffect(() => {
    tasbihLoopService.setActiveDhikrContext(
      activeDhikrArabic,
      activeDhikrTransliteration
    );
  }, [activeDhikrArabic, activeDhikrTransliteration]);

  useEffect(() => {
    return () => {
      tasbihLoopService.stop();
    };
  }, []);

  const surfaceBg = isGolden
    ? 'rgba(18, 15, 8, 0.9)'
    : isDarkLike
      ? 'rgba(23, 28, 41, 0.9)'
      : 'rgba(255, 250, 244, 0.92)';
  const surfaceBorder = isGolden
    ? 'rgba(245, 196, 81, 0.42)'
    : isDarkLike
      ? 'rgba(212, 168, 83, 0.30)'
      : 'rgba(130, 88, 58, 0.24)';

  const accentBg = isGolden ? '#F5C451' : isDarkLike ? '#D4A853' : '#B95729';
  const accentText = isDarkLike ? '#0B0A07' : '#FFFDF9';
  const mutedText = isGolden
    ? 'rgba(255, 240, 200, 0.72)'
    : isDarkLike
      ? 'rgba(226, 232, 240, 0.72)'
      : 'rgba(85, 50, 32, 0.72)';
  const subtleBtnBg = isGolden
    ? 'rgba(245, 196, 81, 0.14)'
    : isDarkLike
      ? 'rgba(255, 255, 255, 0.08)'
      : 'rgba(185, 87, 41, 0.10)';
  const subtleBorder = isGolden
    ? 'rgba(245, 196, 81, 0.25)'
    : isDarkLike
      ? 'rgba(212, 168, 83, 0.22)'
      : 'rgba(130, 88, 58, 0.18)';

  const volumePct = Math.round(loopState.volume * 100);
  const currentOption = TASBIH_CHANT_OPTIONS.find(
    (c) => c.id === loopState.chantId
  );

  const displayTitle =
    loopState.chantId === 'tasbih_cycle' && loopState.isPlaying
      ? isArabic
        ? loopState.currentPhraseAr
        : loopState.currentPhraseEn
      : isArabic
        ? loopState.chantId === 'active'
          ? loopState.currentPhraseAr
          : currentOption?.labelAr || loopState.currentPhraseAr
        : loopState.chantId === 'active'
          ? loopState.currentPhraseEn
          : currentOption?.labelEn || loopState.currentPhraseEn;

  const modeLabel = (mode: TasbihLoopMode) => {
    if (mode === 'voice_ambient') {
      return isArabic ? 'صوت + هدوء' : 'Voice + Tone';
    }
    if (mode === 'voice') {
      return isArabic ? 'صوت خافت' : 'Voice Only';
    }
    return isArabic ? 'نغمة هادئة' : 'Ambient';
  };

  const paceLabel = (pace: TasbihLoopPace) => {
    if (pace === 'slow') return isArabic ? 'بطيء' : 'Slow';
    if (pace === 'calm') return isArabic ? 'هادئ' : 'Calm';
    return isArabic ? 'منتظم' : 'Steady';
  };

  const triggerHaptic = () => {
    if (vibrationEnabled) {
      hapticService.trigger('select');
    }
  };

  const stepVolume = (deltaPct: number) => {
    triggerHaptic();
    const next = Math.max(5, Math.min(85, volumePct + deltaPct));
    tasbihLoopService.setVolume(next / 100);
  };

  return (
    <View style={styles.wrap}>
      {isExpanded && (
        <View
          style={[
            styles.panel,
            { backgroundColor: surfaceBg, borderColor: surfaceBorder },
          ]}
        >
          <View style={styles.panelHeader}>
            <View style={styles.panelTitleRow}>
              <View style={[styles.iconBox, { backgroundColor: subtleBtnBg }]}>
                <Headphones size={14} color={accentBg} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.panelTitle, { color: theme.text }]} numberOfLines={1}>
                  {isArabic ? 'التكرار الصوتي الهادئ للتركيز' : 'Focus Chant Audio Loop'}
                </Text>
                <Text style={[styles.panelSub, { color: mutedText }]} numberOfLines={1}>
                  {isArabic
                    ? 'صوت خافت يعينك على الخشوع أثناء التسبيح'
                    : 'Soft chant loop for mindful focus'}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => setIsExpanded(false)}
              style={styles.closeBtn}
              accessibilityLabel={isArabic ? 'إغلاق' : 'Close'}
            >
              <X size={14} color={theme.text} />
            </Pressable>
          </View>

          <Text style={[styles.sectionLabel, { color: mutedText }]}>
            {isArabic ? 'اختر الذكر المتكرر' : 'Select Chant'}
          </Text>
          <View style={styles.chantGrid}>
            {TASBIH_CHANT_OPTIONS.map((option) => {
              const selected = loopState.chantId === option.id;
              const isWide = option.id === 'tasbih_cycle';
              return (
                <Pressable
                  key={option.id}
                  onPress={() => {
                    triggerHaptic();
                    tasbihLoopService.setChant(option.id);
                  }}
                  style={[
                    styles.chantBtn,
                    isWide && styles.chantBtnWide,
                    {
                      backgroundColor: selected ? accentBg : subtleBtnBg,
                      borderColor: selected ? accentBg : subtleBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chantText,
                      { color: selected ? accentText : theme.text },
                    ]}
                    numberOfLines={1}
                  >
                    {isArabic ? option.labelAr : option.labelEn}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.sectionLabel, { color: mutedText }]}>
            {isArabic ? 'نمط الصوت' : 'Audio Style'}
          </Text>
          <View style={styles.threeCol}>
            {(['voice_ambient', 'voice', 'ambient'] as TasbihLoopMode[]).map((mode) => {
              const selected = loopState.mode === mode;
              return (
                <Pressable
                  key={mode}
                  onPress={() => {
                    triggerHaptic();
                    tasbihLoopService.setMode(mode);
                  }}
                  style={[
                    styles.colBtn,
                    {
                      backgroundColor: selected ? accentBg : subtleBtnBg,
                      borderColor: selected ? accentBg : subtleBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.colBtnText,
                      { color: selected ? accentText : theme.text },
                    ]}
                    numberOfLines={1}
                  >
                    {modeLabel(mode)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.bottomControls, { borderTopColor: subtleBorder }]}>
            <View style={{ flex: 1 }}>
              <View style={styles.volLabelRow}>
                <Text style={[styles.sectionLabel, { color: mutedText, marginBottom: 0 }]}>
                  {isArabic ? 'مستوى الصوت' : 'Volume'}
                </Text>
                <Text style={[styles.volPct, { color: accentBg }]}>{volumePct}%</Text>
              </View>
              <View style={styles.volStepper}>
                <Pressable
                  onPress={() => stepVolume(-10)}
                  style={[styles.stepBtn, { borderColor: subtleBorder, backgroundColor: subtleBtnBg }]}
                >
                  <Minus size={14} color={theme.text} />
                </Pressable>
                <View style={[styles.volBarTrack, { backgroundColor: subtleBtnBg }]}>
                  <View
                    style={[
                      styles.volBarFill,
                      {
                        width: `${Math.round(((volumePct - 5) / 80) * 100)}%`,
                        backgroundColor: accentBg,
                      },
                    ]}
                  />
                </View>
                <Pressable
                  onPress={() => stepVolume(10)}
                  style={[styles.stepBtn, { borderColor: subtleBorder, backgroundColor: subtleBtnBg }]}
                >
                  <Plus size={14} color={theme.text} />
                </Pressable>
              </View>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionLabel, { color: mutedText }]}>
                {isArabic ? 'إيقاع التكرار' : 'Breath Pace'}
              </Text>
              <View style={styles.threeCol}>
                {(['slow', 'calm', 'steady'] as TasbihLoopPace[]).map((pace) => {
                  const selected = loopState.pace === pace;
                  return (
                    <Pressable
                      key={pace}
                      onPress={() => {
                        triggerHaptic();
                        tasbihLoopService.setPace(pace);
                      }}
                      style={[
                        styles.paceBtn,
                        {
                          backgroundColor: selected ? accentBg : subtleBtnBg,
                          borderColor: selected ? accentBg : subtleBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.colBtnText,
                          { color: selected ? accentText : theme.text },
                        ]}
                      >
                        {paceLabel(pace)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </View>
      )}

      <View
        style={[
          styles.strip,
          { backgroundColor: surfaceBg, borderColor: surfaceBorder },
        ]}
      >
        <View style={styles.stripLeft}>
          <Pressable
            onPress={() => {
              triggerHaptic();
              void tasbihLoopService.toggle();
            }}
            style={[
              styles.playBtn,
              {
                backgroundColor: loopState.isPlaying ? accentBg : subtleBtnBg,
              },
            ]}
            accessibilityLabel={
              loopState.isPlaying
                ? isArabic
                  ? 'إيقاف صوت الذكر'
                  : 'Pause chant'
                : isArabic
                  ? 'تشغيل صوت ذكر هادئ'
                  : 'Play chant'
            }
          >
            {loopState.isPlaying ? (
              <Pause size={13} color={accentText} fill={accentText} />
            ) : (
              <Play size={13} color={accentBg} fill={accentBg} />
            )}
          </Pressable>

          <Pressable
            onPress={() => {
              triggerHaptic();
              setIsExpanded((prev) => !prev);
            }}
            style={styles.stripInfo}
          >
            <AudioLines
              size={13}
              color={loopState.isPlaying ? accentBg : theme.textSecondary}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.stripTitle, { color: theme.text }]} numberOfLines={1}>
                {loopState.isPlaying
                  ? displayTitle
                  : isArabic
                    ? 'صوت ذكر هادئ للتركيز'
                    : 'Relaxing Focus Chant'}
              </Text>
              <Text style={[styles.stripSub, { color: mutedText }]} numberOfLines={1}>
                {loopState.isPlaying
                  ? `${modeLabel(loopState.mode)} · ${volumePct}%`
                  : isArabic
                    ? `${displayTitle} · صوت خافت ${volumePct}%`
                    : `${displayTitle} · Low ${volumePct}%`}
              </Text>
            </View>
          </Pressable>
        </View>

        <Pressable
          onPress={() => {
            triggerHaptic();
            setIsExpanded((prev) => !prev);
          }}
          style={[
            styles.optBtn,
            {
              borderColor: subtleBorder,
              backgroundColor: isExpanded ? subtleBtnBg : 'transparent',
            },
          ]}
        >
          <Text style={[styles.optText, { color: theme.text }]}>
            {isArabic ? 'تخصيص' : 'Options'}
          </Text>
          {isExpanded ? (
            <ChevronDown size={14} color={theme.text} />
          ) : (
            <ChevronUp size={14} color={theme.text} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', paddingHorizontal: 10, marginTop: 6 },
  panel: {
    marginBottom: 6,
    borderRadius: 16,
    borderWidth: 1,
    padding: 11,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 9,
  },
  panelTitleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelTitle: { fontSize: 11.5, fontWeight: '800' },
  panelSub: { fontSize: 10, marginTop: 1 },
  closeBtn: { padding: 5 },
  sectionLabel: { fontSize: 10, fontWeight: '700', marginBottom: 5 },
  chantGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginBottom: 9,
  },
  chantBtn: {
    width: '48.5%',
    minHeight: 30,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chantBtnWide: { width: '100%' },
  chantText: { fontSize: 10.5, fontWeight: '700' },
  threeCol: { flexDirection: 'row', gap: 5, marginBottom: 9 },
  colBtn: {
    flex: 1,
    minHeight: 30,
    paddingHorizontal: 5,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paceBtn: {
    flex: 1,
    minHeight: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colBtnText: { fontSize: 10, fontWeight: '700' },
  bottomControls: {
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  volLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  volPct: { fontSize: 10, fontWeight: '800' },
  volStepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  volBarTrack: {
    flex: 1,
    height: 5,
    borderRadius: 99,
    overflow: 'hidden',
  },
  volBarFill: { height: '100%', borderRadius: 99 },
  strip: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  stripLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  playBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  stripTitle: { fontSize: 11, fontWeight: '800' },
  stripSub: { fontSize: 9.5, marginTop: 1 },
  optBtn: {
    height: 30,
    paddingHorizontal: 8,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  optText: { fontSize: 10, fontWeight: '700' },
});
