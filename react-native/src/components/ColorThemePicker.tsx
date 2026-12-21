import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, Crown, Moon, Smartphone, Sun, X } from 'lucide-react-native';
import { useTheme } from '@/theme/useTheme';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import {
  BACKGROUND_THEMES,
  COLOR_THEMES,
  type BackgroundThemeKey,
} from '@/theme/themeTokens';
import {
  DEFAULT_TASBIH_CHARACTER_ID,
  TASBIH_CHARACTERS,
  type TasbihCharacterId,
} from '@/constants/tasbihCharacters';
import { TasbihCharacterPreview } from '@/components/TasbihCharacterPreview';
import { hapticService } from '@/utils/hapticService';

interface ColorThemePickerProps {
  visible: boolean;
  onClose: () => void;
}

const COLOR_OPTIONS: { key: keyof typeof COLOR_THEMES; labelAr: string; labelEn: string }[] = [
  { key: 'gold', labelAr: 'ذهبي', labelEn: 'Gold' },
  { key: 'green', labelAr: 'زمردي', labelEn: 'Emerald' },
  { key: 'blue', labelAr: 'أزرق', labelEn: 'Blue' },
  { key: 'purple', labelAr: 'أرجواني', labelEn: 'Purple' },
  { key: 'teal', labelAr: 'فيروزي', labelEn: 'Teal' },
  { key: 'rose', labelAr: 'وردي', labelEn: 'Rose' },
];

const BG_KEYS: BackgroundThemeKey[] = ['default', 'gold', 'blue', 'green', 'purple', 'teal', 'rose', 'warm', 'cool'];

export function ColorThemePicker({ visible, onClose }: ColorThemePickerProps) {
  const theme = useTheme();
  const { settings, updateSettings } = useTasbihStore();
  const { currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const isDarkLike = theme.isDarkLike;

  const activeCharacterId: TasbihCharacterId =
    settings.tasbihCharacterId || DEFAULT_TASBIH_CHARACTER_ID;

  const triggerFeedback = () => {
    if (settings.vibration) hapticService.trigger('select');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={() => {}}
          style={[styles.sheet, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text }]}>
              {isArabic ? 'سمة الألوان والمظهر' : 'Appearance & Character'}
            </Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={17} color={theme.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Display Mode */}
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              {isArabic ? 'وضع الإضاءة' : 'Display Mode'}
            </Text>
            <View style={styles.modeRow}>
              <Pressable
                onPress={() => {
                  triggerFeedback();
                  updateSettings({ followSystemTheme: false, theme: 'light' });
                }}
                style={[
                  styles.modeBtn,
                  {
                    borderColor: !settings.followSystemTheme && settings.theme === 'light' ? theme.accent : theme.border,
                    backgroundColor: !settings.followSystemTheme && settings.theme === 'light' ? theme.primaryLight : 'transparent',
                  },
                ]}
              >
                <Sun size={15} color={theme.text} />
                <Text style={[styles.modeText, { color: theme.text }]}>
                  {isArabic ? 'نهاري' : 'Light'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerFeedback();
                  updateSettings({ followSystemTheme: false, theme: 'dark' });
                }}
                style={[
                  styles.modeBtn,
                  {
                    borderColor: !settings.followSystemTheme && settings.theme === 'dark' ? theme.accent : theme.border,
                    backgroundColor: !settings.followSystemTheme && settings.theme === 'dark' ? theme.primaryLight : 'transparent',
                  },
                ]}
              >
                <Moon size={15} color={theme.text} />
                <Text style={[styles.modeText, { color: theme.text }]}>
                  {isArabic ? 'ليلي' : 'Dark'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerFeedback();
                  updateSettings({ followSystemTheme: false, theme: 'golden' });
                }}
                style={[
                  styles.modeBtn,
                  {
                    borderColor: !settings.followSystemTheme && settings.theme === 'golden' ? '#F5C451' : theme.border,
                    backgroundColor: !settings.followSystemTheme && settings.theme === 'golden' ? 'rgba(245, 196, 81, 0.16)' : 'transparent',
                  },
                ]}
              >
                <Crown size={15} color="#F5C451" />
                <Text style={[styles.modeText, { color: !settings.followSystemTheme && settings.theme === 'golden' ? '#F5C451' : theme.text }]}>
                  {isArabic ? 'ذهبي' : 'Golden'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerFeedback();
                  updateSettings({ followSystemTheme: true });
                }}
                style={[
                  styles.modeBtn,
                  {
                    borderColor: settings.followSystemTheme ? theme.accent : theme.border,
                    backgroundColor: settings.followSystemTheme ? theme.primaryLight : 'transparent',
                  },
                ]}
              >
                <Smartphone size={15} color={theme.text} />
                <Text style={[styles.modeText, { color: theme.text }]}>
                  {isArabic ? 'تلقائي' : 'Auto'}
                </Text>
              </Pressable>
            </View>

            {/* Accent Color */}
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              {isArabic ? 'اللون الرئيسي' : 'Accent Color'}
            </Text>
            <View style={styles.swatchGrid}>
              {COLOR_OPTIONS.map((opt) => {
                const active = settings.colorTheme === opt.key;
                const swatch = COLOR_THEMES[opt.key].start;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => {
                      triggerFeedback();
                      updateSettings({ colorTheme: opt.key });
                    }}
                    style={[
                      styles.swatchCard,
                      {
                        borderColor: active ? swatch : theme.border,
                        backgroundColor: active ? `${swatch}1F` : 'transparent',
                      },
                    ]}
                  >
                    <View style={[styles.swatchDot, { backgroundColor: swatch }]} />
                    <Text style={[styles.swatchLabel, { color: theme.text }]}>
                      {isArabic ? opt.labelAr : opt.labelEn}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Background Gradient */}
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              {isArabic ? 'خلفية الشاشات' : 'Screen Background'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
              {BG_KEYS.map((key) => {
                const bg = BACKGROUND_THEMES[key];
                const active = settings.backgroundTheme === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => {
                      triggerFeedback();
                      updateSettings({ backgroundTheme: key });
                    }}
                    style={[
                      styles.bgChip,
                      {
                        backgroundColor: bg.colors[0],
                        borderColor: active ? theme.accent : theme.border,
                        borderWidth: active ? 2 : 1,
                      },
                    ]}
                  >
                    {active && <Check size={14} color="#1B4332" />}
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Cartoon Character Selector */}
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              {isArabic ? 'شخصية شاشة التسبيح' : 'Tasbih Character'}
            </Text>
            <View style={styles.charGrid}>
              {TASBIH_CHARACTERS.map((char) => {
                const active = activeCharacterId === char.id;
                return (
                  <Pressable
                    key={char.id}
                    onPress={() => {
                      triggerFeedback();
                      updateSettings({ tasbihCharacterId: char.id });
                    }}
                    style={[
                      styles.charCard,
                      {
                        borderColor: active ? theme.accent : theme.border,
                        backgroundColor: active ? theme.primaryLight : theme.surface,
                      },
                    ]}
                  >
                    <TasbihCharacterPreview
                      characterId={char.id}
                      isDarkLike={isDarkLike}
                      size={44}
                    />
                    <Text style={[styles.charName, { color: theme.text }]} numberOfLines={1}>
                      {isArabic ? char.nameAr : char.nameEn}
                    </Text>
                    <Text style={[styles.charSub, { color: theme.textSecondary }]} numberOfLines={1}>
                      {isArabic ? char.subtitleAr : char.subtitleEn}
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 14,
    maxHeight: '84%',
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
  sectionLabel: { fontSize: 11, fontWeight: '800', marginBottom: 6, marginTop: 3 },
  modeRow: { flexDirection: 'row', gap: 5, marginBottom: 12 },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
  },
  modeText: { fontSize: 10.5, fontWeight: '700' },
  swatchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  swatchCard: {
    width: '31%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
  },
  swatchDot: { width: 12, height: 12, borderRadius: 6 },
  swatchLabel: { fontSize: 10.5, fontWeight: '700' },
  bgChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  charGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 14,
  },
  charCard: {
    width: '48%',
    alignItems: 'center',
    padding: 9,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  charName: { fontSize: 11.5, fontWeight: '800', marginTop: 4 },
  charSub: { fontSize: 9.5, marginTop: 1, textAlign: 'center' },
});
