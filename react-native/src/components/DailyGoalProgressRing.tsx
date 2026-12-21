import React, { memo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Check, Target, X } from 'lucide-react-native';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { RING_DAILY_GOAL_PRESETS, computeDailyGoalMetrics } from '@/utils/dailyGoal';
import { hapticService } from '@/utils/hapticService';

interface DailyGoalProgressRingProps {
  todayCount: number;
  dailyGoal: number;
  vibrationEnabled: boolean;
  onUpdateDailyGoal: (nextGoal: number) => void;
  onOpenStatistics: () => void;
}

export const DailyGoalProgressRing = memo(function DailyGoalProgressRing({
  todayCount,
  dailyGoal,
  vibrationEnabled,
  onUpdateDailyGoal,
  onOpenStatistics,
}: DailyGoalProgressRingProps) {
  const theme = useTheme();
  const { t, currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const isDarkLike = theme.isDarkLike;
  const isGolden = theme.isGolden;

  const [showGoalModal, setShowGoalModal] = useState(false);
  const [draftGoal, setDraftGoal] = useState(String(dailyGoal || 100));

  const metrics = computeDailyGoalMetrics(todayCount, dailyGoal);
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - metrics.ratio);

  const trackStroke = isGolden
    ? 'rgba(245, 196, 81, 0.2)'
    : isDarkLike
      ? 'rgba(212, 168, 83, 0.18)'
      : 'rgba(185, 87, 41, 0.14)';
  const ringStartColor = metrics.isCompleted ? '#38B28B' : isGolden ? '#FFD166' : isDarkLike ? '#D4A853' : '#B95729';
  const ringEndColor = metrics.isCompleted ? '#2D8B6F' : isDarkLike ? '#F5C451' : '#D4A853';
  const accentColor = metrics.isCompleted ? '#2D8B6F' : isGolden ? '#F5C451' : isDarkLike ? '#D4A853' : '#B95729';
  const mutedColor = isDarkLike ? 'rgba(255, 255, 255, 0.68)' : 'rgba(52, 29, 19, 0.68)';

  const dailyGoalLabel = t('dailyGoal') || (isArabic ? 'الهدف اليومي' : 'Daily Goal');
  const numberLocale = isArabic ? 'ar-SA' : 'en-US';

  const handleSave = () => {
    const parsed = Number(draftGoal);
    const clamped = Math.max(1, Math.min(100_000, Math.round(Number.isFinite(parsed) ? parsed : 100)));
    if (vibrationEnabled) hapticService.trigger('complete');
    onUpdateDailyGoal(clamped);
    setShowGoalModal(false);
  };

  return (
    <>
      <View style={styles.row}>
        <Pressable onPress={onOpenStatistics} style={styles.statsBtn}>
          <View style={styles.ringWrap}>
            <Svg width={36} height={36} viewBox="0 0 56 56" style={{ transform: [{ rotate: '-90deg' }] }}>
              <Defs>
                <LinearGradient id="dailyGoalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor={ringStartColor} />
                  <Stop offset="100%" stopColor={ringEndColor} />
                </LinearGradient>
              </Defs>
              <Circle cx={28} cy={28} r={radius} fill="none" stroke={trackStroke} strokeWidth={4.5} />
              <Circle
                cx={28}
                cy={28}
                r={radius}
                fill="none"
                stroke="url(#dailyGoalGrad)"
                strokeWidth={4.5}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
              />
            </Svg>
            <View style={styles.pctCenter} pointerEvents="none">
              <Text style={[styles.pctText, { color: accentColor }]}>{metrics.percentage}%</Text>
            </View>
          </View>

          <View style={{ flex: 1 }}>
            <View style={styles.titleRow}>
              <Text style={[styles.titleText, { color: theme.text }]} numberOfLines={1}>
                {dailyGoalLabel}
              </Text>
              {metrics.isCompleted && (
                <View style={styles.doneBadge}>
                  <Check size={11} color={accentColor} strokeWidth={3} />
                  <Text style={[styles.doneText, { color: accentColor }]}>
                    {isArabic ? 'مكتمل' : 'Done'}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.subText, { color: mutedColor }]} numberOfLines={1}>
              <Text style={{ color: accentColor, fontWeight: '800' }}>
                {metrics.safeToday.toLocaleString(numberLocale)}
              </Text>
              {` / ${metrics.safeGoal.toLocaleString(numberLocale)} · `}
              {metrics.isCompleted
                ? isArabic
                  ? 'تقبل الله طاعتكم'
                  : 'Target reached'
                : isArabic
                  ? `متبقي ${metrics.remaining.toLocaleString(numberLocale)}`
                  : `${metrics.remaining.toLocaleString(numberLocale)} left`}
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => {
            if (vibrationEnabled) hapticService.trigger('select');
            setDraftGoal(String(metrics.safeGoal));
            setShowGoalModal(true);
          }}
          style={[
            styles.editBtn,
            {
              borderColor: isDarkLike ? 'rgba(212, 168, 83, 0.25)' : 'rgba(130, 88, 58, 0.22)',
              backgroundColor: isDarkLike ? 'rgba(212, 168, 83, 0.1)' : 'rgba(185, 87, 41, 0.08)',
            },
          ]}
        >
          <Target size={12} color={accentColor} strokeWidth={2.3} />
          <Text style={[styles.editBtnText, { color: accentColor }]}>
            {isArabic ? 'الهدف' : 'Goal'}
          </Text>
        </Pressable>
      </View>

      <Modal visible={showGoalModal} transparent animationType="fade" onRequestClose={() => setShowGoalModal(false)}>
        <Pressable style={styles.backdrop} onPress={() => setShowGoalModal(false)}>
          <Pressable
            onPress={() => {}}
            style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Target size={16} color={theme.accent} />
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  {isArabic ? 'تحديد الهدف اليومي للتسبيح' : 'Set Daily Tasbih Target'}
                </Text>
              </View>
              <Pressable onPress={() => setShowGoalModal(false)} style={styles.closeBtn}>
                <X size={16} color={theme.text} />
              </Pressable>
            </View>

            <View style={styles.presetRow}>
              {RING_DAILY_GOAL_PRESETS.map((preset) => {
                const active = Number(draftGoal) === preset;
                return (
                  <Pressable
                    key={preset}
                    onPress={() => setDraftGoal(String(preset))}
                    style={[
                      styles.presetBtn,
                      {
                        borderColor: active ? theme.accent : theme.border,
                        backgroundColor: active ? theme.accent : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        { color: active ? '#173B2D' : theme.text },
                      ]}
                    >
                      {preset}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
              {isArabic ? 'هدف مخصص (١ – ١٠٠,٠٠٠)' : 'Custom target (1 - 100,000)'}
            </Text>
            <TextInput
              keyboardType="numeric"
              value={draftGoal}
              onChangeText={setDraftGoal}
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
            />

            <View style={styles.actionsRow}>
              <Pressable
                onPress={() => setShowGoalModal(false)}
                style={[styles.actionBtn, { borderWidth: 1, borderColor: theme.border }]}
              >
                <Text style={[styles.actionText, { color: theme.text }]}>
                  {t('cancel') || 'إلغاء'}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleSave}
                style={[styles.actionBtn, { backgroundColor: theme.buttonBg }]}
              >
                <Text style={[styles.actionText, { color: theme.buttonText }]}>
                  {t('save') || 'حفظ'}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
});

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statsBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ringWrap: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pctCenter: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pctText: { fontSize: 9, fontWeight: '800' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  titleText: { fontSize: 11, fontWeight: '800' },
  doneBadge: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  doneText: { fontSize: 9.5, fontWeight: '800' },
  subText: { fontSize: 10, fontWeight: '700', marginTop: 1 },
  editBtn: {
    minHeight: 30,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  editBtnText: { fontSize: 10, fontWeight: '800' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 14,
  },
  modalCard: {
    width: '100%',
    maxWidth: 330,
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  modalTitle: { fontSize: 13.5, fontWeight: '800' },
  closeBtn: { padding: 5 },
  presetRow: { flexDirection: 'row', gap: 5, marginBottom: 11 },
  presetBtn: {
    flex: 1,
    minHeight: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetText: { fontSize: 11, fontWeight: '800' },
  inputLabel: { fontSize: 11, fontWeight: '700', marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 12,
  },
  actionsRow: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 11,
    alignItems: 'center',
  },
  actionText: { fontSize: 12.5, fontWeight: '800' },
});
