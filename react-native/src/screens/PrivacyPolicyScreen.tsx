import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, ShieldCheck } from 'lucide-react-native';
import { ThemedBackground } from '@/components/ThemedBackground';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';

export function PrivacyPolicyScreen({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const { t, currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';

  const sections = [
    {
      title: t('privacyIntroTitle') || (isArabic ? '١. مقدمة' : '1. Introduction'),
      text:
        t('privacyIntroText') ||
        (isArabic
          ? 'نحن في تطبيق سبّح نلتزم بحماية خصوصيتك بالكامل واحترام بياناتك الشخصية.'
          : 'Sabbah respects your privacy and is committed to protecting your personal data.'),
    },
    {
      title: t('privacyInfoTitle') || (isArabic ? '٢. البيانات التي نتعامل معها' : '2. Data Handling'),
      text: [
        t('privacyInfoLocalData'),
        t('privacyInfoNoPersonal'),
        t('privacyInfoNoLocation'),
        t('privacyInfoNoTracking'),
      ]
        .filter(Boolean)
        .join('\n') ||
        (isArabic
          ? 'تحفظ بيانات التسبيح والإعدادات والأذكار محلياً على جهازك، ولا نجمع بيانات تتبع إعلانية.'
          : 'Tasbih counters, adhkar, and settings are stored locally on your device without ad tracking.'),
    },
    {
      title: t('privacyUseTitle') || (isArabic ? '٣. استخدام الصلاحيات' : '3. Permissions Usage'),
      text:
        t('privacyUseText') ||
        (isArabic
          ? 'يُستخدم الموقع الجغرافي فقط لحساب مواقيت الصلاة واتجاه القبلة، والمصادقة الحيوية لقفل التطبيق اختيارياً.'
          : 'Location is used solely for prayer times and Qibla direction; biometrics are optional for app lock.'),
    },
    {
      title: t('privacyStorageTitle') || (isArabic ? '٤. التخزين والمزامنة السحابية' : '4. Storage & Cloud Sync'),
      text:
        t('privacyStorageText') ||
        (isArabic
          ? 'عند اختيار تسجيل الدخول بحساب جوجل، تُزامن إحصائياتك مع قاعدة بيانات Firebase الخاصة بحسابك.'
          : 'When you sign in with Google, your dhikr stats sync securely with Firebase.'),
    },
    {
      title: t('privacySharingTitle') || (isArabic ? '٥. مشاركة البيانات' : '5. Data Sharing'),
      text:
        t('privacySharingText') ||
        (isArabic
          ? 'لا نبيع أو نؤجر بيانات المستخدمين لأي جهة خارجية.'
          : 'We never sell or rent user data to third parties.'),
    },
    {
      title: t('privacyChildrenTitle') || (isArabic ? '٦. خصوصية الأطفال' : '6. Children Privacy'),
      text:
        t('privacyChildrenText') ||
        (isArabic
          ? 'التطبيق مناسب وآمن لجميع الأعمار ولا يجمع معلومات حساسة.'
          : 'The app is safe for all ages and collects no sensitive personal data.'),
    },
    {
      title: t('privacyChangesTitle') || (isArabic ? '٧. تحديث السياسة' : '7. Policy Updates'),
      text:
        t('privacyChangesText') ||
        (isArabic
          ? 'قد نقوم بتحديث سياسة الخصوصية عند إضافة ميزات جديدة مع إشعار واضح داخل التطبيق.'
          : 'We may update this policy as features evolve.'),
    },
    {
      title: t('privacyContactTitle') || (isArabic ? '٨. تواصل معنا' : '8. Contact Us'),
      text:
        t('privacyContactText') ||
        (isArabic
          ? 'لأي استفسارات حول الخصوصية يمكنك التواصل معنا عبر زر الدعم في الإعدادات.'
          : 'Reach us anytime through WhatsApp Support in Settings.'),
    },
  ];

  const headingColor = theme.isGolden ? theme.accent : theme.text;
  const bodyColor = theme.isGolden
    ? '#EFE5C8'
    : theme.isDarkLike
      ? '#CBD5CE'
      : '#46574F';

  return (
    <ThemedBackground>
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Pressable onPress={onBack} style={{ padding: 5 }}>
          <ArrowRight size={19} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>
          {t('privacy') || (isArabic ? 'سياسة الخصوصية' : 'Privacy Policy')}
        </Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.cardTop, { borderBottomColor: theme.border }]}>
            <ShieldCheck
              size={18}
              color={theme.isGolden ? theme.accent : '#2D8B6F'}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                {t('privacy') || (isArabic ? 'سياسة الخصوصية' : 'Privacy Policy')}
              </Text>
              <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                {t('lastUpdated') || (isArabic ? 'آخر تحديث: ٢٠٢٥' : 'Last updated: 2025')}
              </Text>
            </View>
          </View>

          <View style={styles.sections}>
            {sections.map((sec, idx) => (
              <View key={idx} style={styles.section}>
                <Text style={[styles.secTitle, { color: headingColor }]}>{sec.title}</Text>
                <Text style={[styles.secBody, { color: bodyColor }]}>{sec.text}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </ThemedBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
    borderBottomWidth: 1,
  },
  title: { fontSize: 14, fontWeight: '900' },
  body: { padding: 10, paddingBottom: 22 },
  card: {
    borderRadius: 13,
    borderWidth: 1,
    padding: 11,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingBottom: 8,
    marginBottom: 8,
    borderBottomWidth: 1,
  },
  cardTitle: { fontSize: 12.5, fontWeight: '900' },
  cardSub: { fontSize: 10, marginTop: 1 },
  sections: { gap: 8 },
  section: { gap: 2 },
  secTitle: { fontSize: 11.5, fontWeight: '800', textAlign: 'right' },
  secBody: { fontSize: 10.5, lineHeight: 17, textAlign: 'right' },
});
