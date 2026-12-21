import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Bell,
  BellOff,
  BellRing,
  Calendar,
  CheckCircle2,
  Circle,
  Compass,
  Heart,
  MapPin,
  Minus,
  Navigation,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sliders,
  Volume2,
  X,
} from 'lucide-react-native';
import { ThemedBackground } from '@/components/ThemedBackground';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useAdhanStore } from '@/hooks/useAdhanStore';
import { useDialog } from '@/providers/DialogProvider';
import { QIBLA_CITY_PRESETS } from '@/hooks/useQibla';
import {
  CALCULATION_METHODS,
  HIGH_LATITUDE_OPTIONS,
  PRE_ADHAN_OFFSETS,
  PRAYER_META,
  PRAYER_ORDER,
  formatPrayerTime,
  type ObligatoryPrayerKey,
} from '@/constants/adhan';
import { MUEZZIN_OPTIONS, formatAudioClock } from '@/utils/adhanAudioService';
import { getCardinalDirectionLabel, getQiblaMetrics } from '@/utils/qiblaUtils';

export function AdhanScreen() {
  const theme = useTheme();
  const { currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const { showToast } = useDialog();
  const router = useRouter();

  const {
    settings,
    location,
    selectedPresetId,
    cityNameAr,
    cityNameEn,
    isLoadingLocation,
    todayTimings,
    weekTimings,
    sunnahMilestones,
    loadingTimings,
    isUsingOfflineCalc,
    nextPrayer,
    completedPrayersToday,
    completedPrayerCount,
    isAdhanPlaying,
    isAdhanLoading,
    playingMuezzinId,
    adhanCurrentTime,
    adhanDuration,
    updateSettings,
    updatePrayerOffset,
    resetPrayerOffsets,
    togglePrayerAlert,
    togglePrayerCompleted,
    toggleFavoriteMuezzin,
    selectCityPreset,
    setCustomCoordinates,
    requestLocation,
    refreshTimings,
    testAdhanAlert,
    toggleMuezzinPlayback,
  } = useAdhanStore();

  const [activeSection, setActiveSection] = useState<'today' | 'week' | 'muezzins' | 'settings'>('today');
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [customLat, setCustomLat] = useState(String(location.latitude));
  const [customLng, setCustomLng] = useState(String(location.longitude));
  const [customCity, setCustomCity] = useState('');

  const cityDisplay = isArabic
    ? cityNameAr || 'مكة المكرمة'
    : cityNameEn || 'Makkah';
  const qiblaMetrics = getQiblaMetrics(location);
  const qiblaCardinal = getCardinalDirectionLabel(qiblaMetrics.bearing, isArabic);

  const handleApplyCustomLocation = () => {
    const lat = Number(customLat);
    const lng = Number(customLng);
    if (!setCustomCoordinates({ latitude: lat, longitude: lng }, customCity)) {
      showToast(
        isArabic ? 'يرجى إدخال إحداثيات جغرافية صحيحة' : 'Enter valid coordinates',
        'error'
      );
      return;
    }
    setShowLocationModal(false);
    showToast(isArabic ? 'تم تحديث الموقع الجغرافي' : 'Location updated', 'success');
  };

  return (
    <ThemedBackground>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header & Location */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: theme.text }]}>
              {isArabic ? 'مواقيت الصلاة والأذان' : 'Adhan & Prayer Times'}
            </Text>
            <Text style={[styles.subNote, { color: theme.textSecondary }]}>
              {isUsingOfflineCalc
                ? isArabic
                  ? 'حساب فلكي محلي دقيق بدون إنترنت'
                  : 'Offline astronomical calculation'
                : isArabic
                  ? 'متصل بخدمة المواقيت'
                  : 'Online prayer schedule'}
            </Text>
          </View>

          <Pressable
            onPress={() => setShowLocationModal(true)}
            style={[styles.gpsBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            <MapPin size={13} color={theme.accent} />
            <Text style={[styles.gpsText, { color: theme.text }]} numberOfLines={1}>
              {cityDisplay}
            </Text>
          </Pressable>
        </View>

        {/* Next Prayer Countdown Card */}
        <View style={[styles.heroCard, { backgroundColor: theme.card, borderColor: theme.accent }]}>
          <Text style={[styles.hijriText, { color: theme.accent }]}>
            {(isArabic ? todayTimings?.hijriDateAr : todayTimings?.hijriDateEn) ||
              todayTimings?.gregorianReadable ||
              ''}
          </Text>

          {nextPrayer ? (
            <>
              <Text style={[styles.nextTitle, { color: theme.text }]}>
                {isArabic
                  ? `الصلاة القادمة: ${PRAYER_META[nextPrayer.key].nameAr}`
                  : `Next Prayer: ${PRAYER_META[nextPrayer.key].nameEn}`}
                {nextPrayer.isTomorrow ? (isArabic ? ' (غداً)' : ' (Tomorrow)') : ''}
              </Text>
              <Text style={[styles.countdown, { color: theme.accent }]}>
                {nextPrayer.formattedCountdown}
              </Text>

              <View style={[styles.progressTrack, { backgroundColor: theme.progressTrack }]}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${nextPrayer.progressPercent}%`, backgroundColor: theme.accent },
                  ]}
                />
              </View>

              <View style={styles.heroFooterRow}>
                <Pressable
                  onPress={() =>
                    updateSettings({ timeFormat: settings.timeFormat === '12h' ? '24h' : '12h' })
                  }
                >
                  <Text style={[styles.formatToggle, { color: theme.textSecondary }]}>
                    {settings.timeFormat === '12h' ? '12H' : '24H'} ·{' '}
                    {formatPrayerTime(nextPrayer.time24, settings.timeFormat, isArabic)}
                  </Text>
                </Pressable>

                <Text style={[styles.fardCounter, { color: theme.accent }]}>
                  {isArabic
                    ? `الصلوات المكتملة اليوم: ${completedPrayerCount}/5`
                    : `Completed: ${completedPrayerCount}/5`}
                </Text>
              </View>
            </>
          ) : (
            <ActivityIndicator size="small" color={theme.accent} style={{ marginVertical: 16 }} />
          )}
        </View>

        {/* Live Qibla Quick-Jump Bridge */}
        <Pressable
          onPress={() => router.push('/(tabs)/qibla')}
          style={[
            styles.qiblaBridge,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={styles.qiblaBridgeLeft}>
            <Compass size={15} color={theme.accent} />
            <Text style={[styles.qiblaBridgeText, { color: theme.text }]} numberOfLines={1}>
              {isArabic
                ? `القبلة: ${qiblaMetrics.bearing.toFixed(0)}° (${qiblaCardinal}) · ${Math.round(qiblaMetrics.distanceKm).toLocaleString('en-US')} كم`
                : `Qibla: ${qiblaMetrics.bearing.toFixed(0)}° (${qiblaCardinal}) · ${Math.round(qiblaMetrics.distanceKm).toLocaleString('en-US')} km`}
            </Text>
          </View>
          <Text style={[styles.qiblaBridgeAction, { color: theme.accent }]}>
            {isArabic ? 'البوصلة ←' : 'Compass →'}
          </Text>
        </Pressable>

        {/* Sub-Navigation Tabs */}
        <View style={styles.tabRow}>
          {[
            { id: 'today', labelAr: 'اليوم', labelEn: 'Today' },
            { id: 'week', labelAr: '٧ أيام', labelEn: '7 Days' },
            { id: 'muezzins', labelAr: 'المؤذنون', labelEn: 'Muezzins' },
            { id: 'settings', labelAr: 'الضبط', labelEn: 'Setup' },
          ].map((tab) => {
            const active = activeSection === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() =>
                  setActiveSection(tab.id as 'today' | 'week' | 'muezzins' | 'settings')
                }
                style={[
                  styles.tabChip,
                  {
                    backgroundColor: active ? theme.buttonBg : theme.card,
                    borderColor: active ? theme.buttonBg : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabChipText,
                    { color: active ? theme.buttonText : theme.text },
                  ]}
                >
                  {isArabic ? tab.labelAr : tab.labelEn}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {activeSection === 'today' && (
          <>
            {/* Today's 6 Prayer Cards */}
            <View style={[styles.listCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
              {PRAYER_ORDER.map((key) => {
                const meta = PRAYER_META[key];
                const isNext = nextPrayer?.key === key && !nextPrayer.isTomorrow;
                const isDone = meta.isFard
                  ? Boolean(completedPrayersToday[key as ObligatoryPrayerKey])
                  : false;
                const alertOn = settings.enabledPrayers[key];
                const offset = settings.prayerOffsets[key] ?? 0;

                return (
                  <View
                    key={key}
                    style={[
                      styles.prayerRow,
                      {
                        borderBottomColor: theme.border,
                        backgroundColor: isNext ? theme.primaryLight : 'transparent',
                      },
                    ]}
                  >
                    <Pressable
                      onPress={() =>
                        meta.isFard && togglePrayerCompleted(key as ObligatoryPrayerKey)
                      }
                      style={styles.prayerLeft}
                    >
                      {meta.isFard ? (
                        isDone ? (
                          <CheckCircle2 size={16} color="#2D8B6F" />
                        ) : (
                          <Circle size={16} color={theme.textSecondary} />
                        )
                      ) : (
                        <View style={{ width: 16 }} />
                      )}
                      <View>
                        <Text style={[styles.prayerName, { color: theme.text }]}>
                          {isArabic ? meta.nameAr : meta.nameEn}
                        </Text>
                        {offset !== 0 && (
                          <Text style={{ fontSize: 9.5, color: theme.accent, fontWeight: '700' }}>
                            {offset > 0 ? `+${offset}` : offset} {isArabic ? 'د' : 'm'}
                          </Text>
                        )}
                      </View>
                    </Pressable>

                    <View style={styles.prayerRight}>
                      <Text style={[styles.prayerTime, { color: isNext ? theme.accent : theme.text }]}>
                        {todayTimings
                          ? formatPrayerTime(todayTimings.timings[key], settings.timeFormat, isArabic)
                          : '--:--'}
                      </Text>

                      <Pressable
                        onPress={() => togglePrayerAlert(key)}
                        style={styles.alertBtn}
                        accessibilityLabel={isArabic ? 'تنبيه الصلاة' : 'Prayer alert'}
                      >
                        {alertOn ? (
                          <Bell size={14} color={theme.accent} />
                        ) : (
                          <BellOff size={14} color={theme.textSecondary} />
                        )}
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Sunnah Milestones */}
            {sunnahMilestones && (
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  {isArabic ? 'أوقات مباركة ونوافل' : 'Sunnah Times'}
                </Text>
                <View style={styles.sunnahGrid}>
                  <View style={styles.sunnahItem}>
                    <Text style={[styles.sunnahLabel, { color: theme.textSecondary }]}>
                      {isArabic ? 'الإمساك' : 'Imsak'}
                    </Text>
                    <Text style={[styles.sunnahVal, { color: theme.text }]}>
                      {formatPrayerTime(sunnahMilestones.imsak, settings.timeFormat, isArabic)}
                    </Text>
                  </View>
                  <View style={styles.sunnahItem}>
                    <Text style={[styles.sunnahLabel, { color: theme.textSecondary }]}>
                      {isArabic ? 'صلاة الضحى' : 'Duha'}
                    </Text>
                    <Text style={[styles.sunnahVal, { color: theme.text }]}>
                      {formatPrayerTime(sunnahMilestones.duhaStart, settings.timeFormat, isArabic)}
                    </Text>
                  </View>
                  <View style={styles.sunnahItem}>
                    <Text style={[styles.sunnahLabel, { color: theme.textSecondary }]}>
                      {isArabic ? 'منتصف الليل' : 'Midnight'}
                    </Text>
                    <Text style={[styles.sunnahVal, { color: theme.text }]}>
                      {formatPrayerTime(sunnahMilestones.midnight, settings.timeFormat, isArabic)}
                    </Text>
                  </View>
                  <View style={styles.sunnahItem}>
                    <Text style={[styles.sunnahLabel, { color: theme.textSecondary }]}>
                      {isArabic ? 'الثلث الأخير' : 'Last Third'}
                    </Text>
                    <Text style={[styles.sunnahVal, { color: theme.accent }]}>
                      {formatPrayerTime(sunnahMilestones.lastThird, settings.timeFormat, isArabic)}
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </>
        )}

        {activeSection === 'week' && (
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.sectionHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Calendar size={16} color={theme.accent} />
                <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 0 }]}>
                  {isArabic ? 'جدول ٧ أيام القادمة' : '7-Day Schedule'}
                </Text>
              </View>
              <Pressable onPress={refreshTimings} style={{ padding: 6 }}>
                {loadingTimings ? (
                  <ActivityIndicator size="small" color={theme.accent} />
                ) : (
                  <RefreshCw size={15} color={theme.accent} />
                )}
              </Pressable>
            </View>

            {weekTimings.map((day, idx) => (
              <View
                key={`${day.dateKey}-${idx}`}
                style={[styles.weekRow, { borderTopColor: theme.border, borderTopWidth: idx > 0 ? 1 : 0 }]}
              >
                <Text style={[styles.weekDate, { color: theme.accent }]}>
                  {(isArabic ? day.hijriDateAr : day.hijriDateEn) || day.gregorianReadable}
                </Text>
                <View style={styles.weekTimesGrid}>
                  {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as ObligatoryPrayerKey[]).map((pk) => (
                    <View key={pk} style={styles.weekTimeCell}>
                      <Text style={{ fontSize: 10, color: theme.textSecondary }}>
                        {isArabic ? PRAYER_META[pk].nameAr : PRAYER_META[pk].nameEn}
                      </Text>
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.text }}>
                        {formatPrayerTime(day.timings[pk], settings.timeFormat, isArabic)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}

        {activeSection === 'muezzins' && (
          <View style={{ gap: 10, paddingHorizontal: 14 }}>
            {/* Test & Volume Controls */}
            <View style={[styles.cardNoMargin, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={styles.sectionHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Volume2 size={16} color={theme.accent} />
                  <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 0 }]}>
                    {isArabic ? 'مستوى صوت الأذان' : 'Adhan Volume'}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.accent }}>
                  {Math.round(settings.volume * 100)}%
                </Text>
              </View>

              <View style={styles.volRow}>
                <Pressable
                  onPress={() =>
                    updateSettings({ volume: Math.max(0.1, Number((settings.volume - 0.1).toFixed(2))) })
                  }
                  style={[styles.stepBtn, { borderColor: theme.border }]}
                >
                  <Minus size={14} color={theme.text} />
                </Pressable>
                <View style={[styles.progressTrack, { flex: 1, backgroundColor: theme.progressTrack }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.round(settings.volume * 100)}%`, backgroundColor: theme.accent },
                    ]}
                  />
                </View>
                <Pressable
                  onPress={() =>
                    updateSettings({ volume: Math.min(1, Number((settings.volume + 0.1).toFixed(2))) })
                  }
                  style={[styles.stepBtn, { borderColor: theme.border }]}
                >
                  <Plus size={14} color={theme.text} />
                </Pressable>
              </View>

              <Pressable
                onPress={() => void testAdhanAlert()}
                style={[styles.testBtn, { backgroundColor: theme.buttonBg }]}
              >
                <BellRing size={15} color={theme.buttonText} />
                <Text style={[styles.testBtnText, { color: theme.buttonText }]}>
                  {isArabic ? 'اختبار تنبيه وصوت الأذان الآن' : 'Test Adhan Alert Now'}
                </Text>
              </Pressable>
            </View>

            {MUEZZIN_OPTIONS.map((m) => {
              const isSelected = settings.muezzinId === m.id;
              const isFav = settings.favoriteMuezzins.includes(m.id);
              const isThisPlaying = playingMuezzinId === m.id && isAdhanPlaying;
              const isThisLoading = playingMuezzinId === m.id && isAdhanLoading;

              return (
                <Pressable
                  key={m.id}
                  onPress={() => updateSettings({ muezzinId: m.id })}
                  style={[
                    styles.muezzinCard,
                    {
                      backgroundColor: theme.card,
                      borderColor: isSelected ? theme.accent : theme.border,
                    },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={[styles.prayerName, { color: theme.text }]} numberOfLines={1}>
                        {isArabic ? m.nameAr : m.nameEn}
                      </Text>
                      {isSelected && (
                        <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.accent }}>
                          · {isArabic ? 'المعتمد' : 'Selected'}
                        </Text>
                      )}
                    </View>
                    <Text style={{ fontSize: 11, color: theme.textSecondary, marginTop: 2 }}>
                      {isArabic ? `${m.originAr} · ${m.maqamAr}` : `${m.originEn} · ${m.maqamEn}`}
                    </Text>
                    {playingMuezzinId === m.id && adhanDuration > 0 && (
                      <Text style={{ fontSize: 10.5, color: theme.accent, marginTop: 3 }}>
                        {formatAudioClock(adhanCurrentTime)} / {formatAudioClock(adhanDuration)}
                      </Text>
                    )}
                  </View>

                  <View style={styles.muezzinActions}>
                    <Pressable onPress={() => toggleFavoriteMuezzin(m.id)} style={{ padding: 6 }}>
                      <Heart
                        size={16}
                        color={isFav ? '#F43F5E' : theme.textSecondary}
                        fill={isFav ? '#F43F5E' : 'transparent'}
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => void toggleMuezzinPlayback(m.id)}
                      style={[styles.playSquare, { backgroundColor: theme.primaryLight }]}
                    >
                      {isThisLoading ? (
                        <ActivityIndicator size="small" color={theme.accent} />
                      ) : isThisPlaying ? (
                        <Pause size={16} color={theme.accent} />
                      ) : (
                        <Play size={16} color={theme.accent} />
                      )}
                    </Pressable>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {activeSection === 'settings' && (
          <View style={{ gap: 12, paddingHorizontal: 14 }}>
            {/* Alerts & Automation */}
            <View style={[styles.cardNoMargin, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={styles.switchRow}>
                <Text style={[styles.prayerName, { color: theme.text }]}>
                  {isArabic ? 'تفعيل تنبيهات الأذان' : 'Adhan Notifications'}
                </Text>
                <Switch
                  value={settings.notificationsEnabled}
                  onValueChange={(v) => updateSettings({ notificationsEnabled: v })}
                  trackColor={{ true: theme.accent, false: theme.border }}
                />
              </View>
              <View style={styles.switchRow}>
                <Text style={[styles.prayerName, { color: theme.text }]}>
                  {isArabic ? 'تشغيل الأذان تلقائياً وقت الصلاة' : 'Auto-play Adhan'}
                </Text>
                <Switch
                  value={settings.autoPlayAdhan}
                  onValueChange={(v) => updateSettings({ autoPlayAdhan: v })}
                  trackColor={{ true: theme.accent, false: theme.border }}
                />
              </View>

              <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
                {isArabic ? 'التنبيه قبل الأذان (دقائق)' : 'Pre-Adhan Reminder'}
              </Text>
              <View style={styles.chipRow}>
                {PRE_ADHAN_OFFSETS.map((min) => {
                  const active = settings.preAdhanOffsetMin === min;
                  return (
                    <Pressable
                      key={min}
                      onPress={() => updateSettings({ preAdhanOffsetMin: min })}
                      style={[
                        styles.smallChip,
                        {
                          backgroundColor: active ? theme.buttonBg : 'transparent',
                          borderColor: active ? theme.buttonBg : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '800',
                          color: active ? theme.buttonText : theme.text,
                        }}
                      >
                        {min === 0 ? (isArabic ? 'وقت الأذان' : 'On time') : `${min} ${isArabic ? 'د' : 'm'}`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Calculation Method & Juristic */}
            <View style={[styles.cardNoMargin, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {isArabic ? 'طريقة الحساب الفقهية' : 'Calculation Method'}
              </Text>
              <View style={{ gap: 8 }}>
                {CALCULATION_METHODS.map((m) => {
                  const active = settings.calculationMethod === m.id;
                  return (
                    <Pressable
                      key={m.id}
                      onPress={() => updateSettings({ calculationMethod: m.id })}
                      style={[
                        styles.optionRow,
                        {
                          borderColor: active ? theme.accent : theme.border,
                          backgroundColor: active ? theme.primaryLight : 'transparent',
                        },
                      ]}
                    >
                      <Text style={[styles.prayerName, { fontSize: 13.5, color: theme.text }]}>
                        {isArabic ? m.nameAr : m.nameEn}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textSecondary }}>
                        {isArabic ? m.specsAr : m.specsEn}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[styles.subLabel, { color: theme.textSecondary, marginTop: 8 }]}>
                {isArabic ? 'المذهب لحساب العصر' : 'Asr Juristic School'}
              </Text>
              <View style={styles.chipRow}>
                {[
                  { id: 0 as const, labelAr: 'الجمهور (الشافعي/المالكي/الحنبلي)', labelEn: 'Standard' },
                  { id: 1 as const, labelAr: 'المذهب الحنفي', labelEn: 'Hanafi' },
                ].map((s) => {
                  const active = settings.asrSchool === s.id;
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => updateSettings({ asrSchool: s.id })}
                      style={[
                        styles.smallChip,
                        {
                          flex: 1,
                          backgroundColor: active ? theme.buttonBg : 'transparent',
                          borderColor: active ? theme.buttonBg : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '800',
                          color: active ? theme.buttonText : theme.text,
                        }}
                        numberOfLines={1}
                      >
                        {isArabic ? s.labelAr : s.labelEn}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[styles.subLabel, { color: theme.textSecondary, marginTop: 8 }]}>
                {isArabic ? 'قاعدة خطوط العرض العليا' : 'High Latitude Rule'}
              </Text>
              <View style={styles.chipRow}>
                {HIGH_LATITUDE_OPTIONS.map((opt) => {
                  const active = settings.highLatitudeRule === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => updateSettings({ highLatitudeRule: opt.id })}
                      style={[
                        styles.smallChip,
                        {
                          flex: 1,
                          backgroundColor: active ? theme.buttonBg : 'transparent',
                          borderColor: active ? theme.buttonBg : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 10.5,
                          fontWeight: '800',
                          color: active ? theme.buttonText : theme.text,
                        }}
                        numberOfLines={1}
                      >
                        {isArabic ? opt.labelAr : opt.labelEn}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Manual Minute Offsets */}
            <View style={[styles.cardNoMargin, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <View style={styles.sectionHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Sliders size={15} color={theme.accent} />
                  <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 0 }]}>
                    {isArabic ? 'تعديل الدقائق يدوياً' : 'Manual Minute Adjustments'}
                  </Text>
                </View>
                <Pressable onPress={resetPrayerOffsets} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <RotateCcw size={13} color={theme.accent} />
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.accent }}>
                    {isArabic ? 'تصفير' : 'Reset'}
                  </Text>
                </Pressable>
              </View>

              {PRAYER_ORDER.map((pk) => {
                const offset = settings.prayerOffsets[pk] ?? 0;
                return (
                  <View key={pk} style={styles.offsetRow}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                      {isArabic ? PRAYER_META[pk].nameAr : PRAYER_META[pk].nameEn}
                    </Text>
                    <View style={styles.offsetBtns}>
                      <Pressable
                        onPress={() => updatePrayerOffset(pk, -1, 'delta')}
                        style={[styles.stepBtn, { borderColor: theme.border }]}
                      >
                        <Minus size={13} color={theme.text} />
                      </Pressable>
                      <Text style={{ width: 42, textAlign: 'center', fontWeight: '800', color: theme.accent }}>
                        {offset > 0 ? `+${offset}` : offset}
                      </Text>
                      <Pressable
                        onPress={() => updatePrayerOffset(pk, 1, 'delta')}
                        style={[styles.stepBtn, { borderColor: theme.border }]}
                      >
                        <Plus size={13} color={theme.text} />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Location Picker Modal */}
      <Modal
        visible={showLocationModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowLocationModal(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setShowLocationModal(false)}>
          <Pressable
            onPress={() => {}}
            style={[styles.modalSheet, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 0 }]}>
                {isArabic ? 'تحديد الموقع الجغرافي' : 'Select Location'}
              </Text>
              <Pressable onPress={() => setShowLocationModal(false)} style={{ padding: 6 }}>
                <X size={20} color={theme.text} />
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                requestLocation();
                setShowLocationModal(false);
              }}
              style={[styles.gpsActionBtn, { backgroundColor: theme.buttonBg }]}
            >
              {isLoadingLocation ? (
                <ActivityIndicator size="small" color={theme.buttonText} />
              ) : (
                <Navigation size={15} color={theme.buttonText} />
              )}
              <Text style={[styles.testBtnText, { color: theme.buttonText }]}>
                {isArabic ? 'تحديد موقعي الحالي تلقائياً (GPS)' : 'Use Current GPS Location'}
              </Text>
            </Pressable>

            <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
              {isArabic ? 'مدن سريعة' : 'Quick Cities'}
            </Text>
            <ScrollView style={{ maxHeight: 190 }}>
              <View style={styles.cityGrid}>
                {QIBLA_CITY_PRESETS.map((city) => {
                  const active = selectedPresetId === city.id;
                  return (
                    <Pressable
                      key={city.id}
                      onPress={() => {
                        selectCityPreset(city);
                        setShowLocationModal(false);
                      }}
                      style={[
                        styles.cityChip,
                        {
                          borderColor: active ? theme.accent : theme.border,
                          backgroundColor: active ? theme.primaryLight : 'transparent',
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: theme.text }}>
                        {isArabic ? city.nameAr : city.nameEn}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <Text style={[styles.subLabel, { color: theme.textSecondary, marginTop: 8 }]}>
              {isArabic ? 'إحداثيات مخصصة' : 'Custom Coordinates'}
            </Text>
            <TextInput
              value={customCity}
              onChangeText={setCustomCity}
              placeholder={isArabic ? 'اسم المدينة (اختياري)' : 'City label (optional)'}
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={customLat}
                onChangeText={setCustomLat}
                keyboardType="numeric"
                placeholder="Latitude"
                placeholderTextColor={theme.textSecondary}
                style={[styles.input, { flex: 1, borderColor: theme.border, color: theme.text }]}
              />
              <TextInput
                value={customLng}
                onChangeText={setCustomLng}
                keyboardType="numeric"
                placeholder="Longitude"
                placeholderTextColor={theme.textSecondary}
                style={[styles.input, { flex: 1, borderColor: theme.border, color: theme.text }]}
              />
            </View>
            <Pressable
              onPress={handleApplyCustomLocation}
              style={[styles.gpsActionBtn, { backgroundColor: theme.accent }]}
            >
              <Text style={[styles.testBtnText, { color: '#0B0A07' }]}>
                {isArabic ? 'اعتماد الإحداثيات' : 'Apply Coordinates'}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 74, paddingTop: 4 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    marginBottom: 6,
    gap: 6,
  },
  title: { fontSize: 15.5, fontWeight: '900' },
  subNote: { fontSize: 9.5, fontWeight: '600', marginTop: 1 },
  gpsBtn: {
    maxWidth: 130,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  gpsText: { fontSize: 10, fontWeight: '700' },
  heroCard: {
    marginHorizontal: 10,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1.2,
    alignItems: 'center',
    marginBottom: 8,
  },
  hijriText: { fontSize: 10, fontWeight: '800', marginBottom: 2 },
  nextTitle: { fontSize: 13, fontWeight: '900' },
  countdown: { fontSize: 22, fontWeight: '900', marginVertical: 3 },
  progressTrack: {
    width: '100%',
    height: 5,
    borderRadius: 99,
    overflow: 'hidden',
    marginVertical: 3,
  },
  progressFill: { height: '100%', borderRadius: 99 },
  heroFooterRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 3,
  },
  formatToggle: { fontSize: 10, fontWeight: '700' },
  fardCounter: { fontSize: 10, fontWeight: '800' },
  qiblaBridge: {
    marginHorizontal: 10,
    marginBottom: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  qiblaBridgeLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  qiblaBridgeText: { fontSize: 10.5, fontWeight: '700' },
  qiblaBridgeAction: { fontSize: 10.5, fontWeight: '900' },
  tabRow: {
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  tabChip: {
    flex: 1,
    minHeight: 29,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabChipText: { fontSize: 10, fontWeight: '800' },
  listCard: {
    marginHorizontal: 10,
    borderRadius: 13,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 8,
  },
  prayerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  prayerLeft: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  prayerRight: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  prayerName: { fontSize: 12, fontWeight: '800' },
  prayerTime: { fontSize: 12, fontWeight: '800' },
  alertBtn: { padding: 4 },
  card: {
    marginHorizontal: 10,
    borderRadius: 13,
    borderWidth: 1,
    padding: 10,
    marginBottom: 8,
  },
  cardNoMargin: {
    borderRadius: 13,
    borderWidth: 1,
    padding: 10,
    gap: 6,
  },
  sectionTitle: { fontSize: 12, fontWeight: '800', marginBottom: 6 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  sunnahGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sunnahItem: { width: '47%' },
  sunnahLabel: { fontSize: 9.5, fontWeight: '700' },
  sunnahVal: { fontSize: 11.5, fontWeight: '800', marginTop: 1 },
  weekRow: { paddingVertical: 6 },
  weekDate: { fontSize: 10, fontWeight: '800', marginBottom: 3 },
  weekTimesGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  weekTimeCell: { alignItems: 'center' },
  volRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: {
    width: 27,
    height: 27,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  testBtn: {
    minHeight: 32,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 2,
  },
  testBtnText: { fontSize: 11, fontWeight: '800' },
  muezzinCard: {
    borderRadius: 11,
    borderWidth: 1,
    padding: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  muezzinActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  playSquare: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  subLabel: { fontSize: 10, fontWeight: '700' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  smallChip: {
    minHeight: 27,
    paddingHorizontal: 7,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionRow: {
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    gap: 2,
  },
  offsetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  offsetBtns: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 12,
    borderWidth: 1,
    gap: 6,
  },
  gpsActionBtn: {
    minHeight: 32,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  cityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  cityChip: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 11.5,
    fontWeight: '700',
  },
});
