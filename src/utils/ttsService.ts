import { audioCoordinator } from '@/utils/audioCoordinator';

export type ReciterId = 'sudais' | 'shuraim' | 'alafasy' | 'maher' | 'husary';

const RECITER_SERVERS: Record<ReciterId, { server: string; path: string }> = {
  sudais: { server: 'https://server11.mp3quran.net/sds', path: 'sds' },
  shuraim: { server: 'https://server7.mp3quran.net/shur', path: 'shur' },
  alafasy: { server: 'https://server8.mp3quran.net/afs', path: 'afs' },
  maher: { server: 'https://server12.mp3quran.net/maher', path: 'maher' },
  husary: { server: 'https://server13.mp3quran.net/husr', path: 'husr' },
};

const RECITER_AYAH_SERVERS: Record<ReciterId, string> = {
  sudais: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps',
  shuraim: 'https://everyayah.com/data/Saood_ash-Shuraym_128kbps',
  alafasy: 'https://everyayah.com/data/Alafasy_128kbps',
  maher: 'https://everyayah.com/data/MaherAlMuaiqly128kbps',
  husary: 'https://everyayah.com/data/Husary_128kbps',
};

export const RECITER_NAMES: Record<ReciterId, string> = {
  sudais: 'عبد الرحمن السديس',
  shuraim: 'سعود الشريم',
  alafasy: 'مشاري العفاسي',
  maher: 'ماهر المعيقلي',
  husary: 'محمود خليل الحصري',
};

function generateRecitationUrl(surahNumber: number, reciter: ReciterId): string {
  const config = RECITER_SERVERS[reciter];
  if (!config) return '';
  const padded = String(surahNumber).padStart(3, '0');
  return `${config.server}/${padded}.mp3`;
}

function generateAyahRecitationUrl(
  surahNumber: number,
  ayahNumber: number,
  reciter: ReciterId
): string {
  const server = RECITER_AYAH_SERVERS[reciter];
  if (!server) return '';
  const sPad = String(surahNumber).padStart(3, '0');
  const aPad = String(ayahNumber).padStart(3, '0');
  return `${server}/${sPad}${aPad}.mp3`;
}

export interface TTSSpeakOptions {
  rate?: number;
  pitch?: number;
  preferMaleArabic?: boolean;
  skipCoordinator?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

const MALE_ARABIC_VOICE_HINTS = [
  'majed',
  'tarik',
  'naayf',
  'hamed',
  'maged',
  'hamza',
  'bassel',
  'shakir',
  'male',
  'رجل',
];

function sanitizeArabicSpeechText(text: string): string {
  return text
    .replace(/[﴿﴾۝]/g, ' ')
    .replace(/ﷺ/g, 'صلى الله عليه وسلم')
    .replace(/[\u06D6-\u06ED]/g, '')
    .replace(/\u0649\u0670/g, 'ى')
    .replace(/\u0670/g, '')
    .replace(/\(\s*\d+\s*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

class TTSService {
  private currentReciter: ReciterId = 'sudais';
  private isPlaying = false;
  private speechSession = 0;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private safetyTimer: number | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        this.refreshVoices();
      });
    }
  }

  private clearSafetyTimer() {
    if (this.safetyTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
  }

  private refreshVoices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const loaded = window.speechSynthesis.getVoices();
    if (loaded.length > 0) {
      this.cachedVoices = loaded;
    }
    return this.cachedVoices;
  }

  setReciter(reciter: ReciterId) {
    this.currentReciter = reciter;
  }

  getCurrentReciter(): ReciterId {
    return this.currentReciter;
  }

  speak(text: string, options: TTSSpeakOptions = {}): boolean {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      options.onError?.();
      return false;
    }
    if (!options.skipCoordinator) {
      audioCoordinator.claimFocus('tts');
    }
    this.clearSafetyTimer();
    const token = ++this.speechSession;
    const cleaned = sanitizeArabicSpeechText(text);
    if (!cleaned) {
      options.onEnd?.();
      return false;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = 'ar-SA';
      const safeRate = Math.max(0.65, Math.min(1.4, options.rate ?? 0.85));
      utterance.rate = safeRate;
      utterance.pitch = Math.max(0.6, Math.min(1.3, options.pitch ?? 0.92));

      const voices = this.refreshVoices();
      const arabicVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ar'));
      let chosenVoice =
        arabicVoices.find((v) => v.lang.toLowerCase() === 'ar-sa') ?? arabicVoices[0];
      if (options.preferMaleArabic && arabicVoices.length > 1) {
        const maleVoice = arabicVoices.find((v) =>
          MALE_ARABIC_VOICE_HINTS.some((hint) => v.name.toLowerCase().includes(hint))
        );
        if (maleVoice) chosenVoice = maleVoice;
      }
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }

      let settled = false;
      const finish = (cb?: () => void) => {
        if (settled || token !== this.speechSession) return;
        settled = true;
        this.clearSafetyTimer();
        this.isPlaying = false;
        cb?.();
      };

      utterance.onstart = () => {
        if (token !== this.speechSession) return;
        this.isPlaying = true;
        options.onStart?.();
      };
      utterance.onend = () => finish(options.onEnd);
      utterance.onerror = () => finish(options.onError);

      window.speechSynthesis.speak(utterance);

      // Guard against browser speechSynthesis dropping onend silently
      const estimatedMs = Math.max(7000, Math.min(60000, Math.round((cleaned.length * 105) / safeRate)));
      this.safetyTimer = window.setTimeout(() => {
        finish(options.onEnd);
      }, estimatedMs);
      return true;
    } catch {
      this.clearSafetyTimer();
      this.isPlaying = false;
      options.onError?.();
      return false;
    }
  }

  stop(): void {
    this.speechSession += 1;
    this.clearSafetyTimer();
    this.isPlaying = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  isCurrentlyPlaying(): boolean {
    return this.isPlaying;
  }

  getQuranRecitationUrl(surahNumber: number, reciter?: ReciterId): string | null {
    const selectedReciter = reciter || this.currentReciter;
    if (surahNumber < 1 || surahNumber > 114) return null;
    const url = generateRecitationUrl(surahNumber, selectedReciter);
    return url || null;
  }

  getAyahRecitationUrl(
    surahNumber: number,
    ayahNumber: number,
    reciter?: ReciterId
  ): string | null {
    const selectedReciter = reciter || this.currentReciter;
    if (surahNumber < 1 || surahNumber > 114 || ayahNumber < 1) return null;
    const url = generateAyahRecitationUrl(surahNumber, ayahNumber, selectedReciter);
    return url || null;
  }

  getAvailableReciters(): { id: ReciterId; name: string }[] {
    return Object.entries(RECITER_NAMES).map(([id, name]) => ({
      id: id as ReciterId,
      name,
    }));
  }
}

export const ttsService = new TTSService();
audioCoordinator.register('tts', () => {
  ttsService.stop();
});
export const getQuranRecitationUrl = (surahNumber: number, reciter?: ReciterId) =>
  ttsService.getQuranRecitationUrl(surahNumber, reciter);
export const getAyahRecitationUrl = (
  surahNumber: number,
  ayahNumber: number,
  reciter?: ReciterId
) => ttsService.getAyahRecitationUrl(surahNumber, ayahNumber, reciter);
