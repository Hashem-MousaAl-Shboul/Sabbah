import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';
import { storage } from '@/utils/storage';

export type ExitDhikrPhraseId =
  | 'rotate'
  | 'active'
  | 'subhanallah'
  | 'alhamdulillah'
  | 'allahuakbar'
  | 'tahlil'
  | 'istighfar'
  | 'subhanallah_wabihamdihi'
  | 'hawqala'
  | 'salawat';

export interface ExitDhikrOption {
  id: ExitDhikrPhraseId;
  labelAr: string;
  labelEn: string;
  speechTextAr: string;
}

export const EXIT_DHIKR_OPTIONS: ExitDhikrOption[] = [
  {
    id: 'rotate',
    labelAr: 'تبديل تلقائي (سبحان الله، الحمد لله...)',
    labelEn: 'Auto-rotate (SubhanAllah, Alhamdulillah...)',
    speechTextAr: 'سُبْحَانَ اللَّهِ',
  },
  {
    id: 'active',
    labelAr: 'الذكر الحالي في المسبحة',
    labelEn: 'Current Active Tasbih',
    speechTextAr: 'سُبْحَانَ اللَّهِ',
  },
  {
    id: 'subhanallah',
    labelAr: 'سُبْحَانَ اللَّهِ',
    labelEn: 'SubhanAllah',
    speechTextAr: 'سُبْحَانَ اللَّهِ',
  },
  {
    id: 'alhamdulillah',
    labelAr: 'الْحَمْدُ لِلَّهِ',
    labelEn: 'Alhamdulillah',
    speechTextAr: 'الْحَمْدُ لِلَّهِ',
  },
  {
    id: 'allahuakbar',
    labelAr: 'اللَّهُ أَكْبَرُ',
    labelEn: 'Allahu Akbar',
    speechTextAr: 'اللَّهُ أَكْبَرُ',
  },
  {
    id: 'tahlil',
    labelAr: 'لَا إِلَٰهَ إِلَّا اللَّهُ',
    labelEn: 'La ilaha illallah',
    speechTextAr: 'لَا إِلَٰهَ إِلَّا اللَّهُ',
  },
  {
    id: 'istighfar',
    labelAr: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ',
    labelEn: 'Astaghfirullah Al-Azim',
    speechTextAr: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ',
  },
  {
    id: 'subhanallah_wabihamdihi',
    labelAr: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    labelEn: 'SubhanAllahi wa bihamdihi',
    speechTextAr: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
  },
  {
    id: 'hawqala',
    labelAr: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    labelEn: 'La hawla wa la quwwata illa billah',
    speechTextAr: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
  },
  {
    id: 'salawat',
    labelAr: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
    labelEn: 'Allahumma salli ala Muhammad',
    speechTextAr: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
  },
];

export const ROTATION_EXIT_PHRASES: ExitDhikrOption[] = EXIT_DHIKR_OPTIONS.filter(
  (opt) => opt.id !== 'rotate' && opt.id !== 'active'
);

export function isValidExitDhikrPhraseId(value: unknown): value is ExitDhikrPhraseId {
  return typeof value === 'string' && EXIT_DHIKR_OPTIONS.some((opt) => opt.id === value);
}

const EXIT_CURSOR_KEY = 'tasbih_exit_dhikr_cursor';
const EXIT_COOLDOWN_MS = 2500;
let lastExitSpeechAt = 0;

function getCursorIndex(): number {
  const raw = storage.getItem(EXIT_CURSOR_KEY);
  const parsed = raw ? Number.parseInt(raw, 10) : 0;
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed % ROTATION_EXIT_PHRASES.length;
}

function setCursorIndex(next: number): void {
  const normalized =
    ((next % ROTATION_EXIT_PHRASES.length) + ROTATION_EXIT_PHRASES.length) %
    ROTATION_EXIT_PHRASES.length;
  storage.setItem(EXIT_CURSOR_KEY, String(normalized));
}

export function resolveExitDhikrPhrase(
  phraseId: ExitDhikrPhraseId = 'rotate',
  activeDhikrArabic?: string,
  advanceCursor = false
): { text: string; labelAr: string; labelEn: string } {
  if (phraseId === 'active') {
    const trimmed = activeDhikrArabic?.trim();
    const fallback = 'سُبْحَانَ اللَّهِ';
    return {
      text: trimmed && trimmed.length > 0 ? trimmed : fallback,
      labelAr: trimmed && trimmed.length > 0 ? trimmed : fallback,
      labelEn: trimmed && trimmed.length > 0 ? trimmed : 'SubhanAllah',
    };
  }

  if (phraseId === 'rotate') {
    const idx = getCursorIndex();
    const item = ROTATION_EXIT_PHRASES[idx] ?? ROTATION_EXIT_PHRASES[0];
    if (advanceCursor) {
      setCursorIndex(idx + 1);
    }
    return {
      text: item.speechTextAr,
      labelAr: item.labelAr,
      labelEn: item.labelEn,
    };
  }

  const found =
    EXIT_DHIKR_OPTIONS.find((o) => o.id === phraseId) ?? ROTATION_EXIT_PHRASES[0];
  return {
    text: found.speechTextAr,
    labelAr: found.labelAr,
    labelEn: found.labelEn,
  };
}

export async function speakExitDhikr(options: {
  enabled?: boolean;
  phraseId?: ExitDhikrPhraseId;
  activeDhikrArabic?: string;
  rate?: number;
  bypassCooldown?: boolean;
} = {}): Promise<{ spoken: boolean; text: string | null }> {
  if (options.enabled === false) {
    return { spoken: false, text: null };
  }

  const now = Date.now();
  if (!options.bypassCooldown && now - lastExitSpeechAt < EXIT_COOLDOWN_MS) {
    return { spoken: false, text: null };
  }

  const resolved = resolveExitDhikrPhrase(
    options.phraseId ?? 'rotate',
    options.activeDhikrArabic,
    true
  );
  lastExitSpeechAt = now;

  try {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
      shouldDuckAndroid: true,
    }).catch(() => {});

    await Speech.stop();
    Speech.speak(resolved.text, {
      language: 'ar-SA',
      rate: options.rate ?? 0.9,
      pitch: 0.96,
    });
    return { spoken: true, text: resolved.text };
  } catch {
    return { spoken: false, text: resolved.text };
  }
}
