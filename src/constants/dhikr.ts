import { Dhikr, DhikrCategory, type HexColor } from "@/types";
import { DefaultDhikrColors } from "./colors";

export type DhikrLibraryCategoryId =
  | "all"
  | "tasbih"
  | "istighfar"
  | "tahlil"
  | "salawat"
  | "dua";

export interface DhikrLibraryCategory {
  id: DhikrLibraryCategoryId;
  nameEn: string;
  nameAr: string;
}

export interface DhikrPresetItem {
  id: string;
  arabicText: string;
  transliteration: string;
  translation: string;
  category: Exclude<DhikrLibraryCategoryId, "all">;
  categoryLabelAr: string;
  categoryLabelEn: string;
  targetCount: number;
  targetOptions: number[];
  referenceAr: string;
  referenceEn: string;
  color: HexColor;
}

export const DHIKR_LIBRARY_CATEGORIES: readonly DhikrLibraryCategory[] = [
  { id: "all", nameEn: "All", nameAr: "الكل" },
  { id: "tasbih", nameEn: "Tasbih & Praise", nameAr: "التسبيح والتحميد" },
  { id: "istighfar", nameEn: "Istighfar", nameAr: "الاستغفار" },
  { id: "tahlil", nameEn: "Tahlil & Tawhid", nameAr: "التهليل والتوحيد" },
  { id: "salawat", nameEn: "Salawat", nameAr: "الصلاة على النبي" },
  { id: "dua", nameEn: "Sunnah Duas", nameAr: "أدعية مأثورة" },
];

export const COMMON_DHIKR_PRESETS: readonly DhikrPresetItem[] = [
  {
    id: "preset-subhanallah",
    arabicText: "سبحان الله",
    transliteration: "SubhanAllah",
    translation: "Glory be to Allah",
    category: "tasbih",
    categoryLabelAr: "التسبيح والتحميد",
    categoryLabelEn: "Tasbih",
    targetCount: 33,
    targetOptions: [33, 99, 100],
    referenceAr: "أذكار بعد الصلاة",
    referenceEn: "After-prayer Tasbih",
    color: "#2D8B6F",
  },
  {
    id: "preset-alhamdulillah",
    arabicText: "الحمد لله",
    transliteration: "Alhamdulillah",
    translation: "All praise is due to Allah",
    category: "tasbih",
    categoryLabelAr: "التسبيح والتحميد",
    categoryLabelEn: "Tahmid",
    targetCount: 33,
    targetOptions: [33, 99, 100],
    referenceAr: "تملأ الميزان",
    referenceEn: "Fills the scale of good deeds",
    color: "#3777A8",
  },
  {
    id: "preset-allahu-akbar",
    arabicText: "الله أكبر",
    transliteration: "Allahu Akbar",
    translation: "Allah is the Greatest",
    category: "tasbih",
    categoryLabelAr: "التسبيح والتحميد",
    categoryLabelEn: "Takbir",
    targetCount: 33,
    targetOptions: [33, 34, 100],
    referenceAr: "أذكار بعد الصلاة",
    referenceEn: "After-prayer Takbir",
    color: "#7656A8",
  },
  {
    id: "preset-astaghfirullah",
    arabicText: "أستغفر الله",
    transliteration: "Astaghfirullah",
    translation: "I seek forgiveness from Allah",
    category: "istighfar",
    categoryLabelAr: "الاستغفار",
    categoryLabelEn: "Istighfar",
    targetCount: 100,
    targetOptions: [33, 70, 100],
    referenceAr: "ورد الاستغفار اليومي",
    referenceEn: "Daily seeking of forgiveness",
    color: "#B27B25",
  },
  {
    id: "preset-la-ilaha-illallah",
    arabicText: "لا إله إلا الله",
    transliteration: "La ilaha illallah",
    translation: "There is no deity worthy of worship except Allah",
    category: "tahlil",
    categoryLabelAr: "التهليل والتوحيد",
    categoryLabelEn: "Tahlil",
    targetCount: 100,
    targetOptions: [33, 99, 100],
    referenceAr: "أفضل الذكر",
    referenceEn: "The best form of remembrance",
    color: "#238A86",
  },
  {
    id: "preset-subhanallahi-wabihamdihi",
    arabicText: "سبحان الله وبحمده",
    transliteration: "SubhanAllahi wa bihamdihi",
    translation: "Glory and praise be to Allah",
    category: "tasbih",
    categoryLabelAr: "التسبيح والتحميد",
    categoryLabelEn: "Tasbih",
    targetCount: 100,
    targetOptions: [33, 100, 300],
    referenceAr: "حُطّت خطاياه وإن كانت مثل زبد البحر",
    referenceEn: "100x daily forgives sins like sea foam",
    color: "#2D8B6F",
  },
  {
    id: "preset-subhanallahi-alazim",
    arabicText: "سبحان الله وبحمده، سبحان الله العظيم",
    transliteration: "SubhanAllahi wa bihamdihi, SubhanAllahil Adheem",
    translation: "Glory and praise be to Allah; Glory be to Allah the Supreme",
    category: "tasbih",
    categoryLabelAr: "التسبيح والتحميد",
    categoryLabelEn: "Tasbih",
    targetCount: 33,
    targetOptions: [33, 99, 100],
    referenceAr: "كلمتان خفيفتان على اللسان ثقيلتان في الميزان",
    referenceEn: "Light on the tongue, heavy on the scale",
    color: "#D4A853",
  },
  {
    id: "preset-hawqala",
    arabicText: "لا حول ولا قوة إلا بالله",
    transliteration: "La hawla wa la quwwata illa billah",
    translation: "There is no might nor power except through Allah",
    category: "dua",
    categoryLabelAr: "أدعية مأثورة",
    categoryLabelEn: "Sunnah Dua",
    targetCount: 33,
    targetOptions: [33, 99, 100],
    referenceAr: "كنز من كنوز الجنة",
    referenceEn: "A treasure from the treasures of Paradise",
    color: "#3777A8",
  },
  {
    id: "preset-salawat",
    arabicText: "اللهم صلِّ وسلم على نبينا محمد",
    transliteration: "Allahumma salli wa sallim 'ala Nabiyyina Muhammad",
    translation: "O Allah, send peace and blessings upon our Prophet Muhammad",
    category: "salawat",
    categoryLabelAr: "الصلاة على النبي",
    categoryLabelEn: "Salawat",
    targetCount: 100,
    targetOptions: [10, 33, 100],
    referenceAr: "من صلى عليّ صلاة صلى الله عليه بها عشراً",
    referenceEn: "Tenfold blessings for every Salawat",
    color: "#B85D78",
  },
  {
    id: "preset-tahlil-kamil",
    arabicText: "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير",
    transliteration: "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamd",
    translation: "None has the right to be worshipped but Allah alone, His is the dominion and praise",
    category: "tahlil",
    categoryLabelAr: "التهليل والتوحيد",
    categoryLabelEn: "Tahlil",
    targetCount: 100,
    targetOptions: [10, 33, 100],
    referenceAr: "عدل عشر رقاب في اليوم",
    referenceEn: "100x daily brings immense protection & reward",
    color: "#238A86",
  },
  {
    id: "preset-istighfar-kabir",
    arabicText: "أستغفر الله العظيم الذي لا إله إلا هو الحي القيوم وأتوب إليه",
    transliteration: "Astaghfirullahal Adheem alladhi la ilaha illa Huwal-Hayyul-Qayyum wa atubu ilayh",
    translation: "I seek forgiveness from Allah the Almighty, the Ever-Living, and repent to Him",
    category: "istighfar",
    categoryLabelAr: "الاستغفار",
    categoryLabelEn: "Istighfar",
    targetCount: 33,
    targetOptions: [3, 33, 100],
    referenceAr: "الاستغفار الجامع",
    referenceEn: "Comprehensive prayer of repentance",
    color: "#B95729",
  },
  {
    id: "preset-yunus-dua",
    arabicText: "لا إله إلا أنت سبحانك إني كنت من الظالمين",
    transliteration: "La ilaha illa Anta subhanaka inni kuntu minaz-zalimin",
    translation: "There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers",
    category: "dua",
    categoryLabelAr: "أدعية مأثورة",
    categoryLabelEn: "Relief Dua",
    targetCount: 33,
    targetOptions: [7, 33, 100],
    referenceAr: "دعاء ذي النون عند الكرب",
    referenceEn: "Supplication of Prophet Yunus for relief",
    color: "#7656A8",
  },
  {
    id: "preset-hasbiyallah",
    arabicText: "حسبي الله لا إله إلا هو عليه توكلت وهو رب العرش العظيم",
    transliteration: "HasbiyAllahu la ilaha illa Huwa 'alayhi tawakkaltu wa Huwa Rabbul-'Arshil-Adheem",
    translation: "Allah is sufficient for me; in Him I put my trust, Lord of the Mighty Throne",
    category: "dua",
    categoryLabelAr: "أدعية مأثورة",
    categoryLabelEn: "Trust in Allah",
    targetCount: 7,
    targetOptions: [7, 33, 100],
    referenceAr: "صباحاً ومساءً سبع مرات",
    referenceEn: "Recited 7 times morning and evening",
    color: "#2D8B6F",
  },
];

export const DEFAULT_DHIKR_LIST: Dhikr[] = [
  {
    id: "1",
    arabicText: "سبحان الله",
    transliteration: "Subhanallah",
    translation: "Glory be to Allah",
    count: 0,
    targetCount: 33,
    color: DefaultDhikrColors["سبحان الله"],
    category: "general",
  },
  {
    id: "2",
    arabicText: "الحمد لله",
    transliteration: "Alhamdulillah",
    translation: "Praise be to Allah",
    count: 0,
    targetCount: 33,
    color: DefaultDhikrColors["الحمد لله"],
    category: "general",
  },
  {
    id: "3",
    arabicText: "الله أكبر",
    transliteration: "Allahu Akbar",
    translation: "Allah is the Greatest",
    count: 0,
    targetCount: 33,
    color: DefaultDhikrColors["الله أكبر"],
    category: "general",
  },
  {
    id: "4",
    arabicText: "لا إله إلا الله",
    transliteration: "La ilaha illallah",
    translation: "There is no god but Allah",
    count: 0,
    targetCount: 100,
    color: DefaultDhikrColors["لا إله إلا الله"],
    category: "general",
  },
  {
    id: "5",
    arabicText: "أستغفر الله",
    transliteration: "Astaghfirullah",
    translation: "I seek forgiveness from Allah",
    count: 0,
    targetCount: 100,
    color: DefaultDhikrColors["أستغفر الله"],
    category: "general",
  },
];


export const DHIKR_CATEGORIES: DhikrCategory[] = [
  {
    id: "all",
    name: "All",
    nameArabic: "الكل",
    icon: "sparkles",
  },
  {
    id: "morning",
    name: "Morning",
    nameArabic: "الصباح",
    icon: "sun",
  },
  {
    id: "evening",
    name: "Evening",
    nameArabic: "المساء",
    icon: "moon",
  },
  {
    id: "after-prayer",
    name: "After Prayer",
    nameArabic: "بعد الصلاة",
    icon: "clock",
  },
  {
    id: "duas",
    name: "Duas",
    nameArabic: "أدعية",
    icon: "heart",
  },
  {
    id: "sleep",
    name: "Sleep",
    nameArabic: "النوم",
    icon: "bed",
  },
  {
    id: "wakeup",
    name: "Wake Up",
    nameArabic: "الاستيقاظ",
    icon: "sunrise",
  },
];

export const ADHKAR_LIST = [
  // ═══════════════════════════════════════
  // أذكار الصباح
  // ═══════════════════════════════════════
  {
    id: "morning-1",
    title: "آية الكرسي",
    arabicText: "﴿اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ﴾",
    category: "morning",
    repeatCount: 1,
  },
  {
    id: "morning-2",
    title: "المعوذات الثلاث",
    arabicText: "﴿قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ﴾\n\n﴿قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ﴾\n\n﴿قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ﴾",
    category: "morning",
    repeatCount: 3,
  },
  {
    id: "morning-3",
    title: "دعاء الصباح",
    arabicText: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَٰذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَٰذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ.",
    category: "morning",
    repeatCount: 1,
  },
  {
    id: "morning-4",
    title: "سيد الاستغفار",
    arabicText: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.",
    category: "morning",
    repeatCount: 1,
  },
  {
    id: "morning-5",
    title: "رضيت بالله رباً",
    arabicText: "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا.",
    category: "morning",
    repeatCount: 3,
  },
  {
    id: "morning-6",
    title: "يا حي يا قيوم",
    arabicText: "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَىٰ نَفْسِي طَرْفَةَ عَيْنٍ.",
    category: "morning",
    repeatCount: 3,
  },
  {
    id: "morning-7",
    title: "شكر النعمة",
    arabicText: "اللَّهُمَّ مَا أَصْبَحَ بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ.",
    category: "morning",
    repeatCount: 1,
  },
  {
    id: "morning-8",
    title: "شهادة الصباح",
    arabicText: "اللَّهُمَّ إِنِّي أَصْبَحْتُ أُشْهِدُكَ وَأُشْهِدُ حَمَلَةَ عَرْشِكَ وَمَلَائِكَتَكَ وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَٰهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ.",
    category: "morning",
    repeatCount: 4,
  },
  {
    id: "morning-9",
    title: "حسبي الله",
    arabicText: "حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ.",
    category: "morning",
    repeatCount: 7,
  },
  {
    id: "morning-10",
    title: "باسم الله الذي لا يضر",
    arabicText: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.",
    category: "morning",
    repeatCount: 3,
  },
  {
    id: "morning-11",
    title: "كلمات الله التامات",
    arabicText: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.",
    category: "morning",
    repeatCount: 3,
  },
  {
    id: "morning-12",
    title: "طلب العلم والرزق",
    arabicText: "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا.",
    category: "morning",
    repeatCount: 1,
  },
  {
    id: "morning-13",
    title: "الاستغفار",
    arabicText: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ.",
    category: "morning",
    repeatCount: 100,
  },
  {
    id: "morning-14",
    title: "التسبيح والتحميد",
    arabicText: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.",
    category: "morning",
    repeatCount: 100,
  },
  {
    id: "morning-15",
    title: "أعوذ بك من الشيطان",
    arabicText: "اللَّهُمَّ عَالِمَ الْغَيْبِ وَالشَّهَادَةِ فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، رَبَّ كُلِّ شَيْءٍ وَمَلِيكَهُ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا أَنْتَ، أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي وَمِنْ شَرِّ الشَّيْطَانِ وَشِرْكِهِ، وَأَنْ أَقْتَرِفَ عَلَىٰ نَفْسِي سُوءًا أَوْ أَجُرَّهُ إِلَىٰ مُسْلِمٍ.",
    category: "morning",
    repeatCount: 1,
  },

  // ═══════════════════════════════════════
  // أذكار المساء
  // ═══════════════════════════════════════
  {
    id: "evening-1",
    title: "آية الكرسي",
    arabicText: "﴿اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ﴾",
    category: "evening",
    repeatCount: 1,
  },
  {
    id: "evening-2",
    title: "المعوذات الثلاث",
    arabicText: "﴿قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ﴾\n\n﴿قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ﴾\n\n﴿قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ﴾",
    category: "evening",
    repeatCount: 3,
  },
  {
    id: "evening-3",
    title: "دعاء المساء",
    arabicText: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَٰذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَٰذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ.",
    category: "evening",
    repeatCount: 1,
  },
  {
    id: "evening-4",
    title: "سيد الاستغفار",
    arabicText: "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.",
    category: "evening",
    repeatCount: 1,
  },
  {
    id: "evening-5",
    title: "رضيت بالله رباً",
    arabicText: "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا.",
    category: "evening",
    repeatCount: 3,
  },
  {
    id: "evening-6",
    title: "يا حي يا قيوم",
    arabicText: "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَىٰ نَفْسِي طَرْفَةَ عَيْنٍ.",
    category: "evening",
    repeatCount: 3,
  },
  {
    id: "evening-7",
    title: "شكر النعمة",
    arabicText: "اللَّهُمَّ مَا أَمْسَى بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ.",
    category: "evening",
    repeatCount: 1,
  },
  {
    id: "evening-8",
    title: "شهادة المساء",
    arabicText: "اللَّهُمَّ إِنِّي أَمْسَيْتُ أُشْهِدُكَ وَأُشْهِدُ حَمَلَةَ عَرْشِكَ وَمَلَائِكَتَكَ وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَٰهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ.",
    category: "evening",
    repeatCount: 4,
  },
  {
    id: "evening-9",
    title: "حسبي الله",
    arabicText: "حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ.",
    category: "evening",
    repeatCount: 7,
  },
  {
    id: "evening-10",
    title: "باسم الله الذي لا يضر",
    arabicText: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.",
    category: "evening",
    repeatCount: 3,
  },
  {
    id: "evening-11",
    title: "كلمات الله التامات",
    arabicText: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.",
    category: "evening",
    repeatCount: 3,
  },
  {
    id: "evening-12",
    title: "العفو والعافية",
    arabicText: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، وَاحْفَظْنِي مِنْ بَيْنِ يَدَيَّ وَمِنْ خَلْفِي، وَعَنْ يَمِينِي وَعَنْ شِمَالِي، وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي.",
    category: "evening",
    repeatCount: 1,
  },
  {
    id: "evening-13",
    title: "أعوذ بك من الشيطان",
    arabicText: "اللَّهُمَّ عَالِمَ الْغَيْبِ وَالشَّهَادَةِ فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، رَبَّ كُلِّ شَيْءٍ وَمَلِيكَهُ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا أَنْتَ، أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي وَمِنْ شَرِّ الشَّيْطَانِ وَشِرْكِهِ، وَأَنْ أَقْتَرِفَ عَلَىٰ نَفْسِي سُوءًا أَوْ أَجُرَّهُ إِلَىٰ مُسْلِمٍ.",
    category: "evening",
    repeatCount: 1,
  },
  {
    id: "evening-14",
    title: "الاستغفار",
    arabicText: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ.",
    category: "evening",
    repeatCount: 100,
  },
  {
    id: "evening-15",
    title: "التسبيح والتحميد",
    arabicText: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.",
    category: "evening",
    repeatCount: 100,
  },

  // ═══════════════════════════════════════
  // أذكار بعد الصلاة
  // ═══════════════════════════════════════
  {
    id: "after-prayer-1",
    title: "الاستغفار بعد الصلاة",
    arabicText: "أَسْتَغْفِرُ اللَّهَ، أَسْتَغْفِرُ اللَّهَ، أَسْتَغْفِرُ اللَّهَ. اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ.",
    category: "after-prayer",
    repeatCount: 1,
  },
  {
    id: "after-prayer-2",
    title: "لا إله إلا الله",
    arabicText: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ. اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ.",
    category: "after-prayer",
    repeatCount: 1,
  },
  {
    id: "after-prayer-3",
    title: "التسبيح بعد الصلاة",
    arabicText: "سُبْحَانَ اللَّهِ (33) ، الْحَمْدُ لِلَّهِ (33) ، اللَّهُ أَكْبَرُ (33) ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ.",
    category: "after-prayer",
    repeatCount: 1,
  },
  {
    id: "after-prayer-4",
    title: "آية الكرسي",
    arabicText: "﴿اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ﴾",
    category: "after-prayer",
    repeatCount: 1,
  },
  {
    id: "after-prayer-5",
    title: "التهليل بعد الصلاة",
    arabicText: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ يُحْيِي وَيُمِيتُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ.",
    category: "after-prayer",
    repeatCount: 10,
  },

  // ═══════════════════════════════════════
  // أدعية عامة
  // ═══════════════════════════════════════
  {
    id: "dua-1",
    title: "دعاء الخيرين",
    arabicText: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.",
    category: "duas",
    repeatCount: 1,
  },
  {
    id: "dua-2",
    title: "دعاء للوالدين",
    arabicText: "رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا.",
    category: "duas",
    repeatCount: 1,
  },
  {
    id: "dua-3",
    title: "طلب العلم والرزق",
    arabicText: "اللَّهُمَّ إِنَّا نَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا.",
    category: "duas",
    repeatCount: 1,
  },
  {
    id: "dua-4",
    title: "دعاء العفو",
    arabicText: "اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنَّا.",
    category: "duas",
    repeatCount: 3,
  },
  {
    id: "dua-5",
    title: "تثبيت القلوب",
    arabicText: "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ.",
    category: "duas",
    repeatCount: 1,
  },
  {
    id: "dua-6",
    title: "الاستعاذة من الهم",
    arabicText: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَأَعُوذُ بِكَ مِنَ الْعَجْزِ وَالْكَسَلِ، وَأَعُوذُ بِكَ مِنَ الْجُبْنِ وَالْبُخْلِ، وَأَعُوذُ بِكَ مِنْ غَلَبَةِ الدَّيْنِ وَقَهْرِ الرِّجَالِ.",
    category: "duas",
    repeatCount: 1,
  },

  // ═══════════════════════════════════════
  // أذكار النوم
  // ═══════════════════════════════════════
  {
    id: "sleep-1",
    title: "دعاء النوم",
    arabicText: "بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ.",
    category: "sleep",
    repeatCount: 1,
  },
  {
    id: "sleep-2",
    title: "توفيق النفس",
    arabicText: "اللَّهُمَّ إِنَّكَ خَلَقْتَ نَفْسِي وَأَنْتَ تَوَفَّاهَا، لَكَ مَمَاتُهَا وَمَحْيَاهَا، إِنْ أَحْيَيْتَهَا فَاحْفَظْهَا، وَإِنْ أَمَتَّهَا فَاغْفِرْ لَهَا، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ.",
    category: "sleep",
    repeatCount: 1,
  },
  {
    id: "sleep-3",
    title: "وقاية من العذاب",
    arabicText: "اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ.",
    category: "sleep",
    repeatCount: 3,
  },
  {
    id: "sleep-4",
    title: "باسمك أموت وأحيا",
    arabicText: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا.",
    category: "sleep",
    repeatCount: 1,
  },
  {
    id: "sleep-5",
    title: "تسبيح النوم",
    arabicText: "سُبْحَانَكَ اللَّهُمَّ رَبِّي بِكَ وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، إِنْ أَمْسَكْتَ نَفْسِي فَاغْفِرْ لَهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ.",
    category: "sleep",
    repeatCount: 1,
  },
  {
    id: "sleep-6",
    title: "دعاء الحماية",
    arabicText: "اللَّهُمَّ رَبَّ السَّمَاوَاتِ السَّبْعِ وَرَبَّ الْأَرْضِ وَرَبَّ الْعَرْشِ الْعَظِيمِ، رَبَّنَا وَرَبَّ كُلِّ شَيْءٍ، فَالِقَ الْحَبِّ وَالنَّوَىٰ، وَمُنْزِلَ التَّوْرَاةِ وَالْإِنْجِيلِ وَالْفُرْقَانِ، أَعُوذُ بِكَ مِنْ شَرِّ كُلِّ شَيْءٍ أَنْتَ آخِذٌ بِنَاصِيَتِهِ.",
    category: "sleep",
    repeatCount: 1,
  },
  {
    id: "sleep-7",
    title: "آية الكرسي",
    arabicText: "﴿اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ﴾",
    category: "sleep",
    repeatCount: 5,
  },
  {
    id: "sleep-8",
    title: "خواتيم البقرة",
    arabicText: "﴿آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِّن رُّسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ﴾",
    category: "sleep",
    repeatCount: 3,
  },
  {
    id: "sleep-9",
    title: "دعاء التسليم",
    arabicText: "اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ، وَفَوَّضْتُ أَمْرِي إِلَيْكَ، وَوَجَّهْتُ وَجْهِي إِلَيْكَ، وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ، رَغْبَةً وَرَهْبَةً إِلَيْكَ، لَا مَلْجَأَ وَلَا مَنْجَا مِنْكَ إِلَّا إِلَيْكَ، آمَنْتُ بِكِتَابِكَ الَّذِي أَنزَلْتَ، وَبِنَبِيِّكَ الَّذِي أَرْسَلْتَ.",
    category: "sleep",
    repeatCount: 3,
  },
  {
    id: "sleep-10",
    title: "التسبيح قبل النوم",
    arabicText: "سُبْحَانَ اللَّهِ (33) ، الْحَمْدُ لِلَّهِ (33) ، اللَّهُ أَكْبَرُ (34).",
    category: "sleep",
    count:0,
    repeatCount: 100,
  },

  // ═══════════════════════════════════════
  // أذكار الاستيقاظ
  // ═══════════════════════════════════════
  {
    id: "wakeup-1",
    title: "الحمد لله الذي أحيانا",
    arabicText: "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ.",
    category: "wakeup",
    repeatCount: 1,
  },
  {
    id: "wakeup-2",
    title: "الحمد لله على العافية",
    arabicText: "الْحَمْدُ لِلَّهِ الَّذِي عَافَانِي فِي جَسَدِي، وَرَدَّ عَلَيَّ رُوحِي، وَأَذِنَ لِي بِذِكْرِهِ.",
    category: "wakeup",
    repeatCount: 1,
  },
  {
    id: "wakeup-3",
    title: "التهليل عند الاستيقاظ",
    arabicText: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ. سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَٰهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ. رَبِّ اغْفِرْ لِي.",
    category: "wakeup",
    repeatCount: 1,
  },
  {
    id: "wakeup-4",
    title: "الاستعاذة من الكفر",
    arabicText: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَٰهَ إِلَّا أَنْتَ.",
    category: "wakeup",
    repeatCount: 1,
  },
  {
    id: "wakeup-5",
    title: "دعاء الصباح",
    arabicText: "اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ.",
    category: "wakeup",
    repeatCount: 1,
  },
  {
    id: "wakeup-6",
    title: "فطرة الإسلام",
    arabicText: "أَصْبَحْنَا عَلَىٰ فِطْرَةِ الْإِسْلَامِ، وَعَلَىٰ كَلِمَةِ الْإِخْلَاصِ، وَعَلَىٰ دِينِ نَبِيِّنَا مُحَمَّدٍ ﷺ، وَعَلَىٰ مِلَّةِ أَبِينَا إِبْرَاهِيمَ، حَنِيفًا مُسْلِمًا، وَمَا كَانَ مِنَ الْمُشْرِكِينَ.",
    category: "wakeup",
    repeatCount: 1,
  },
];
