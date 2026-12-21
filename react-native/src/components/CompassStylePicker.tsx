import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useCompassStyleStore } from '@/providers/CompassStyleProvider';
import { ARROW_COLOR_LIST, DIAL_STYLE_LIST } from '@/constants/compassThemes';

interface CompassStylePickerProps {
  visible: boolean;
  onClose: () => void;
}

export function CompassStylePicker({ visible, onClose }: CompassStylePickerProps) {
  const theme = useTheme();
  const { currentLanguage, t } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const { dialStyle, arrowColor, setDialStyle, setArrowColor } = useCompassStyleStore();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={() => {}}
          style={[styles.sheet, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text }]}>
              {isArabic ? 'تصميم بوصلة القبلة' : 'Qibla Compass Style'}
            </Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={17} color={theme.text} />
            </Pressable>
          </View>

          <ScrollView>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              {isArabic ? 'شكل القرص' : 'Dial Style'}
            </Text>
            <View style={styles.grid}>
              {DIAL_STYLE_LIST.map((item) => {
                const active = dialStyle === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setDialStyle(item.id)}
                    style={[
                      styles.card,
                      {
                        borderColor: active ? theme.accent : theme.border,
                        backgroundColor: active ? theme.primaryLight : theme.surface,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.previewCircle,
                        { backgroundColor: item.ringGradient[0], borderColor: item.innerRingColor },
                      ]}
                    />
                    <Text style={[styles.cardText, { color: theme.text }]}>
                      {t(item.labelKey) || item.id}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: theme.textSecondary, marginTop: 12 }]}>
              {isArabic ? 'لون المؤشر' : 'Pointer Color'}
            </Text>
            <View style={styles.grid}>
              {ARROW_COLOR_LIST.map((opt) => {
                const active = arrowColor === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setArrowColor(opt.id)}
                    style={[
                      styles.card,
                      {
                        borderColor: active ? opt.color : theme.border,
                        backgroundColor: active ? `${opt.color}20` : theme.surface,
                      },
                    ]}
                  >
                    <View style={[styles.colorDot, { backgroundColor: opt.color }]}>
                      {active && <Check size={12} color="#FFF" />}
                    </View>
                    <Text style={[styles.cardText, { color: theme.text }]}>
                      {t(opt.labelKey) || opt.id}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 14,
    maxHeight: '78%',
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: { fontSize: 14.5, fontWeight: '800' },
  closeBtn: { padding: 5 },
  label: { fontSize: 11, fontWeight: '800', marginBottom: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingBottom: 8 },
  card: {
    width: '31%',
    alignItems: 'center',
    padding: 8,
    borderRadius: 11,
    borderWidth: 1,
    gap: 5,
  },
  previewCircle: { width: 22, height: 22, borderRadius: 11, borderWidth: 2 },
  colorDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: { fontSize: 10, fontWeight: '700', textAlign: 'center' },
});
