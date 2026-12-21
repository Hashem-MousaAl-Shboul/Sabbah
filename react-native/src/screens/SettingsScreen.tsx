import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import {
  AudioLines,
  BarChart3,
  BellRing,
  Compass,
  Download,
  FileText,
  Fingerprint,
  Globe,
  History,
  Image as ImageIcon,
  ListMusic,
  MessageCircle,
  Palette,
  RotateCcw,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react-native';
import { ThemedBackground } from '@/components/ThemedBackground';
import { TasbihCharacterPreview } from '@/components/TasbihCharacterPreview';
import { ColorThemePicker } from '@/components/ColorThemePicker';
import { LanguagePicker } from '@/components/LanguagePicker';
import { CompassStylePicker } from '@/components/CompassStylePicker';
import { TasbihSoundLibraryModal } from '@/components/TasbihSoundLibraryModal';
import { useTheme } from '@/theme/useTheme';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useDialog } from '@/providers/DialogProvider';
import {
  DEFAULT_TASBIH_CHARACTER_ID,
  getTasbihCharacter,
} from '@/constants/tasbihCharacters';
import { TASBIH_SOUND_LIBRARY, soundService } from '@/utils/soundService';
import { hapticService, type HapticIntensity } from '@/utils/hapticService';
import { requestNotificationPermission } from '@/utils/notificationService';
import {
  EXIT_DHIKR_OPTIONS,
  speakExitDhikr,
  type ExitDhikrPhraseId,
} from '@/utils/exitDhikrService';
import {
  authenticateWithBiometrics,
  getBiometricAvailability,
} from '@/utils/biometricService';
import {
  APP_VERSION,
  openWhatsAppSupport,
  shareApp,
} from '@/utils/globalUtils';

interface SettingsScreenProps {
  onOpenStatistics: () => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
}

const HAPTIC_LEVELS: { id: HapticIntensity; ar: string; en: string }[] = [
  { id: 'light', ar: 'خفيف', en: 'Light' },
  { id: 'medium', ar: 'متوسط', en: 'Medium' },
  { id: 'heavy', ar: 'قوي', en: 'Heavy' },
  { id: 'strong', ar: 'فائق', en: 'Strong' },
];

const HAPTIC_INTERVALS = [1, 5, 10, 33];

const FONT_SIZES: { id: 'small' | 'medium' | 'large'; ar: string; en: string }[] = [
  { id: 'small', ar: 'صغير', en: 'Small' },
  { id: 'medium', ar: 'متوسط', en: 'Medium' },
  { id: 'large', ar: 'كبير', en: 'Large' },
];

export function SettingsScreen({
  onOpenStatistics,
  onOpenPrivacy,
  onOpenTerms,
}: SettingsScreenProps) {
  const theme = useTheme();
  const {
    activeDhikr,
    settings,
    hasRollbackSnapshot,
    updateSettings,
    resetSettings,
    resetAllData,
    rollbackLastSnapshot,
    exportBackupJson,
    importBackupJson,
  } = useTasbihStore();
  const { currentLanguage, availableLanguages } = useLanguageStore();
  const { showToast, showConfirm } = useDialog();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const exitDhikrEnabled = settings.exitDhikrEnabled ?? true;
  const exitDhikrPhraseId: ExitDhikrPhraseId = settings.exitDhikrPhraseId ?? 'rotate';

  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showLangPicker, setShowLangPicker] = useState(false);
  const [showCompassPicker, setShowCompassPicker] = useState(false);
  const [showSoundLibrary, setShowSoundLibrary] = useState(false);

  const charPreset = getTasbihCharacter(
    settings.tasbihCharacterId || DEFAULT_TASBIH_CHARACTER_ID
  );
  const langName =
    availableLanguages.find((l) => l.code === currentLanguage)?.nativeName ?? 'العربية';

  const modeLabel = theme.isGolden
    ? isArabic
      ? 'ذهبي فاخر'
      : 'Luxury Golden'
    : theme.mode === 'dark'
      ? isArabic
        ? 'ليلي'
        : 'Dark'
      : isArabic
        ? 'نهاري'
        : 'Light';

  const activeSoundPreset = TASBIH_SOUND_LIBRARY.find(
    (s) => s.id === settings.tapSoundId
  );

  const handleToggleNotifications = async (val: boolean) => {
    if (val) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        showToast(
          isArabic
            ? 'يرجى تفعيل إذن الإشعارات من إعدادات الجهاز'
            : 'Enable notifications in device settings',
          'error'
        );
      }
    }
    updateSettings({ notifications: val });
  };

  const handleToggleBiometric = async (nextVal: boolean) => {
    if (!nextVal) {
      updateSettings({ biometricLockEnabled: false });
      showToast(isArabic ? 'تم إيقاف القفل الحيوي' : 'Biometric lock disabled', 'info');
      return;
    }

    const avail = await getBiometricAvailability();
    if (!avail.isAvailable) {
      showToast(
        isArabic
          ? 'المصادقة الحيوية غير مفعلة على هذا الجهاز'
          : 'Biometric authentication is not enrolled on this device',
        'error'
      );
      return;
    }

    const ok = await authenticateWithBiometrics(isArabic);
    if (ok) {
      updateSettings({ biometricLockEnabled: true });
      showToast(
        isArabic
          ? `تم تفعيل قفل التطبيق (${avail.labelAr})`
          : `App lock enabled (${avail.labelEn})`,
        'success'
      );
    } else {
      showToast(
        isArabic ? 'لم يتم التحقق من البصمة' : 'Biometric verification failed',
        'error'
      );
    }
  };

  const handlePickCustomWallpaper = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast(
        isArabic
          ? 'يرجى السماح بالوصول إلى الصور لاختيار خلفية'
          : 'Please allow photo library access to pick a wallpaper',
        'error'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      updateSettings({
        customBackgroundUri: result.assets[0].uri,
        backgroundTheme: 'custom',
      });
      showToast(isArabic ? 'تم تعيين خلفية مخصصة' : 'Custom wallpaper set', 'success');
    }
  };

  const handleExportBackup = async () => {
    try {
      const payload = exportBackupJson();
      const targetUri = `${FileSystem.documentDirectory}sabbah-backup.json`;
      await FileSystem.writeAsStringAsync(targetUri, payload, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(targetUri, {
          mimeType: 'application/json',
          dialogTitle: isArabic ? 'تصدير نسخة احتياطية' : 'Export Sabbah Backup',
        });
      } else {
        showToast(isArabic ? 'تم حفظ النسخة الاحتياطية' : 'Backup saved', 'success');
      }
    } catch {
      showToast(isArabic ? 'تعذر تصدير النسخة الاحتياطية' : 'Backup export failed', 'error');
    }
  };

  const handleImportBackup = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets[0]?.uri) return;

      const raw = await FileSystem.readAsStringAsync(picked.assets[0].uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      const res = importBackupJson(raw);
      if (res.imported) {
        showToast(
          isArabic ? 'تمت استعادة النسخة الاحتياطية بنجاح' : 'Backup restored successfully',
          'success'
        );
      } else {
        showToast(isArabic ? 'ملف النسخة الاحتياطية غير صالح' : 'Invalid backup file', 'error');
      }
    } catch {
      showToast(isArabic ? 'تعذرت قراءة ملف النسخة' : 'Could not import backup file', 'error');
    }
  };

  const handleRollback = () => {
    const reason = rollbackLastSnapshot();
    if (reason) {
      showToast(isArabic ? 'تم التراجع إلى آخر نقطة حفظ' : 'Rolled back to last snapshot', 'success');
    } else {
      showToast(isArabic ? 'لا توجد نقطة حفظ سابقة' : 'No snapshot available', 'info');
    }
  };

  return (
    <ThemedBackground>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: theme.text }]}>
          {isArabic ? 'الإعدادات' : 'Settings'}
        </Text>

        {/* Character & Theme Card */}
        <Pressable
          onPress={() => setShowThemePicker(true)}
          style={[styles.heroCard, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <TasbihCharacterPreview
            characterId={charPreset.id}
            isDarkLike={theme.isDarkLike}
            size={48}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>
              {isArabic ? 'سمة الألوان والشخصية الكرتونية' : 'Theme & Cartoon Character'}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
              {isArabic ? charPreset.nameAr : charPreset.nameEn} · {modeLabel}
            </Text>
          </View>
          <Palette size={17} color={theme.accent} />
        </Pressable>

        {/* Preferences & Display Group */}
        <View style={[styles.group, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Pressable
            onPress={() => setShowLangPicker(true)}
            style={[styles.row, { borderBottomColor: theme.border }]}
          >
            <View style={styles.rowLeft}>
              <Globe size={15} color={theme.accent} />
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {isArabic ? 'اللغة' : 'Language'}
              </Text>
            </View>
            <Text style={[styles.rowVal, { color: theme.textSecondary }]}>{langName}</Text>
          </Pressable>

          <Pressable
            onPress={() => setShowCompassPicker(true)}
            style={[styles.row, { borderBottomColor: theme.border }]}
          >
            <View style={styles.rowLeft}>
              <Compass size={15} color={theme.accent} />
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {isArabic ? 'تصميم البوصلة' : 'Compass Design'}
              </Text>
            </View>
            <Text style={[styles.rowVal, { color: theme.accent }]}>
              {isArabic ? 'تعديل' : 'Edit'}
            </Text>
          </Pressable>

          <Pressable
            onPress={handlePickCustomWallpaper}
            style={[styles.row, { borderBottomColor: theme.border }]}
          >
            <View style={styles.rowLeft}>
              <ImageIcon size={15} color={theme.accent} />
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {isArabic ? 'خلفية مخصصة من الصور' : 'Custom Wallpaper'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {settings.customBackgroundUri ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    updateSettings({ customBackgroundUri: undefined, backgroundTheme: 'default' });
                  }}
                  style={{ padding: 4 }}
                >
                  <X size={16} color={theme.textSecondary} />
                </Pressable>
              ) : null}
              <Text style={[styles.rowVal, { color: theme.accent }]}>
                {settings.customBackgroundUri
                  ? isArabic
                    ? 'تغيير'
                    : 'Change'
                  : isArabic
                    ? 'اختيار'
                    : 'Choose'}
              </Text>
            </View>
          </Pressable>

          <Pressable onPress={onOpenStatistics} style={[styles.row, { borderBottomWidth: 0 }]}>
            <View style={styles.rowLeft}>
              <BarChart3 size={15} color={theme.accent} />
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {isArabic ? 'الإحصائيات اليومية' : 'Statistics'}
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Font Size & Display Switches */}
        <View style={[styles.group, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.subBlock, { borderBottomColor: theme.border }]}>
            <Text style={[styles.subBlockTitle, { color: theme.textSecondary }]}>
              {isArabic ? 'حجم الخط' : 'Font Size'}
            </Text>
            <View style={styles.chipsRow}>
              {FONT_SIZES.map((opt) => {
                const active = settings.fontSize === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => updateSettings({ fontSize: opt.id })}
                    style={[
                      styles.soundChip,
                      {
                        borderColor: active ? theme.accent : theme.border,
                        backgroundColor: active ? theme.primaryLight : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[styles.soundChipText, { color: active ? theme.accent : theme.text }]}>
                      {isArabic ? opt.ar : opt.en}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.row, { borderBottomColor: theme.border }]}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>
              {isArabic ? 'عرض النطق اللاتيني' : 'Show Transliteration'}
            </Text>
            <Switch
              value={settings.showTransliteration}
              onValueChange={(v) => updateSettings({ showTransliteration: v })}
              trackColor={{ true: theme.accent, false: theme.border }}
            />
          </View>

          <View style={[styles.row, { borderBottomColor: theme.border }]}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>
              {isArabic ? 'عرض الترجمة' : 'Show Translation'}
            </Text>
            <Switch
              value={settings.showTranslation}
              onValueChange={(v) => updateSettings({ showTranslation: v })}
              trackColor={{ true: theme.accent, false: theme.border }}
            />
          </View>

          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>
              {isArabic ? 'تصفير تلقائي بعد إتمام الهدف' : 'Auto-Reset on Goal'}
            </Text>
            <Switch
              value={settings.autoReset}
              onValueChange={(v) => updateSettings({ autoReset: v })}
              trackColor={{ true: theme.accent, false: theme.border }}
            />
          </View>
        </View>

        {/* Sound, Haptics & Voice Group */}
        <View style={[styles.group, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.row, { borderBottomColor: theme.border }]}>
            <View style={styles.rowLeft}>
              <Volume2 size={15} color={theme.accent} />
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {isArabic ? 'صوت نقرات المسبحة' : 'Tap Sound'}
              </Text>
            </View>
            <Switch
              value={settings.sound}
              onValueChange={(v) => updateSettings({ sound: v })}
              trackColor={{ true: theme.accent, false: theme.border }}
            />
          </View>

          <Pressable
            onPress={() => setShowSoundLibrary(true)}
            style={[styles.row, { borderBottomColor: theme.border }]}
          >
            <View style={styles.rowLeft}>
              <ListMusic size={15} color={theme.accent} />
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {isArabic ? 'مكتبة أصوات النقرة' : 'Sound Library'}
              </Text>
            </View>
            <Text style={[styles.rowVal, { color: theme.accent }]}>
              {activeSoundPreset
                ? isArabic
                  ? activeSoundPreset.nameAr
                  : activeSoundPreset.nameEn
                : ''}
            </Text>
          </Pressable>

          <View style={[styles.row, { borderBottomColor: theme.border }]}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>
              {isArabic ? 'الاهتزاز التفاعلي' : 'Haptic Feedback'}
            </Text>
            <Switch
              value={settings.vibration}
              onValueChange={(v) => updateSettings({ vibration: v })}
              trackColor={{ true: theme.accent, false: theme.border }}
            />
          </View>

          {settings.vibration && (
            <View style={[styles.subBlock, { borderBottomColor: theme.border }]}>
              <Text style={[styles.subBlockTitle, { color: theme.textSecondary }]}>
                {isArabic ? 'شدة الاهتزاز وفاصل التكرار' : 'Haptic Strength & Interval'}
              </Text>
              <View style={styles.chipsRow}>
                {HAPTIC_LEVELS.map((lvl) => {
                  const active = settings.vibrationIntensity === lvl.id;
                  return (
                    <Pressable
                      key={lvl.id}
                      onPress={() => {
                        hapticService.setIntensity(lvl.id);
                        hapticService.trigger('tap');
                        updateSettings({ vibrationIntensity: lvl.id });
                      }}
                      style={[
                        styles.soundChip,
                        {
                          borderColor: active ? theme.accent : theme.border,
                          backgroundColor: active ? theme.primaryLight : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.soundChipText,
                          { color: active ? theme.accent : theme.text },
                        ]}
                      >
                        {isArabic ? lvl.ar : lvl.en}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={[styles.chipsRow, { marginTop: 8 }]}>
                {HAPTIC_INTERVALS.map((interval) => {
                  const active = (settings.hapticCountInterval || 1) === interval;
                  return (
                    <Pressable
                      key={interval}
                      onPress={() => updateSettings({ hapticCountInterval: interval })}
                      style={[
                        styles.soundChip,
                        {
                          borderColor: active ? theme.accent : theme.border,
                          backgroundColor: active ? theme.primaryLight : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.soundChipText,
                          { color: active ? theme.accent : theme.text },
                        ]}
                      >
                        {isArabic ? `كل ${interval}` : `Every ${interval}`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          <View style={[styles.row, { borderBottomColor: theme.border }]}>
            <View style={styles.rowLeft}>
              <BellRing size={15} color={theme.accent} />
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {isArabic ? 'إشعارات التذكير اليومي' : 'Daily Reminders'}
              </Text>
            </View>
            <Switch
              value={settings.notifications}
              onValueChange={(v) => void handleToggleNotifications(v)}
              trackColor={{ true: theme.accent, false: theme.border }}
            />
          </View>

          <View
            style={[
              styles.row,
              { borderBottomWidth: exitDhikrEnabled ? 1 : 0, borderBottomColor: theme.border },
            ]}
          >
            <View style={[styles.rowLeft, { flex: 1 }]}>
              <AudioLines size={15} color={theme.accent} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {isArabic ? 'نطق الذكر عند الخروج' : 'Speak Dhikr on Exit'}
                </Text>
                <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                  {isArabic
                    ? 'ينطق الهاتف «سبحان الله» وغيرها عند مغادرة التطبيق'
                    : 'Phone speaks SubhanAllah & adhkar when leaving app'}
                </Text>
              </View>
            </View>
            <Switch
              value={exitDhikrEnabled}
              onValueChange={(v) => {
                updateSettings({ exitDhikrEnabled: v });
                if (v) {
                  void speakExitDhikr({
                    enabled: true,
                    phraseId: exitDhikrPhraseId,
                    activeDhikrArabic: activeDhikr?.arabicText,
                    bypassCooldown: true,
                  });
                }
              }}
              trackColor={{ true: theme.accent, false: theme.border }}
            />
          </View>

          {exitDhikrEnabled && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.soundRow}
            >
              {EXIT_DHIKR_OPTIONS.map((option) => {
                const active = exitDhikrPhraseId === option.id;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => {
                      updateSettings({ exitDhikrPhraseId: option.id });
                      void speakExitDhikr({
                        enabled: true,
                        phraseId: option.id,
                        activeDhikrArabic: activeDhikr?.arabicText,
                        bypassCooldown: true,
                      });
                    }}
                    style={[
                      styles.soundChip,
                      {
                        borderColor: active ? theme.accent : theme.border,
                        backgroundColor: active ? theme.primaryLight : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.soundChipText,
                        { color: active ? theme.accent : theme.text },
                      ]}
                    >
                      {isArabic ? option.labelAr : option.labelEn}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Security & Backup Group */}
        <View style={[styles.group, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.row, { borderBottomColor: theme.border }]}>
            <View style={[styles.rowLeft, { flex: 1 }]}>
              <Fingerprint size={15} color={theme.accent} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {isArabic ? 'قفل التطبيق بالبصمة' : 'Biometric App Lock'}
                </Text>
                <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                  {isArabic
                    ? 'حماية التطبيق ببصمة الوجه أو الإصبع عند الفتح'
                    : 'Require Face ID or Fingerprint on app resume'}
                </Text>
              </View>
            </View>
            <Switch
              value={Boolean(settings.biometricLockEnabled)}
              onValueChange={(v) => void handleToggleBiometric(v)}
              trackColor={{ true: theme.accent, false: theme.border }}
            />
          </View>

          <Pressable
            onPress={() => void handleExportBackup()}
            style={[styles.row, { borderBottomColor: theme.border }]}
          >
            <View style={styles.rowLeft}>
              <Upload size={15} color={theme.accent} />
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {isArabic ? 'تصدير نسخة احتياطية (JSON)' : 'Export JSON Backup'}
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => void handleImportBackup()}
            style={[
              styles.row,
              { borderBottomWidth: hasRollbackSnapshot ? 1 : 0, borderBottomColor: theme.border },
            ]}
          >
            <View style={styles.rowLeft}>
              <Download size={15} color={theme.accent} />
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {isArabic ? 'استيراد نسخة احتياطية' : 'Import JSON Backup'}
              </Text>
            </View>
          </Pressable>

          {hasRollbackSnapshot && (
            <Pressable onPress={handleRollback} style={[styles.row, { borderBottomWidth: 0 }]}>
              <View style={styles.rowLeft}>
                <History size={15} color="#D4A853" />
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {isArabic ? 'التراجع إلى آخر نسخة محفوظة' : 'Rollback Last Snapshot'}
                </Text>
              </View>
            </Pressable>
          )}
        </View>

        {/* Community, Legal & Reset Group */}
        <View style={[styles.group, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Pressable
            onPress={() => void shareApp(isArabic)}
            style={[styles.row, { borderBottomColor: theme.border }]}
          >
            <View style={styles.rowLeft}>
              <Share2 size={15} color={theme.accent} />
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {isArabic ? 'مشاركة التطبيق' : 'Share App'}
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => void openWhatsAppSupport(isArabic)}
            style={[styles.row, { borderBottomColor: theme.border }]}
          >
            <View style={styles.rowLeft}>
              <MessageCircle size={15} color="#25D366" />
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {isArabic ? 'تواصل ودعم عبر واتساب' : 'WhatsApp Support'}
              </Text>
            </View>
          </Pressable>

          <Pressable onPress={onOpenPrivacy} style={[styles.row, { borderBottomColor: theme.border }]}>
            <View style={styles.rowLeft}>
              <ShieldCheck size={15} color={theme.accent} />
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {isArabic ? 'سياسة الخصوصية' : 'Privacy Policy'}
              </Text>
            </View>
          </Pressable>

          <Pressable onPress={onOpenTerms} style={[styles.row, { borderBottomColor: theme.border }]}>
            <View style={styles.rowLeft}>
              <FileText size={15} color={theme.accent} />
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {isArabic ? 'شروط الاستخدام' : 'Terms of Use'}
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() =>
              showConfirm({
                title: isArabic ? 'استعادة الإعدادات' : 'Reset Settings',
                message: isArabic
                  ? 'هل تريد استعادة الإعدادات الافتراضية؟'
                  : 'Restore default settings?',
                onConfirm: () => {
                  resetSettings();
                  showToast(isArabic ? 'تمت استعادة الإعدادات' : 'Settings restored', 'success');
                },
              })
            }
            style={[styles.row, { borderBottomColor: theme.border }]}
          >
            <View style={styles.rowLeft}>
              <RotateCcw size={15} color="#C8902D" />
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                {isArabic ? 'استعادة الإعدادات الافتراضية' : 'Reset Settings'}
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() =>
              showConfirm({
                title: isArabic ? 'مسح جميع البيانات' : 'Clear All Data',
                message: isArabic
                  ? 'سيتم تصفير الإحصائيات والأذكار المخصصة.'
                  : 'Reset all stats and custom dhikrs?',
                destructive: true,
                onConfirm: () => {
                  resetAllData();
                  showToast(isArabic ? 'تم مسح البيانات' : 'Data cleared', 'success');
                },
              })
            }
            style={[styles.row, { borderBottomWidth: 0 }]}
          >
            <View style={styles.rowLeft}>
              <Trash2 size={15} color="#C84F4F" />
              <Text style={[styles.rowTitle, { color: '#C84F4F' }]}>
                {isArabic ? 'مسح جميع البيانات' : 'Reset All Data'}
              </Text>
            </View>
          </Pressable>
        </View>

        <Text style={[styles.versionText, { color: theme.textSecondary }]}>
          {isArabic ? `سبّح · الإصدار ${APP_VERSION}` : `Sabbah · Version ${APP_VERSION}`}
        </Text>
      </ScrollView>

      <ColorThemePicker visible={showThemePicker} onClose={() => setShowThemePicker(false)} />
      <LanguagePicker visible={showLangPicker} onClose={() => setShowLangPicker(false)} />
      <CompassStylePicker visible={showCompassPicker} onClose={() => setShowCompassPicker(false)} />
      <TasbihSoundLibraryModal
        open={showSoundLibrary}
        onClose={() => setShowSoundLibrary(false)}
        selectedSoundId={settings.tapSoundId}
        soundEnabled={settings.sound}
        vibrationEnabled={settings.vibration}
        isArabic={isArabic}
        onSelectSound={(id) => {
          updateSettings({ tapSoundId: id });
          soundService.setTapSound(id);
        }}
        onToggleSound={() => updateSettings({ sound: !settings.sound })}
      />
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  content: { padding: 10, paddingBottom: 74 },
  title: { fontSize: 16, fontWeight: '900', marginBottom: 8 },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 9,
    borderRadius: 13,
    borderWidth: 1,
    marginBottom: 8,
  },
  group: {
    borderRadius: 13,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  rowTitle: { fontSize: 11.5, fontWeight: '800' },
  rowSub: { fontSize: 10, marginTop: 1 },
  rowVal: { fontSize: 10.5, fontWeight: '700' },
  subBlock: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  subBlockTitle: { fontSize: 10, fontWeight: '700', marginBottom: 5 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  soundRow: { paddingHorizontal: 10, paddingVertical: 6, gap: 5 },
  soundChip: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  soundChipText: { fontSize: 10, fontWeight: '700' },
  versionText: {
    textAlign: 'center',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
    marginBottom: 4,
  },
});
