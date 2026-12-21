import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTasbihStore } from '@/hooks/useTasbihStore';

interface LanguagePickerProps {
  visible: boolean;
  onClose: () => void;
}

export function LanguagePicker({ visible, onClose }: LanguagePickerProps) {
  const theme = useTheme();
  const { currentLanguage, availableLanguages, changeLanguage, t } = useLanguageStore();
  const { updateSettings } = useTasbihStore();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={() => {}}
          style={[styles.sheet, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text }]}>
              {t('selectLanguage') || 'اختر اللغة'}
            </Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={17} color={theme.text} />
            </Pressable>
          </View>

          <ScrollView style={styles.list}>
            {availableLanguages.map((lang) => {
              const active = lang.code === currentLanguage;
              return (
                <Pressable
                  key={lang.code}
                  onPress={() => {
                    changeLanguage(lang.code);
                    updateSettings({ language: lang.code });
                    onClose();
                  }}
                  style={[
                    styles.item,
                    {
                      borderColor: active ? theme.accent : theme.border,
                      backgroundColor: active ? theme.primaryLight : 'transparent',
                    },
                  ]}
                >
                  <View>
                    <Text style={[styles.nativeName, { color: theme.text }]}>
                      {lang.nativeName}
                    </Text>
                    <Text style={[styles.subName, { color: theme.textSecondary }]}>
                      {lang.name}
                    </Text>
                  </View>
                  {active && <Check size={18} color={theme.accent} />}
                </Pressable>
              );
            })}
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
    maxHeight: '76%',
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
  list: { maxHeight: 340 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 6,
  },
  nativeName: { fontSize: 13, fontWeight: '700' },
  subName: { fontSize: 10.5, marginTop: 1 },
});
