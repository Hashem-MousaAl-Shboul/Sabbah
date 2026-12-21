import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  BarChart3,
  BookOpen,
  Palette,
  Plus,
  Trash2,
  Trophy,
  X,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedBackground } from '@/components/ThemedBackground';
import { TasbihSceneCanvas } from '@/components/TasbihSceneCanvas';
import { ColorThemePicker } from '@/components/ColorThemePicker';
import { TasbihLeaderboardModal } from '@/components/TasbihLeaderboardModal';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTasbihUsers } from '@/hooks/useTasbihUsers';
import { useTasbihLeaderboard } from '@/hooks/useTasbihLeaderboard';
import { useDialog } from '@/providers/DialogProvider';
import { useTheme } from '@/theme/useTheme';
import {
  COMMON_DHIKR_PRESETS,
  DHIKR_LIBRARY_CATEGORIES,
  type DhikrLibraryCategoryId,
} from '@/constants/dhikr';
import { DEFAULT_TASBIH_CHARACTER_ID } from '@/constants/tasbihCharacters';
import { getLocalDateKey } from '@/utils/notificationService';
import type { HexColor } from '@/types';

interface TasbihScreenProps {
  onOpenStatistics: () => void;
}

const PRESET_COLORS: HexColor[] = [
  '#B95729',
  '#2D8B6F',
  '#3777A8',
  '#7656A8',
  '#D4A853',
  '#B85D78',
];

export function TasbihScreen({ onOpenStatistics }: TasbihScreenProps) {
  const {
    dhikrList,
    activeDhikrIndex,
    activeDhikr,
    settings,
    incrementDhikr,
    decrementDhikr,
    resetCurrentDhikr,
    setActiveDhikr,
    addCustomDhikr,
    saveDhikrPreset,
    deleteCustomDhikr,
    updateDhikrTarget,
    updateSettings,
    getTodayStats,
    getTotalCount,
    getStreak,
  } = useTasbihStore();
  const { currentLanguage, t } = useLanguageStore();
  const { showToast, showConfirm } = useDialog();
  const theme = useTheme();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';

  const todayStats = getTodayStats();
  const totalCount = getTotalCount();
  const streak = getStreak();
  const todayDateKey = getLocalDateKey(new Date());

  const {
    users: localUsers,
    activeUserId: activeLocalUserId,
    addUser: addLocalUser,
    switchUser: switchLocalUser,
    removeUser: removeLocalUser,
    recordTapForActiveUser,
  } = useTasbihUsers(totalCount, todayStats.count);

  const leaderboard = useTasbihLeaderboard({
    totalCount,
    todayCount: todayStats.count,
    todayDate: todayDateKey,
    streak,
  });

  const [tabMode, setTabMode] = useState<'counter' | 'library'>('counter');
  const [libraryCategory, setLibraryCategory] = useState<DhikrLibraryCategoryId>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);

  const [arabicText, setArabicText] = useState('');
  const [transliteration, setTransliteration] = useState('');
  const [translation, setTranslation] = useState('');
  const [targetCount, setTargetCount] = useState('100');
  const [selectedColor, setSelectedColor] = useState<HexColor>('#B95729');

  const handleTap = () => {
    const result = incrementDhikr();
    recordTapForActiveUser();
    if (result.completed && activeDhikr && result.newCount === activeDhikr.targetCount) {
      showToast(`تقبل الله منا ومنكم · ${activeDhikr.arabicText}`, 'success');
    }
  };

  const handleReset = () => {
    if (!activeDhikr || activeDhikr.count === 0) return;
    showConfirm({
      title: t('resetCounter') || 'تصفير العداد',
      message: t('resetCounterConfirm') || 'هل تريد تصفير عداد هذا الذكر؟',
      confirmText: t('reset') || 'تصفير',
      cancelText: t('cancel') || 'إلغاء',
      destructive: true,
      onConfirm: resetCurrentDhikr,
    });
  };

  const handleAddSubmit = () => {
    const cleaned = arabicText.trim();
    if (!cleaned) {
      showToast(isArabic ? 'يرجى إدخال نص الذكر' : 'Please enter dhikr text', 'error');
      return;
    }
    const parsedTarget = Math.max(1, Number(targetCount) || 100);
    addCustomDhikr({
      arabicText: cleaned,
      transliteration: transliteration.trim() || cleaned,
      translation: translation.trim(),
      targetCount: parsedTarget,
      color: selectedColor,
      category: 'custom',
    });
    setArabicText('');
    setTransliteration('');
    setTranslation('');
    setTargetCount('100');
    setShowAddModal(false);
    showToast(isArabic ? 'تمت إضافة الذكر بنجاح' : 'Dhikr added', 'success');
  };

  const filteredPresets = useMemo(
    () =>
      libraryCategory === 'all'
        ? COMMON_DHIKR_PRESETS
        : COMMON_DHIKR_PRESETS.filter((p) => p.category === libraryCategory),
    [libraryCategory]
  );

  const activeSegBg = theme.isGolden ? '#F5C451' : theme.isDarkLike ? '#E5BC66' : '#32150A';
  const activeSegText = theme.isDarkLike ? '#0E1525' : '#FFFBF4';
  const accentColor = theme.isGolden ? '#F5C451' : theme.isDarkLike ? '#E5BC66' : '#B84A27';
  const hasDefaultBackground =
    theme.backgroundTheme.key === 'default' && !theme.backgroundTheme.customUri;
  const skyGradientColors: readonly [string, string, ...string[]] = theme.isGolden
    ? ['#0B0A07', '#151109', '#201A0C']
    : theme.isDarkLike
      ? ['#0E1525', '#131D33', '#1A2742']
      : ['#FFFBF0', '#FCEAD2', '#F7CFA2', '#EAB079', '#D78449', '#C67339'];
  const skyGradientLocations: readonly [number, number, ...number[]] | undefined =
    theme.isGolden || theme.isDarkLike ? undefined : [0, 0.24, 0.52, 0.76, 0.9, 1];
  const glassBg = theme.isGolden
    ? 'rgba(20, 16, 8, 0.62)'
    : theme.isDarkLike
      ? 'rgba(18, 26, 44, 0.62)'
      : 'rgba(255, 251, 242, 0.64)';

  return (
    <ThemedBackground>
      {hasDefaultBackground && (
        <LinearGradient
          colors={skyGradientColors}
          locations={skyGradientLocations}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />
      )}

      <View style={styles.root}>
        {/* Minimal Floating Top Bar */}
        <View style={styles.topBar}>
          <View style={[styles.segmentedWrap, { backgroundColor: glassBg, borderColor: theme.border }]}>
            <Pressable
              onPress={() => setTabMode('counter')}
              style={[styles.segTab, tabMode === 'counter' && { backgroundColor: activeSegBg }]}
            >
              <Text
                style={[styles.segText, { color: tabMode === 'counter' ? activeSegText : theme.text }]}
              >
                {isArabic ? 'المسبحة' : 'Counter'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTabMode('library')}
              style={[styles.segTab, tabMode === 'library' && { backgroundColor: activeSegBg }]}
            >
              <BookOpen size={12} color={tabMode === 'library' ? activeSegText : accentColor} />
              <Text
                style={[styles.segText, { color: tabMode === 'library' ? activeSegText : theme.text }]}
              >
                {isArabic ? 'المكتبة' : 'Library'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.topActions}>
            <Pressable
              onPress={() => setShowLeaderboardModal(true)}
              style={[styles.iconBtn, { backgroundColor: glassBg, borderColor: theme.border }]}
              accessibilityLabel={isArabic ? 'المتصدرون' : 'Leaderboard'}
            >
              <Trophy size={15} color={accentColor} />
            </Pressable>

            <Pressable
              onPress={() => setShowThemePicker(true)}
              style={[styles.iconBtn, { backgroundColor: glassBg, borderColor: theme.border }]}
              accessibilityLabel={isArabic ? 'المظهر والشخصية' : 'Theme'}
            >
              <Palette size={15} color={accentColor} />
            </Pressable>

            <Pressable
              onPress={onOpenStatistics}
              style={[styles.iconBtn, { backgroundColor: glassBg, borderColor: theme.border }]}
              accessibilityLabel={isArabic ? 'الإحصائيات' : 'Statistics'}
            >
              <BarChart3 size={15} color={accentColor} />
            </Pressable>

            <Pressable
              onPress={() => setShowAddModal(true)}
              style={[styles.addCircleBtn, { backgroundColor: accentColor }]}
              accessibilityLabel={isArabic ? 'إضافة ذكر مخصص' : 'Add custom dhikr'}
            >
              <Plus size={16} color={theme.isDarkLike ? '#0B0A07' : '#FFFDF9'} />
            </Pressable>
          </View>
        </View>

        {tabMode === 'counter' ? (
          <View style={styles.counterContainer}>
            {/* Borderless Underline Dhikr Ribbon */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.dhikrScroll}
              style={styles.dhikrStrip}
            >
              {dhikrList.map((item, idx) => {
                const active = idx === activeDhikrIndex;
                const isCustom = item.id.startsWith('custom-');
                return (
                  <View key={item.id} style={styles.dhikrItemWrap}>
                    <Pressable
                      onPress={() => setActiveDhikr(idx)}
                      style={[
                        styles.dhikrTab,
                        active && { borderBottomColor: accentColor, borderBottomWidth: 2 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dhikrTabTitle,
                          { color: active ? theme.text : theme.textSecondary, opacity: active ? 1 : 0.78 },
                        ]}
                        numberOfLines={1}
                      >
                        {item.arabicText}
                      </Text>
                    </Pressable>
                    {isCustom && active && (
                      <Pressable onPress={() => deleteCustomDhikr(item.id)} hitSlop={8}>
                        <Trash2 size={13} color={theme.textSecondary} />
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </ScrollView>

            {/* Quiet Luminous Sanctuary Stage */}
            <View style={styles.stageWrap}>
              {activeDhikr && (
                <TasbihSceneCanvas
                  dhikr={activeDhikr}
                  onTap={handleTap}
                  onSelectTargetCount={(nextTarget) =>
                    updateDhikrTarget(activeDhikr.id, nextTarget, true)
                  }
                  showTransliteration={settings.showTransliteration}
                  showTranslation={settings.showTranslation}
                  isArabic={isArabic}
                  characterId={settings.tasbihCharacterId || DEFAULT_TASBIH_CHARACTER_ID}
                  vibrationEnabled={settings.vibration}
                  onToggleVibration={() => updateSettings({ vibration: !settings.vibration })}
                  onDecrement={decrementDhikr}
                  onReset={handleReset}
                />
              )}
            </View>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.libraryScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.libraryHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {isArabic ? 'مكتبة الأذكار' : 'Dhikr Library'}
              </Text>
              <Pressable
                onPress={() => setShowAddModal(true)}
                style={[styles.addBtn, { backgroundColor: theme.buttonBg }]}
              >
                <Plus size={13} color={theme.buttonText} />
                <Text style={[styles.addBtnText, { color: theme.buttonText }]}>
                  {isArabic ? 'ذكر مخصص' : 'Custom'}
                </Text>
              </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              {DHIKR_LIBRARY_CATEGORIES.map((cat) => {
                const active = cat.id === libraryCategory;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setLibraryCategory(cat.id)}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor: active ? accentColor : theme.card,
                        borderColor: active ? accentColor : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.catText,
                        { color: active ? (theme.isDarkLike ? '#0B0A07' : '#FFFDF9') : theme.text },
                      ]}
                    >
                      {isArabic ? cat.nameAr : cat.nameEn}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <FlatList
              data={filteredPresets}
              scrollEnabled={false}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <View
                  style={[styles.presetCard, { backgroundColor: theme.card, borderColor: theme.border }]}
                >
                  <Text style={[styles.presetArabic, { color: theme.text }]}>{item.arabicText}</Text>
                  <Text style={[styles.presetRef, { color: theme.textSecondary }]}>
                    {isArabic ? item.referenceAr : item.referenceEn} · {item.targetCount}
                  </Text>
                  <Pressable
                    onPress={() => {
                      saveDhikrPreset(
                        {
                          arabicText: item.arabicText,
                          transliteration: item.transliteration,
                          translation: item.translation,
                          targetCount: item.targetCount,
                          color: item.color,
                          category: item.category,
                        },
                        true
                      );
                      setTabMode('counter');
                      showToast(
                        isArabic ? 'تم تفعيل الذكر في العداد' : 'Activated in counter',
                        'success'
                      );
                    }}
                    style={[styles.useBtn, { backgroundColor: theme.buttonBg }]}
                  >
                    <Text style={[styles.useBtnText, { color: theme.buttonText }]}>
                      {isArabic ? 'استخدام في المسبحة' : 'Use in Counter'}
                    </Text>
                  </Pressable>
                </View>
              )}
            />
          </ScrollView>
        )}
      </View>

      {/* Add Custom Dhikr Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setShowAddModal(false)}>
          <Pressable
            onPress={() => {}}
            style={[styles.modalSheet, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {isArabic ? 'إضافة ذكر مخصص' : 'Add Custom Dhikr'}
              </Text>
              <Pressable onPress={() => setShowAddModal(false)}>
                <X size={20} color={theme.text} />
              </Pressable>
            </View>

            <TextInput
              placeholder={isArabic ? 'نص الذكر بالعربية' : 'Arabic Dhikr Text'}
              placeholderTextColor={theme.textSecondary}
              value={arabicText}
              onChangeText={setArabicText}
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
            />
            <TextInput
              placeholder={isArabic ? 'النطق اللاتيني (اختياري)' : 'Transliteration (optional)'}
              placeholderTextColor={theme.textSecondary}
              value={transliteration}
              onChangeText={setTransliteration}
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
            />
            <TextInput
              placeholder={isArabic ? 'الهدف المطلوب (مثلاً 100)' : 'Target count'}
              placeholderTextColor={theme.textSecondary}
              keyboardType="numeric"
              value={targetCount}
              onChangeText={setTargetCount}
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
            />

            <View style={styles.colorRow}>
              {PRESET_COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setSelectedColor(c)}
                  style={[
                    styles.colorCircle,
                    {
                      backgroundColor: c,
                      borderWidth: selectedColor === c ? 3 : 0,
                      borderColor: '#FFF',
                    },
                  ]}
                />
              ))}
            </View>

            <Pressable
              onPress={handleAddSubmit}
              style={[styles.submitBtn, { backgroundColor: theme.buttonBg }]}
            >
              <Text style={[styles.submitText, { color: theme.buttonText }]}>
                {isArabic ? 'حفظ وإضافة' : 'Save Dhikr'}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <ColorThemePicker visible={showThemePicker} onClose={() => setShowThemePicker(false)} />

      <TasbihLeaderboardModal
        open={showLeaderboardModal}
        onClose={() => setShowLeaderboardModal(false)}
        user={leaderboard.user}
        authReady={leaderboard.authReady}
        entries={leaderboard.entries}
        myEntry={leaderboard.myEntry}
        myRank={leaderboard.myRank}
        cloudActiveTodayCount={leaderboard.cloudActiveTodayCount}
        cloudTotalTasbih={leaderboard.cloudTotalTasbih}
        isLoading={leaderboard.isLoading}
        isSyncing={leaderboard.isSyncing}
        isSigningIn={leaderboard.isSigningIn}
        errorMessage={leaderboard.errorMessage}
        currentLocalDate={leaderboard.currentLocalDate}
        localTotalCount={totalCount}
        localTodayCount={todayStats.count}
        localStreak={streak}
        localUsers={localUsers}
        activeLocalUserId={activeLocalUserId}
        onAddLocalUser={addLocalUser}
        onSwitchLocalUser={switchLocalUser}
        onRemoveLocalUser={removeLocalUser}
        getSortedEntries={leaderboard.getSortedEntries}
        onSignIn={leaderboard.signInWithGoogle}
        onSwitchGoogleAccount={leaderboard.switchGoogleAccount}
        onSignOut={leaderboard.signOutUser}
        onSyncNow={leaderboard.syncScore}
        onUpdateDisplayName={leaderboard.updateDisplayName}
        onLeaveLeaderboard={leaderboard.leaveLeaderboard}
      />
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingTop: 2,
    paddingBottom: 2,
    gap: 5,
  },
  segmentedWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 2,
    borderRadius: 10,
    borderWidth: 1,
    gap: 2,
  },
  segTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    height: 25,
    borderRadius: 8,
  },
  segText: { fontSize: 10.5, fontWeight: '800' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCircleBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterContainer: { flex: 1, position: 'relative' },
  dhikrStrip: { flexGrow: 0, maxHeight: 32 },
  dhikrScroll: { paddingHorizontal: 12, gap: 12, alignItems: 'center' },
  dhikrItemWrap: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  dhikrTab: { paddingVertical: 4 },
  dhikrTabTitle: { fontSize: 11.5, fontWeight: '800', maxWidth: 138 },
  stageWrap: { flex: 1 },
  libraryScroll: { paddingHorizontal: 12, paddingTop: 6, paddingBottom: 78 },
  libraryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 14, fontWeight: '800' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  addBtnText: { fontSize: 11, fontWeight: '800' },
  catChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    marginRight: 6,
  },
  catText: { fontSize: 10.5, fontWeight: '800' },
  presetCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  presetArabic: { fontSize: 15, fontWeight: '800', marginBottom: 3 },
  presetRef: { fontSize: 10.5, marginBottom: 8 },
  useBtn: { paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  useBtnText: { fontSize: 11.5, fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    borderWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 15, fontWeight: '800' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    marginBottom: 8,
  },
  colorRow: { flexDirection: 'row', gap: 10, marginVertical: 8, justifyContent: 'center' },
  colorCircle: { width: 26, height: 26, borderRadius: 13 },
  submitBtn: { paddingVertical: 11, borderRadius: 12, alignItems: 'center', marginTop: 6 },
  submitText: { fontSize: 13, fontWeight: '800' },
});
