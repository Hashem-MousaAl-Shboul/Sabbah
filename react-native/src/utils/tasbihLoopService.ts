import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import * as FileSystem from 'expo-file-system';
import { audioCoordinator } from '@/utils/audioCoordinator';
import { storage } from '@/utils/storage';

export type TasbihChantId =
  | 'active'
  | 'subhanallah'
  | 'alhamdulillah'
  | 'allahuakbar'
  | 'tasbih_cycle'
  | 'istighfar'
  | 'tahlil';

export type TasbihLoopMode = 'voice_ambient' | 'voice' | 'ambient';
export type TasbihLoopPace = 'slow' | 'calm' | 'steady';

export interface TasbihChantOption {
  id: TasbihChantId;
  labelAr: string;
  labelEn: string;
  phraseAr: string;
  phraseEn: string;
}

export const TASBIH_CHANT_OPTIONS: TasbihChantOption[] = [
  {
    id: 'active',
    labelAr: 'الذكر الحالي',
    labelEn: 'Active Dhikr',
    phraseAr: 'سُبْحَانَ اللَّهِ',
    phraseEn: 'Active Dhikr',
  },
  {
    id: 'subhanallah',
    labelAr: 'سُبْحَانَ اللَّهِ',
    labelEn: 'SubhanAllah',
    phraseAr: 'سُبْحَانَ اللَّهِ',
    phraseEn: 'SubhanAllah',
  },
  {
    id: 'alhamdulillah',
    labelAr: 'الْحَمْدُ لِلَّهِ',
    labelEn: 'Alhamdulillah',
    phraseAr: 'الْحَمْدُ لِلَّهِ',
    phraseEn: 'Alhamdulillah',
  },
  {
    id: 'allahuakbar',
    labelAr: 'اللَّهُ أَكْبَرُ',
    labelEn: 'Allahu Akbar',
    phraseAr: 'اللَّهُ أَكْبَرُ',
    phraseEn: 'Allahu Akbar',
  },
  {
    id: 'tasbih_cycle',
    labelAr: 'سبحان الله · الحمد لله · الله أكبر',
    labelEn: '3-Part Tasbih Cycle',
    phraseAr: 'سُبْحَانَ اللَّهِ',
    phraseEn: 'SubhanAllah · Alhamdulillah · Allahu Akbar',
  },
  {
    id: 'istighfar',
    labelAr: 'أَسْتَغْفِرُ اللَّهَ',
    labelEn: 'Astaghfirullah',
    phraseAr: 'أَسْتَغْفِرُ اللَّهَ',
    phraseEn: 'Astaghfirullah',
  },
  {
    id: 'tahlil',
    labelAr: 'لَا إِلَٰهَ إِلَّا اللَّهُ',
    labelEn: 'La ilaha illallah',
    phraseAr: 'لَا إِلَٰهَ إِلَّا اللَّهُ',
    phraseEn: 'La ilaha illallah',
  },
];

const CYCLE_PHRASES: { ar: string; en: string }[] = [
  { ar: 'سُبْحَانَ اللَّهِ', en: 'SubhanAllah' },
  { ar: 'الْحَمْدُ لِلَّهِ', en: 'Alhamdulillah' },
  { ar: 'اللَّهُ أَكْبَرُ', en: 'Allahu Akbar' },
];

const PACE_GAP_MS: Record<TasbihLoopPace, number> = {
  slow: 4400,
  calm: 3100,
  steady: 2100,
};

const SPEECH_RATE: Record<TasbihLoopPace, number> = {
  slow: 0.76,
  calm: 0.85,
  steady: 0.94,
};

const PREFS_KEY = 'tasbih_focus_audio_prefs';

interface PersistedPrefs {
  chantId: TasbihChantId;
  mode: TasbihLoopMode;
  volume: number;
  pace: TasbihLoopPace;
}

export interface TasbihLoopState {
  isPlaying: boolean;
  chantId: TasbihChantId;
  mode: TasbihLoopMode;
  volume: number;
  pace: TasbihLoopPace;
  currentPhraseAr: string;
  currentPhraseEn: string;
  pulseTick: number;
  isSpeechSupported: boolean;
}

type Listener = (state: TasbihLoopState) => void;

function clampVolume(v: number): number {
  if (!Number.isFinite(v)) return 0.22;
  return Math.max(0.05, Math.min(0.85, Math.round(v * 100) / 100));
}

function loadPrefs(): PersistedPrefs {
  const fallback: PersistedPrefs = {
    chantId: 'subhanallah',
    mode: 'voice_ambient',
    volume: 0.22,
    pace: 'calm',
  };
  const raw = storage.getItem(PREFS_KEY);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedPrefs>;
    const validChant = TASBIH_CHANT_OPTIONS.some((c) => c.id === parsed.chantId)
      ? (parsed.chantId as TasbihChantId)
      : fallback.chantId;
    const validMode: TasbihLoopMode =
      parsed.mode === 'voice_ambient' || parsed.mode === 'voice' || parsed.mode === 'ambient'
        ? parsed.mode
        : fallback.mode;
    const validPace: TasbihLoopPace =
      parsed.pace === 'slow' || parsed.pace === 'calm' || parsed.pace === 'steady'
        ? parsed.pace
        : fallback.pace;
    return {
      chantId: validChant,
      mode: validMode,
      volume: typeof parsed.volume === 'number' ? clampVolume(parsed.volume) : fallback.volume,
      pace: validPace,
    };
  } catch {
    return fallback;
  }
}

function encodeBase64(bytes: Uint8Array): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i] ?? 0;
    const b1 = bytes[i + 1] ?? 0;
    const b2 = bytes[i + 2] ?? 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += chars[(triplet >> 18) & 63];
    out += chars[(triplet >> 12) & 63];
    out += i + 1 < bytes.length ? chars[(triplet >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? chars[triplet & 63] : '=';
  }
  return out;
}

function generateBreathChimeBase64(freqHz: number): string {
  const sampleRate = 16000;
  const durationSec = 1.6;
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const attack = Math.min(1, t / 0.08);
    const decay = Math.exp(-t * 2.4);
    const env = attack * decay;
    const wave =
      (Math.sin(2 * Math.PI * freqHz * t) * 0.72 +
        Math.sin(2 * Math.PI * (freqHz * 1.5) * t) * 0.24) *
      env *
      0.32;
    view.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, Math.round(wave * 32767))), true);
  }
  return encodeBase64(new Uint8Array(buffer));
}

class TasbihLoopService {
  private prefs: PersistedPrefs = loadPrefs();
  private isPlaying = false;
  private activeDhikrAr = 'سُبْحَانَ اللَّهِ';
  private activeDhikrEn = 'SubhanAllah';
  private cycleIndex = 0;
  private pulseTick = 0;
  private sessionToken = 0;
  private beatTimer: ReturnType<typeof setTimeout> | null = null;
  private safetyTimer: ReturnType<typeof setTimeout> | null = null;
  private listeners = new Set<Listener>();
  private chimeCache = new Map<number, string>();

  private savePrefs() {
    storage.setItem(PREFS_KEY, JSON.stringify(this.prefs));
  }

  private resolveCurrentPhrase(): { ar: string; en: string } {
    if (this.prefs.chantId === 'active') {
      return {
        ar: this.activeDhikrAr || 'سُبْحَانَ اللَّهِ',
        en: this.activeDhikrEn || 'SubhanAllah',
      };
    }
    if (this.prefs.chantId === 'tasbih_cycle') {
      return CYCLE_PHRASES[this.cycleIndex % CYCLE_PHRASES.length];
    }
    const found = TASBIH_CHANT_OPTIONS.find((c) => c.id === this.prefs.chantId);
    return {
      ar: found?.phraseAr ?? 'سُبْحَانَ اللَّهِ',
      en: found?.phraseEn ?? 'SubhanAllah',
    };
  }

  getState(): TasbihLoopState {
    const phrase = this.resolveCurrentPhrase();
    return {
      isPlaying: this.isPlaying,
      chantId: this.prefs.chantId,
      mode: this.prefs.mode,
      volume: this.prefs.volume,
      pace: this.prefs.pace,
      currentPhraseAr: phrase.ar,
      currentPhraseEn: phrase.en,
      pulseTick: this.pulseTick,
      isSpeechSupported: true,
    };
  }

  private emit() {
    const snapshot = this.getState();
    this.listeners.forEach((listener) => listener(snapshot));
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  setActiveDhikrContext(arabicText: string, transliteration?: string) {
    const nextAr = arabicText.trim() || 'سُبْحَانَ اللَّهِ';
    const nextEn = (transliteration || '').trim() || nextAr;
    if (this.activeDhikrAr === nextAr && this.activeDhikrEn === nextEn) return;
    this.activeDhikrAr = nextAr;
    this.activeDhikrEn = nextEn;
    if (this.prefs.chantId === 'active') {
      this.emit();
    }
  }

  private async playBreathChime(accentIndex = 0) {
    if (this.prefs.mode === 'voice') return;
    const rootNotes = [440.0, 493.88, 587.33];
    const freq = rootNotes[accentIndex % rootNotes.length];
    try {
      let uri = this.chimeCache.get(freq);
      if (!uri) {
        const b64 = generateBreathChimeBase64(freq);
        if (FileSystem.cacheDirectory) {
          const path = `${FileSystem.cacheDirectory}sabbah_breath_${Math.round(freq)}.wav`;
          await FileSystem.writeAsStringAsync(path, b64, {
            encoding: FileSystem.EncodingType.Base64,
          });
          uri = path;
        } else {
          uri = `data:audio/wav;base64,${b64}`;
        }
        this.chimeCache.set(freq, uri);
      }

      const vol =
        this.prefs.mode === 'ambient'
          ? Math.min(1, this.prefs.volume * 1.1)
          : Math.max(0.05, this.prefs.volume * 0.65);

      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true, volume: vol }
      );
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          void sound.unloadAsync().catch(() => {});
        }
      });
    } catch {
      // Non-blocking ambient chime
    }
  }

  private clearPendingBeat() {
    if (this.beatTimer !== null) {
      clearTimeout(this.beatTimer);
      this.beatTimer = null;
    }
    if (this.safetyTimer !== null) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
    void Speech.stop().catch(() => {});
  }

  private scheduleBeat(token: number, delayMs: number) {
    if (!this.isPlaying || token !== this.sessionToken) return;
    this.beatTimer = setTimeout(() => {
      this.beatTimer = null;
      this.runBeat(token);
    }, delayMs);
  }

  private runBeat(token: number) {
    if (!this.isPlaying || token !== this.sessionToken) return;

    const phrase = this.resolveCurrentPhrase();
    const beatIndex = this.pulseTick;
    this.pulseTick += 1;

    void this.playBreathChime(beatIndex);
    this.emit();

    const advanceCycleAndSchedule = () => {
      if (this.safetyTimer !== null) {
        clearTimeout(this.safetyTimer);
        this.safetyTimer = null;
      }
      if (!this.isPlaying || token !== this.sessionToken) return;
      if (this.prefs.chantId === 'tasbih_cycle') {
        this.cycleIndex = (this.cycleIndex + 1) % CYCLE_PHRASES.length;
      }
      this.scheduleBeat(token, PACE_GAP_MS[this.prefs.pace]);
    };

    if (this.prefs.mode !== 'ambient') {
      try {
        let settled = false;
        const settle = () => {
          if (settled) return;
          settled = true;
          advanceCycleAndSchedule();
        };

        void Speech.stop().catch(() => {});
        Speech.speak(phrase.ar, {
          language: 'ar-SA',
          rate: SPEECH_RATE[this.prefs.pace],
          pitch: 0.96,
          volume: Math.max(0.1, Math.min(1, this.prefs.volume * 1.15)),
          onDone: settle,
          onError: settle,
        });

        this.safetyTimer = setTimeout(() => {
          if (!settled && this.isPlaying && token === this.sessionToken) {
            settle();
          }
        }, 4200);
        return;
      } catch {
        // Fallback to interval cadence
      }
    }

    advanceCycleAndSchedule();
  }

  play() {
    audioCoordinator.claimFocus('tasbih_loop');
    this.clearPendingBeat();
    this.sessionToken += 1;
    const token = this.sessionToken;
    this.isPlaying = true;
    void Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
      shouldDuckAndroid: true,
    }).catch(() => {});
    this.emit();
    this.runBeat(token);
  }

  stop() {
    this.sessionToken += 1;
    this.isPlaying = false;
    this.clearPendingBeat();
    this.emit();
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
    } else {
      this.play();
    }
  }

  setChant(chantId: TasbihChantId) {
    if (this.prefs.chantId === chantId) return;
    this.prefs.chantId = chantId;
    this.cycleIndex = 0;
    this.savePrefs();
    if (this.isPlaying) {
      this.play();
    } else {
      this.emit();
    }
  }

  setMode(mode: TasbihLoopMode) {
    if (this.prefs.mode === mode) return;
    this.prefs.mode = mode;
    this.savePrefs();
    if (this.isPlaying) {
      this.play();
    } else {
      this.emit();
    }
  }

  setPace(pace: TasbihLoopPace) {
    if (this.prefs.pace === pace) return;
    this.prefs.pace = pace;
    this.savePrefs();
    if (this.isPlaying) {
      this.play();
    } else {
      this.emit();
    }
  }

  setVolume(volume: number) {
    this.prefs.volume = clampVolume(volume);
    this.savePrefs();
    this.emit();
  }
}

export const tasbihLoopService = new TasbihLoopService();
audioCoordinator.register('tasbih_loop', () => {
  tasbihLoopService.stop();
});
