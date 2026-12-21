import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';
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

  setReciter(reciter: ReciterId) {
    this.currentReciter = reciter;
  }

  getCurrentReciter(): ReciterId {
    return this.currentReciter;
  }

  speak(text: string, options: TTSSpeakOptions = {}): boolean {
    if (!options.skipCoordinator) {
      audioCoordinator.claimFocus('tts');
    }
    const token = ++this.speechSession;
    const cleaned = sanitizeArabicSpeechText(text);
    if (!cleaned) {
      options.onEnd?.();
      return false;
    }

    const safeRate = Math.max(0.65, Math.min(1.4, options.rate ?? 0.85));
    const safePitch = Math.max(0.6, Math.min(1.3, options.pitch ?? 0.94));

    void (async () => {
      try {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: true,
          shouldDuckAndroid: true,
        }).catch(() => {});
        await Speech.stop().catch(() => {});

        if (token !== this.speechSession) return;
        this.isPlaying = true;
        options.onStart?.();

        Speech.speak(cleaned, {
          language: 'ar-SA',
          rate: safeRate,
          pitch: safePitch,
          onDone: () => {
            if (token !== this.speechSession) return;
            this.isPlaying = false;
            options.onEnd?.();
          },
          onStopped: () => {
            if (token !== this.speechSession) return;
            this.isPlaying = false;
          },
          onError: () => {
            if (token !== this.speechSession) return;
            this.isPlaying = false;
            options.onError?.();
          },
        });
      } catch {
        if (token === this.speechSession) {
          this.isPlaying = false;
          options.onError?.();
        }
      }
    })();

    return true;
  }

  stop(): void {
    this.speechSession += 1;
    this.isPlaying = false;
    void Speech.stop().catch(() => {});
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
