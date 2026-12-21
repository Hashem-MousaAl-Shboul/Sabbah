import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, FileText } from 'lucide-react-native';
import { ThemedBackground } from '@/components/ThemedBackground';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';

export function TermsOfUseScreen({ onBack }: { onBack: () => void }) {
  const theme = useTheme();
  const { t, currentLanguage } = useLanguageStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';

  const sections = [
    {
      title: t('termsAcceptTitle') || (isArabic ? '١. قبول الشروط' : '1. Acceptance of Terms'),
      text:
        t('termsAcceptText') ||
        (isArabic
          ? 'باستخدامك لتطبيق سبّح فإنك توافق على هذه الشروط للاستخدام الشخصي والدعوي الخيري.'
          : 'By using Sabbah, you agree to these terms for personal and devotional use.'),
    },
    {
      title: t('termsServiceTitle') || (isArabic ? '٢. وصف الخدمة' : '2. Description of Service'),
      text:
        t('termsServiceText') ||
        (isArabic
          ? 'يوفر التطبيق مسبحة إلكترونية، القرآن الكريم والتفسير، الأذكار، مواقيت الصلاة، واتجاه القبلة مجاناً.'
          : 'The app provides Tasbih, Holy Quran & Tafsir, Adhkar, Prayer Times, and Qibla compass free of charge.'),
    },
    {
      title: t('termsUserTitle') || (isArabic ? '٣. مسؤولية المستخدم' : '3. User Responsibility'),
      text:
        t('termsUserText') ||
        (isArabic
          ? 'يتحمل المستخدم مسؤولية التحقق من الأذكار المخصصة وحفظ نسخه الاحتياطية.'
          : 'Users are responsible for custom dhikr entries and keeping personal backups.'),
    },
    {
      title: t('termsIPTitle') || (isArabic ? '٤. الحقوق والمحتوى' : '4. Content & Rights'),
      text:
        t('termsIPText') ||
        (isArabic
          ? 'نصوص القرآن الكريم والتفسير الميسر والأذكار مقدمة بأمانة علمية للاستخدام الشخصي غير التجاري.'
          : 'Quran text, Tafsir Al-Muyassar, and Adhkar are provided for non-commercial personal devotion.'),
    },
    {
      title: t('termsDisclaimerTitle') || (isArabic ? '٥. إخلاء المسؤولية' : '5. Disclaimer'),
      text:
        t('termsDisclaimerText') ||
        (isArabic
          ? 'مواقيت الصلاة واتجاه القبلة تعتمد على الحسابات الفلكية وحساسات الجهاز؛ يرجى معايرة البوصلة عند اللزوم.'
          : 'Prayer calculations and compass accuracy depend on device sensors and astronomical parameters.'),
    },
    {
      title: t('termsLiabilityTitle') || (isArabic ? '٦. حدود المسؤولية' : '6. Limitation of Liability'),
      text:
        t('termsLiabilityText') ||
        (isArabic
          ? 'تطبيق سبّح عمل خيري مجاني ويُقدّم كما هو دون أي ضمانات تجارية.'
          : 'Sabbah is provided free of charge "as is" without commercial warranties.'),
    },
    {
      title: t('termsModifyTitle') || (isArabic ? '٧. تعديل الشروط' : '7. Modifications'),
      text:
        t('termsModifyText') ||
        (isArabic
          ? 'يجوز تحديث هذه الشروط مستقبلاً لتحسين الخدمة وتوضيح المزايا الجديدة.'
          : 'These terms may be updated periodically as new features are introduced.'),
    },
    {
      title: t('termsContactTitle') || (isArabic ? '٨. التواصل' : '8. Contact'),
      text:
        t('termsContactText') ||
        (isArabic
          ? 'للاستفسارات والاقتراحات يسعدنا تواصلك معنا عبر الدعم في صفحة الإعدادات.'
          : 'Please reach out via WhatsApp Support in Settings for questions or feedback.'),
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
          {t('terms') || (isArabic ? 'شروط الاستخدام' : 'Terms of Use')}
        </Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.cardTop, { borderBottomColor: theme.border }]}>
            <FileText
              size={18}
              color={theme.isGolden ? theme.accent : '#7656A8'}
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                {t('terms') || (isArabic ? 'شروط الاستخدام' : 'Terms of Use')}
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
