export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type ObligatoryPrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type CalculationMethodId = 4 | 3 | 5 | 2 | 1 | 13;

export type AsrSchoolId = 0 | 1;

export type HighLatitudeRule = 'angle-based' | 'one-seventh' | 'night-middle';

export interface CalculationMethodOption {
  id: CalculationMethodId;
  nameAr: string;
  nameEn: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaMinutesAfterMaghrib?: number;
  specsAr: string;
  specsEn: string;
}

export const CALCULATION_METHODS: CalculationMethodOption[] = [
  {
    id: 4,
    nameAr: 'أم القرى — مكة المكرمة',
    nameEn: 'Umm Al-Qura, Makkah',
    fajrAngle: 18.5,
    ishaMinutesAfterMaghrib: 90,
    specsAr: 'الفجر ١٨.٥° · العشاء ٩٠ دقيقة بعد المغرب',
    specsEn: 'Fajr 18.5° · Isha 90m after Maghrib',
  },
  {
    id: 3,
    nameAr: 'رابطة العالم الإسلامي',
    nameEn: 'Muslim World League',
    fajrAngle: 18,
    ishaAngle: 17,
    specsAr: 'الفجر ١٨° · العشاء ١٧°',
    specsEn: 'Fajr 18° · Isha 17°',
  },
  {
    id: 5,
    nameAr: 'الهيئة المصرية العامة للمساحة',
    nameEn: 'Egyptian General Authority',
    fajrAngle: 19.5,
    ishaAngle: 17.5,
    specsAr: 'الفجر ١٩.٥° · العشاء ١٧.٥°',
    specsEn: 'Fajr 19.5° · Isha 17.5°',
  },
  {
    id: 2,
    nameAr: 'الجمعية الإسلامية بأمريكا الشمالية (ISNA)',
    nameEn: 'ISNA (North America)',
    fajrAngle: 15,
    ishaAngle: 15,
    specsAr: 'الفجر ١٥° · العشاء ١٥°',
    specsEn: 'Fajr 15° · Isha 15°',
  },
  {
    id: 1,
    nameAr: 'جامعة العلوم الإسلامية بكراتشي',
    nameEn: 'University of Islamic Sciences, Karachi',
    fajrAngle: 18,
    ishaAngle: 18,
    specsAr: 'الفجر ١٨° · العشاء ١٨°',
    specsEn: 'Fajr 18° · Isha 18°',
  },
  {
    id: 13,
    nameAr: 'رئاسة الشؤون الدينية التركية',
    nameEn: 'Diyanet İşleri Başkanlığı',
    fajrAngle: 18,
    ishaAngle: 17,
    specsAr: 'الفجر ١٨° · العشاء ١٧° (التمكين التركي)',
    specsEn: 'Fajr 18° · Isha 17° (Turkey)',
  },
];

export const HIGH_LATITUDE_OPTIONS: {
  id: HighLatitudeRule;
  aladhanCode: number;
  labelAr: string;
  labelEn: string;
}[] = [
  { id: 'angle-based', aladhanCode: 3, labelAr: 'تقدير الزاوية (١/٦٠)', labelEn: 'Angle-Based' },
  { id: 'one-seventh', aladhanCode: 2, labelAr: 'سبع الليل (١/٧)', labelEn: 'One-Seventh' },
  { id: 'night-middle', aladhanCode: 1, labelAr: 'منتصف الليل', labelEn: 'Middle of Night' },
];

export const PRE_ADHAN_OFFSETS = [0, 5, 10, 15] as const;

export const PRAYER_META: Record<
  PrayerKey,
  { nameAr: string; nameEn: string; isFard: boolean }
> = {
  fajr: { nameAr: 'الفجر', nameEn: 'Fajr', isFard: true },
  sunrise: { nameAr: 'الشروق', nameEn: 'Sunrise', isFard: false },
  dhuhr: { nameAr: 'الظهر', nameEn: 'Dhuhr', isFard: true },
  asr: { nameAr: 'العصر', nameEn: 'Asr', isFard: true },
  maghrib: { nameAr: 'المغرب', nameEn: 'Maghrib', isFard: true },
  isha: { nameAr: 'العشاء', nameEn: 'Isha', isFard: true },
};

export const PRAYER_ORDER: PrayerKey[] = [
  'fajr',
  'sunrise',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
];

export const OBLIGATORY_PRAYERS: ObligatoryPrayerKey[] = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
];

export const DEFAULT_PRAYER_OFFSETS: Record<PrayerKey, number> = {
  fajr: 0,
  sunrise: 0,
  dhuhr: 0,
  asr: 0,
  maghrib: 0,
  isha: 0,
};

export const POST_ADHAN_DUA = {
  arabic:
    'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ.',
  english:
    'O Allah, Lord of this perfect call and established prayer, grant Muhammad the intercession and favor, and raise him to the praised station You have promised him.',
  referenceAr: 'رواه البخاري',
  referenceEn: 'Sahih al-Bukhari',
};

export const ADHAN_SUNNAH_STEPS = [
  {
    id: 'echo',
    titleAr: '١. متابعة المؤذن في ألفاظه',
    titleEn: '1. Echo the Muezzin',
    textAr: 'يقول السامع مثل ما يقول المؤذن كلمةً بكلمة، إلا في الحيعلتين.',
    textEn: 'Repeat every phrase of the Adhan verbatim except the two calls to prayer and success.',
  },
  {
    id: 'hawqala',
    titleAr: '٢. عند «حي على الصلاة» و«حي على الفلاح»',
    titleEn: '2. At Hayya ‘ala as-Salah / al-Falah',
    textAr: 'يقول: «لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ» (رواه مسلم).',
    textEn: 'Say: “La hawla wa la quwwata illa billah” (There is no power or strength except through Allah).',
  },
  {
    id: 'salawat',
    titleAr: '٣. الصلاة على النبي ﷺ ثم دعاء الوسيلة',
    titleEn: '3. Salawat & Post-Adhan Dua',
    textAr: 'يُصلي على النبي ﷺ، ثم يقول دعاء الوسيلة المأثور، ثم يدعو لنفسه؛ فالدعاء بين الأذان والإقامة لا يُرد.',
    textEn: 'Send blessings upon the Prophet ﷺ, recite the Dua of Wasilah, and make personal supplication before Iqamah.',
  },
];

export function getCalculationMethodMeta(id: CalculationMethodId): CalculationMethodOption {
  return CALCULATION_METHODS.find((m) => m.id === id) ?? CALCULATION_METHODS[0];
}

export function parseHHMMToMinutes(hhmm: string): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec((hhmm || '').trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

export function minutesToHHMM(totalMinutes: number): string {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function applyOffsetToHHMM(hhmm: string, offsetMinutes: number): string {
  const mins = parseHHMMToMinutes(hhmm);
  if (mins === null) return hhmm;
  if (!offsetMinutes) return minutesToHHMM(mins);
  return minutesToHHMM(mins + offsetMinutes);
}

export function formatPrayerTime(
  hhmm: string,
  format: '12h' | '24h',
  isArabic: boolean
): string {
  const mins = parseHHMMToMinutes(hhmm);
  if (mins === null) return '--:--';
  const h24 = Math.floor(mins / 60);
  const m = String(mins % 60).padStart(2, '0');
  if (format === '24h') {
    return `${String(h24).padStart(2, '0')}:${m}`;
  }
  const isPm = h24 >= 12;
  const h12 = h24 % 12 || 12;
  const suffix = isArabic ? (isPm ? 'م' : 'ص') : isPm ? 'PM' : 'AM';
  return `${h12}:${m} ${suffix}`;
}

export function formatCountdownHMS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationShort(totalSeconds: number, isArabic: boolean): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  if (hrs > 0) {
    return isArabic ? `${hrs} س ${mins} د` : `${hrs}h ${mins}m`;
  }
  if (mins > 0) {
    return isArabic ? `${mins} د` : `${mins}m`;
  }
  return isArabic ? 'أقل من دقيقة' : '< 1m';
}
