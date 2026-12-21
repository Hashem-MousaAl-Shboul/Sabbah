import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  BellRing,
  Check,
  Droplets,
  Gem,
  ListMusic,
  Minus,
  Play,
  Plus,
  Radio,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react-native';
import { useTheme } from '@/theme/useTheme';
import { hapticService } from '@/utils/hapticService';
import {
  TASBIH_SOUND_LIBRARY,
  soundService,
  type TasbihSoundId,
} from '@/utils/soundService';

interface TasbihSoundLibraryModalProps {
  open: boolean;
  onClose: () => void;
  selectedSoundId: TasbihSoundId;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  isArabic: boolean;
  onSelectSound: (soundId: TasbihSoundId) => void;
  onToggleSound: () => void;
}

function renderPresetIcon(id: TasbihSoundId, color: string) {
  switch (id) {
    case 'wood_misbaha':
      return <Trees size={18} color={color} />;
    case 'crystal_chime':
      return <Sparkles size={18} color={color} />;
    case 'water_drop':
      return <Droplets size={18} color={color} />;
    case 'amber_resonance':
      return <Gem size={18} color={color} />;
    case 'soft_digital':
      return <Radio size={18} color={color} />;
    case 'classic_bead':
    default:
      return <Waves size={18} color={color} />;
  }
}

export function TasbihSoundLibraryModal({
  open,
  onClose,
  selectedSoundId,
  soundEnabled,
  vibrationEnabled,
  isArabic,
  onSelectSound,
  onToggleSound,
}: TasbihSoundLibraryModalProps) {
  const theme = useTheme();
  const [previewingId, setPreviewingId] = useState<
    TasbihSoundId | 'milestone' | 'completion' | null
  >(null);
  const [volumePct, setVolumePct] = useState<number>(() =>
    Math.round(soundService.getVolume() * 100)
  );
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const isGolden = theme.isGolden;
  const activeTextOnAccent = isGolden ? '#0B0A07' : '#171C29';

  const flashPreview = (id: TasbihSoundId | 'milestone' | 'completion') => {
    setPreviewingId(id);
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setPreviewingId(null);
    }, 340);
  };

  const handlePreviewTap = (id: TasbihSoundId) => {
    soundService.previewSound(id);
    if (vibrationEnabled) hapticService.trigger('tap');
    flashPreview(id);
  };

  const handleSelectPreset = (id: TasbihSoundId) => {
    soundService.setTapSound(id);
    soundService.previewSound(id);
    if (vibrationEnabled) hapticService.trigger('select');
    flashPreview(id);
    onSelectSound(id);
  };

  const handlePreviewMilestone = () => {
    soundService.setTapSound(selectedSoundId);
    soundService.playMilestoneSync();
    if (vibrationEnabled) hapticService.trigger('milestone');
    flashPreview('milestone');
  };

  const handlePreviewCompletion = () => {
    soundService.setTapSound(selectedSoundId);
    soundService.playCompletionSync();
    if (vibrationEnabled) hapticService.trigger('complete');
    flashPreview('completion');
  };

  const stepVolume = (delta: number) => {
    const nextPct = Math.max(15, Math.min(100, volumePct + delta));
    setVolumePct(nextPct);
    soundService.setVolume(nextPct / 100);
    soundService.previewSound(selectedSoundId);
  };

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={() => {}}
          style={[
            styles.sheet,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.headerIcon,
                  { backgroundColor: 'rgba(212, 168, 83, 0.16)' },
                ]}
              >
                <ListMusic size={17} color={theme.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                  {isArabic ? 'مكتبة أصوات التسبيح' : 'Tasbih Sound Library'}
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]} numberOfLines={2}>
                  {isArabic
                    ? 'اختر نغمة النقرة المفضلة أو استمع للمعاينة قبل الاعتماد'
                    : 'Choose your preferred tap tone or preview any sound'}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={16} color={theme.text} />
            </Pressable>
          </View>

          {/* Master Status & Volume */}
          <View
            style={[
              styles.statusBar,
              { backgroundColor: theme.cardElevated, borderBottomColor: theme.border },
            ]}
          >
            <View style={styles.statusTopRow}>
              <View style={styles.statusLabelRow}>
                {soundEnabled ? (
                  <Volume2 size={16} color={theme.accent} />
                ) : (
                  <VolumeX size={16} color={theme.textSecondary} />
                )}
                <Text style={[styles.statusText, { color: theme.text }]} numberOfLines={1}>
                  {soundEnabled
                    ? isArabic
                      ? 'صوت النقرة مفعّل أثناء التسبيح'
                      : 'Tap sound active'
                    : isArabic
                      ? 'صوت التسبيح مكتوم حالياً'
                      : 'Tap sound muted'}
                </Text>
              </View>

              <Pressable
                onPress={onToggleSound}
                style={[
                  styles.togglePill,
                  soundEnabled
                    ? { backgroundColor: theme.accent, borderColor: theme.accent }
                    : { borderColor: theme.border },
                ]}
              >
                <Text
                  style={[
                    styles.toggleText,
                    { color: soundEnabled ? activeTextOnAccent : theme.text },
                  ]}
                >
                  {soundEnabled
                    ? isArabic
                      ? 'مفعّل'
                      : 'On'
                    : isArabic
                      ? 'تشغيل'
                      : 'Enable'}
                </Text>
              </Pressable>
            </View>

            <View style={styles.volRow}>
              <Pressable
                onPress={() => stepVolume(-10)}
                style={[styles.volStepBtn, { borderColor: theme.border }]}
              >
                <Minus size={14} color={theme.text} />
              </Pressable>
              <View style={[styles.volTrack, { backgroundColor: theme.progressTrack }]}>
                <View
                  style={[
                    styles.volFill,
                    { width: `${volumePct}%`, backgroundColor: theme.accent },
                  ]}
                />
              </View>
              <Pressable
                onPress={() => stepVolume(10)}
                style={[styles.volStepBtn, { borderColor: theme.border }]}
              >
                <Plus size={14} color={theme.text} />
              </Pressable>
              <Text style={[styles.volPctText, { color: theme.accent }]}>{volumePct}%</Text>
            </View>
          </View>

          {/* Preset List */}
          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {TASBIH_SOUND_LIBRARY.map((preset) => {
              const isSelected = selectedSoundId === preset.id;
              const isPreviewing = previewingId === preset.id;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => handleSelectPreset(preset.id)}
                  style={[
                    styles.presetCard,
                    {
                      backgroundColor: isSelected
                        ? 'rgba(212, 168, 83, 0.14)'
                        : theme.cardElevated,
                      borderColor: isSelected ? theme.accent : theme.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.presetIconBox,
                      {
                        backgroundColor: isSelected
                          ? theme.accent
                          : 'rgba(148, 163, 184, 0.14)',
                      },
                    ]}
                  >
                    {renderPresetIcon(
                      preset.id,
                      isSelected ? activeTextOnAccent : theme.accent
                    )}
                  </View>

                  <View style={styles.presetInfo}>
                    <View style={styles.presetNameRow}>
                      <Text style={[styles.presetName, { color: theme.text }]} numberOfLines={1}>
                        {isArabic ? preset.nameAr : preset.nameEn}
                      </Text>
                      <Text style={[styles.presetBadge, { color: isSelected ? theme.accent : theme.textSecondary }]}>
                        · {isArabic ? preset.badgeAr : preset.badgeEn}
                      </Text>
                    </View>
                    <Text
                      style={[styles.presetDesc, { color: theme.textSecondary }]}
                      numberOfLines={2}
                    >
                      {isArabic ? preset.descriptionAr : preset.descriptionEn}
                    </Text>
                  </View>

                  <View style={styles.presetActions}>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        handlePreviewTap(preset.id);
                      }}
                      style={[
                        styles.previewBtn,
                        {
                          borderColor: isPreviewing ? theme.accent : theme.border,
                          backgroundColor: isPreviewing
                            ? 'rgba(212, 168, 83, 0.2)'
                            : 'transparent',
                        },
                      ]}
                    >
                      {isPreviewing ? (
                        <Volume2 size={15} color={theme.accent} />
                      ) : (
                        <Play size={14} color={theme.text} />
                      )}
                    </Pressable>

                    {isSelected && (
                      <View style={[styles.checkCircle, { backgroundColor: theme.accent }]}>
                        <Check size={14} color={activeTextOnAccent} strokeWidth={3} />
                      </View>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Footer */}
          <View style={[styles.footer, { borderTopColor: theme.border }]}>
            <Pressable
              onPress={handlePreviewMilestone}
              style={[
                styles.chimeBtn,
                { borderColor: previewingId === 'milestone' ? theme.accent : theme.border },
              ]}
            >
              <BellRing size={14} color={theme.accent} />
              <Text style={[styles.chimeText, { color: theme.text }]}>
                {isArabic ? 'نغمة ٣٣' : '33 Chime'}
              </Text>
            </Pressable>

            <Pressable
              onPress={handlePreviewCompletion}
              style={[
                styles.chimeBtn,
                { borderColor: previewingId === 'completion' ? theme.accent : theme.border },
              ]}
            >
              <Sparkles size={14} color={theme.accent} />
              <Text style={[styles.chimeText, { color: theme.text }]}>
                {isArabic ? 'الإتمام' : 'Goal'}
              </Text>
            </Pressable>

            <Pressable
              onPress={onClose}
              style={[styles.doneBtn, { backgroundColor: theme.buttonBg }]}
            >
              <Text style={[styles.doneText, { color: theme.buttonText }]}>
                {isArabic ? 'تم' : 'Done'}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    maxHeight: '86%',
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: 14,
    paddingTop: 13,
    paddingBottom: 10,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 14, fontWeight: '800' },
  subtitle: { fontSize: 10, marginTop: 1 },
  closeBtn: { padding: 6 },
  statusBar: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderBottomWidth: 1,
    gap: 8,
  },
  statusTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusLabelRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusText: { fontSize: 11, fontWeight: '700', flex: 1 },
  togglePill: {
    minHeight: 30,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleText: { fontSize: 11, fontWeight: '800' },
  volRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  volStepBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  volTrack: { flex: 1, height: 5, borderRadius: 99, overflow: 'hidden' },
  volFill: { height: '100%', borderRadius: 99 },
  volPctText: { fontSize: 10, fontWeight: '800', width: 34, textAlign: 'right' },
  list: { maxHeight: 330 },
  listContent: { padding: 11, gap: 8 },
  presetCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  presetIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetInfo: { flex: 1 },
  presetNameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  presetName: { fontSize: 12, fontWeight: '800', flexShrink: 1 },
  presetBadge: { fontSize: 10, fontWeight: '700' },
  presetDesc: { fontSize: 10, marginTop: 1, lineHeight: 14 },
  presetActions: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  previewBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chimeBtn: {
    minHeight: 34,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  chimeText: { fontSize: 11, fontWeight: '800' },
  doneBtn: {
    flex: 1,
    minHeight: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { fontSize: 12, fontWeight: '800' },
});
