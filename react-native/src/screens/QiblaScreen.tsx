import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Compass,
  MapPin,
  Minus,
  Navigation,
  Palette,
  Plus,
  X,
} from 'lucide-react-native';
import { ThemedBackground } from '@/components/ThemedBackground';
import { CompassStylePicker } from '@/components/CompassStylePicker';
import { QiblaCompassDial } from '@/components/QiblaCompassDial';
import { useCompassStyleStore } from '@/providers/CompassStyleProvider';
import { getCompassTheme } from '@/constants/compassThemes';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { QIBLA_CITY_PRESETS, useQibla } from '@/hooks/useQibla';
import { useDialog } from '@/providers/DialogProvider';
import {
  formatDecimalCoordinate,
  getCardinalDirectionLabel,
} from '@/utils/qiblaUtils';

export function QiblaScreen() {
  const theme = useTheme();
  const { currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const { showToast } = useDialog();
  const { dialStyle, arrowColor } = useCompassStyleStore();
  const compassTheme = getCompassTheme(dialStyle, arrowColor);

  const {
    location,
    selectedPresetId,
    cityNameAr,
    cityNameEn,
    qiblaBearing,
    heading,
    distanceToKaaba,
    isAtKaaba,
    isAligned,
    accuracy,
    hasOrientationSensor,
    manualHeading,
    setManualHeading,
    isLoadingLocation,
    prayerTimes,
    requestLocation,
    selectCityPreset,
    setCustomCoordinates,
  } = useQibla();

  const [showStylePicker, setShowStylePicker] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [customLat, setCustomLat] = useState(String(location?.latitude ?? 31.9454));
  const [customLng, setCustomLng] = useState(String(location?.longitude ?? 35.9284));

  const cityDisplay = isArabic
    ? cityNameAr || 'موقعي'
    : cityNameEn || 'Location';

  const handleApplyCoords = () => {
    const lat = Number(customLat);
    const lng = Number(customLng);
    if (!setCustomCoordinates({ latitude: lat, longitude: lng })) {
      showToast(
        isArabic ? 'يرجى إدخال إحداثيات صحيحة' : 'Invalid coordinates',
        'error'
      );
      return;
    }
    setShowLocationModal(false);
    showToast(isArabic ? 'تم تحديث الموقع' : 'Location updated', 'success');
  };

  return (
    <ThemedBackground>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>
            {isArabic ? 'اتجاه القبلة' : 'Qibla Direction'}
          </Text>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={() => setShowLocationModal(true)}
              style={[styles.locBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <MapPin size={13} color={theme.accent} />
              <Text style={[styles.locBtnText, { color: theme.text }]} numberOfLines={1}>
                {cityDisplay}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setShowStylePicker(true)}
              style={[styles.styleBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
              accessibilityLabel={isArabic ? 'تخصيص البوصلة' : 'Customize compass'}
            >
              <Palette size={15} color={theme.accent} />
            </Pressable>
          </View>
        </View>

        {/* Alignment Status Pill */}
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: isAligned ? 'rgba(45,139,111,0.18)' : theme.card,
              borderColor: isAligned ? '#2D8B6F' : theme.border,
            },
          ]}
        >
          <Compass size={14} color={isAligned ? '#2D8B6F' : theme.accent} />
          <Text style={[styles.statusText, { color: isAligned ? '#2D8B6F' : theme.text }]}>
            {isAtKaaba
              ? isArabic
                ? 'أنت داخل نطاق الكعبة المشرفة'
                : 'You are at the Holy Kaaba'
              : isAligned
                ? isArabic
                  ? 'أنت الآن متجه نحو الكعبة المشرفة'
                  : 'Aligned toward the Holy Kaaba'
                : `${Math.round(qiblaBearing)}° · ${getCardinalDirectionLabel(qiblaBearing, isArabic)}`}
          </Text>
        </View>

        {/* Compass Dial */}
        <View style={styles.compassWrap}>
          <QiblaCompassDial
            heading={heading}
            qiblaAngle={qiblaBearing}
            isAligned={isAligned}
            compassTheme={compassTheme}
            size={200}
            isArabic={isArabic}
          />
        </View>

        {/* Manual Rotation Slider Fallback when Magnetometer unavailable */}
        {!hasOrientationSensor && (
          <View style={[styles.manualBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.manualTitle, { color: theme.text }]}>
              {isArabic
                ? `تدوير البوصلة يدوياً (${Math.round(manualHeading)}°)`
                : `Manual Heading (${Math.round(manualHeading)}°)`}
            </Text>
            <View style={styles.manualControls}>
              <Pressable
                onPress={() => setManualHeading((manualHeading - 15 + 360) % 360)}
                style={[styles.stepBtn, { borderColor: theme.border }]}
              >
                <Minus size={15} color={theme.text} />
              </Pressable>
              <View style={[styles.headingBarTrack, { backgroundColor: theme.progressTrack }]}>
                <View
                  style={[
                    styles.headingBarFill,
                    { width: `${(manualHeading / 360) * 100}%`, backgroundColor: theme.accent },
                  ]}
                />
              </View>
              <Pressable
                onPress={() => setManualHeading((manualHeading + 15) % 360)}
                style={[styles.stepBtn, { borderColor: theme.border }]}
              >
                <Plus size={15} color={theme.text} />
              </Pressable>
            </View>
          </View>
        )}

        {/* Metrics Grid */}
        <View style={styles.metricsRow}>
          <View style={[styles.metricCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
              {isArabic ? 'المسافة لمكة' : 'Distance'}
            </Text>
            <Text style={[styles.metricVal, { color: theme.text }]}>
              {Math.round(distanceToKaaba).toLocaleString()} {isArabic ? 'كم' : 'km'}
            </Text>
          </View>
          <View style={[styles.metricCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
              {isArabic ? 'زاوية القبلة' : 'Qibla Angle'}
            </Text>
            <Text style={[styles.metricVal, { color: theme.accent }]}>
              {qiblaBearing.toFixed(1)}°
            </Text>
          </View>
          <View style={[styles.metricCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
              {isArabic ? 'دقة الحساس' : 'Sensor'}
            </Text>
            <Text style={[styles.metricVal, { fontSize: 12, color: theme.text }]}>
              {accuracy === 'high'
                ? isArabic
                  ? 'عالية'
                  : 'High'
                : accuracy === 'medium'
                  ? isArabic
                    ? 'متوسطة'
                    : 'Med'
                  : isArabic
                    ? 'يدوي'
                    : 'Manual'}
            </Text>
          </View>
        </View>

        {/* Coordinates Badge */}
        {location && (
          <View style={[styles.coordsCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <MapPin size={13} color={theme.accent} />
            <Text style={[styles.coordsText, { color: theme.textSecondary }]}>
              {formatDecimalCoordinate(location.latitude, 'lat')} ·{' '}
              {formatDecimalCoordinate(location.longitude, 'lng')}
            </Text>
          </View>
        )}

        {/* Today's Prayer Strip */}
        {prayerTimes && (
          <View style={[styles.prayerCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.prayerTitle, { color: theme.text }]}>
              {isArabic ? 'أوقات الصلاة للموقع المحدد' : 'Location Prayer Times'}
            </Text>
            <View style={styles.prayerGrid}>
              {[
                { label: isArabic ? 'الفجر' : 'Fajr', val: prayerTimes.fajr },
                { label: isArabic ? 'الشروق' : 'Sunrise', val: prayerTimes.sunrise },
                { label: isArabic ? 'الظهر' : 'Dhuhr', val: prayerTimes.dhuhr },
                { label: isArabic ? 'العصر' : 'Asr', val: prayerTimes.asr },
                { label: isArabic ? 'المغرب' : 'Maghrib', val: prayerTimes.maghrib },
                { label: isArabic ? 'العشاء' : 'Isha', val: prayerTimes.isha },
              ].map((item) => (
                <View key={item.label} style={styles.prayerCell}>
                  <Text style={{ fontSize: 9.5, color: theme.textSecondary }}>{item.label}</Text>
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.text, marginTop: 1 }}>
                    {item.val}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      <CompassStylePicker visible={showStylePicker} onClose={() => setShowStylePicker(false)} />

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
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {isArabic ? 'موقع القبلة' : 'Qibla Location'}
              </Text>
              <Pressable onPress={() => setShowLocationModal(false)} style={{ padding: 6 }}>
                <X size={20} color={theme.text} />
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                void requestLocation();
                setShowLocationModal(false);
              }}
              style={[styles.gpsActionBtn, { backgroundColor: theme.buttonBg }]}
            >
              {isLoadingLocation ? (
                <ActivityIndicator size="small" color={theme.buttonText} />
              ) : (
                <Navigation size={15} color={theme.buttonText} />
              )}
              <Text style={{ fontSize: 13, fontWeight: '800', color: theme.buttonText }}>
                {isArabic ? 'تحديد موقعي الحالي (GPS)' : 'Use Current GPS Location'}
              </Text>
            </Pressable>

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
              onPress={handleApplyCoords}
              style={[styles.gpsActionBtn, { backgroundColor: theme.accent }]}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#0B0A07' }}>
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
  content: { paddingBottom: 74, paddingTop: 4, alignItems: 'center' },
  header: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  title: { fontSize: 15.5, fontWeight: '900' },
  locBtn: {
    maxWidth: 116,
    height: 30,
    paddingHorizontal: 7,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locBtnText: { fontSize: 10, fontWeight: '700' },
  styleBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 9,
  },
  statusText: { fontSize: 10.5, fontWeight: '800' },
  compassWrap: { alignItems: 'center', justifyContent: 'center', marginBottom: 9 },
  manualBox: {
    width: '92%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 8,
    gap: 5,
    marginBottom: 8,
  },
  manualTitle: { fontSize: 10, fontWeight: '800', textAlign: 'center' },
  manualControls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: {
    width: 27,
    height: 27,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headingBarTrack: { flex: 1, height: 5, borderRadius: 99, overflow: 'hidden' },
  headingBarFill: { height: '100%', borderRadius: 99 },
  metricsRow: {
    flexDirection: 'row',
    gap: 5,
    width: '100%',
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  metricCard: {
    flex: 1,
    padding: 8,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
  },
  metricLabel: { fontSize: 9, fontWeight: '700' },
  metricVal: { fontSize: 12.5, fontWeight: '900', marginTop: 2 },
  coordsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  coordsText: { fontSize: 9.5, fontWeight: '700' },
  prayerCard: {
    width: '92%',
    borderRadius: 13,
    borderWidth: 1,
    padding: 9,
    gap: 6,
  },
  prayerTitle: { fontSize: 11.5, fontWeight: '800' },
  prayerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  prayerCell: { width: '30%', alignItems: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 12,
    borderWidth: 1,
    gap: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: { fontSize: 13, fontWeight: '800' },
  gpsActionBtn: {
    minHeight: 32,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  cityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  cityChip: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, borderWidth: 1 },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 11.5,
    fontWeight: '700',
  },
});
