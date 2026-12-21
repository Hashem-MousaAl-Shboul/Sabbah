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

class TasbihLoopService {
  private prefs: PersistedPrefs = loadPrefs();
  private isPlaying = false;
  private activeDhikrAr = 'سُبْحَانَ اللَّهِ';
  private activeDhikrEn = 'SubhanAllah';
  private cycleIndex = 0;
  private pulseTick = 0;
  private sessionToken = 0;
  private beatTimer: number | null = null;
  private listeners = new Set<Listener>();

  // Web Audio nodes for low-volume meditative drone & gentle breath chime
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padGain: GainNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private lfoOsc: OscillatorNode | null = null;

  private getSpeechSupport(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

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
      const item = CYCLE_PHRASES[this.cycleIndex % CYCLE_PHRASES.length];
      return item;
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
      isSpeechSupported: this.getSpeechSupport(),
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

  private ensureAudioGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {});
    }
    if (!this.masterGain) {
      const master = this.audioCtx.createGain();
      master.gain.value = 0;

      // Subtle warm space echo (low-passed feedback delay) so ambient chimes feel tranquil
      if (typeof this.audioCtx.createDelay === 'function') {
        const delay = this.audioCtx.createDelay(1.0);
        delay.delayTime.value = 0.22;

        const echoFilter = this.audioCtx.createBiquadFilter();
        echoFilter.type = 'lowpass';
        echoFilter.frequency.value = 900;

        const feedback = this.audioCtx.createGain();
        feedback.gain.value = 0.34;

        const wetGain = this.audioCtx.createGain();
        wetGain.gain.value = 0.26;

        master.connect(this.audioCtx.destination);
        master.connect(delay);
        delay.connect(echoFilter);
        echoFilter.connect(feedback);
        feedback.connect(delay);
        echoFilter.connect(wetGain);
        wetGain.connect(this.audioCtx.destination);
      } else {
        master.connect(this.audioCtx.destination);
      }

      this.masterGain = master;
    }
    return this.audioCtx;
  }

  private startAmbientDrone() {
    if (this.prefs.mode === 'voice') {
      this.stopAmbientDrone();
      return;
    }
    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.masterGain) return;

    this.masterGain.gain.setTargetAtTime(this.prefs.volume, ctx.currentTime, 0.25);

    if (this.padOscs.length > 0) {
      if (this.padGain) {
        const targetPad = this.prefs.mode === 'ambient' ? 0.28 : 0.16;
        this.padGain.gain.setTargetAtTime(targetPad, ctx.currentTime, 0.35);
      }
      return;
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 440;
    filter.Q.value = 0.7;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.0001;
    const targetPad = this.prefs.mode === 'ambient' ? 0.28 : 0.16;
    padGain.gain.setTargetAtTime(targetPad, ctx.currentTime, 0.9);

    filter.connect(padGain);
    padGain.connect(this.masterGain);
    this.padGain = padGain;

    // Warm meditative fifth chord (D3, A3, E4) with ultra-soft sine voices
    const freqs = [146.83, 220.0, 293.66];
    const oscs: OscillatorNode[] = [];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const voiceGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      voiceGain.gain.value = idx === 0 ? 0.45 : idx === 1 ? 0.32 : 0.18;
      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start();
      oscs.push(osc);
    });
    this.padOscs = oscs;

    // Gentle breathing LFO modulating filter cutoff slowly (~0.14 Hz = ~7s breath)
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    lfoDepth.gain.value = 110;
    lfo.connect(lfoDepth);
    lfoDepth.connect(filter.frequency);
    lfo.start();
    this.lfoOsc = lfo;
  }

  private stopAmbientDrone() {
    const ctx = this.audioCtx;
    if (ctx && this.padGain) {
      try {
        this.padGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
      } catch {
        // Ignore teardown issues
      }
    }
    const oscsToStop = this.padOscs;
    const lfoToStop = this.lfoOsc;
    this.padOscs = [];
    this.lfoOsc = null;
    this.padGain = null;

    if (oscsToStop.length > 0 || lfoToStop) {
      window.setTimeout(() => {
        oscsToStop.forEach((osc) => {
          try {
            osc.stop();
            osc.disconnect();
          } catch {
            // Ignore
          }
        });
        if (lfoToStop) {
          try {
            lfoToStop.stop();
            lfoToStop.disconnect();
          } catch {
            // Ignore
          }
        }
      }, 260);
    }
  }

  private playBreathChime(accentIndex = 0) {
    if (this.prefs.mode === 'voice') return;
    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.prefs.volume, now, 0.12);

    // Gentle pentatonic bell intervals that stay serene and unobtrusive
    const rootNotes = [440.0, 493.88, 587.33];
    const baseFreq = rootNotes[accentIndex % rootNotes.length];
    const partials = [
      { freq: baseFreq, amp: this.prefs.mode === 'ambient' ? 0.24 : 0.14, dur: 2.2 },
      { freq: baseFreq * 1.5, amp: this.prefs.mode === 'ambient' ? 0.09 : 0.05, dur: 1.6 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.amp, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + p.dur + 0.06);
    });
  }

  private clearPendingBeat() {
    if (this.beatTimer !== null) {
      window.clearTimeout(this.beatTimer);
      this.beatTimer = null;
    }
    if (this.getSpeechSupport()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  private scheduleBeat(token: number, delayMs: number) {
    if (!this.isPlaying || token !== this.sessionToken) return;
    this.beatTimer = window.setTimeout(() => {
      this.beatTimer = null;
      this.runBeat(token);
    }, delayMs);
  }

  private runBeat(token: number) {
    if (!this.isPlaying || token !== this.sessionToken) return;

    const phrase = this.resolveCurrentPhrase();
    const beatIndex = this.pulseTick;
    this.pulseTick += 1;

    this.playBreathChime(beatIndex);
    this.emit();

    const advanceCycleAndSchedule = () => {
      if (!this.isPlaying || token !== this.sessionToken) return;
      if (this.prefs.chantId === 'tasbih_cycle') {
        this.cycleIndex = (this.cycleIndex + 1) % CYCLE_PHRASES.length;
      }
      this.scheduleBeat(token, PACE_GAP_MS[this.prefs.pace]);
    };

    if (this.prefs.mode !== 'ambient' && this.getSpeechSupport()) {
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(phrase.ar);
        utterance.lang = 'ar-SA';
        utterance.rate = SPEECH_RATE[this.prefs.pace];
        utterance.pitch = 0.96;
        utterance.volume = Math.max(0.05, Math.min(1, this.prefs.volume * 0.95));

        const voices = window.speechSynthesis.getVoices();
        const arabicVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ar'));
        const preferredVoice =
          arabicVoices.find((v) =>
            ['majed', 'tarik', 'naayf', 'hamed', 'maged', 'male'].some((hint) =>
              v.name.toLowerCase().includes(hint)
            )
          ) ?? arabicVoices[0];
        if (preferredVoice) {
          utterance.voice = preferredVoice;
        }

        let settled = false;
        const settle = () => {
          if (settled) return;
          settled = true;
          advanceCycleAndSchedule();
        };

        utterance.onend = settle;
        utterance.onerror = settle;
        window.speechSynthesis.speak(utterance);

        // Safety fallback if browser speechSynthesis never fires onend
        window.setTimeout(() => {
          if (!settled && this.isPlaying && token === this.sessionToken) {
            settle();
          }
        }, 4200);
        return;
      } catch {
        // Fall back to ambient cadence if speech fails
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
    this.startAmbientDrone();
    this.emit();
    this.runBeat(token);
  }

  stop() {
    this.sessionToken += 1;
    this.isPlaying = false;
    this.clearPendingBeat();
    this.stopAmbientDrone();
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
    const clamped = clampVolume(volume);
    this.prefs.volume = clamped;
    this.savePrefs();
    if (this.audioCtx && this.masterGain && this.isPlaying) {
      this.masterGain.gain.setTargetAtTime(clamped, this.audioCtx.currentTime, 0.08);
    }
    this.emit();
  }
}

export const tasbihLoopService = new TasbihLoopService();

audioCoordinator.register('tasbih_loop', () => {
  tasbihLoopService.stop();
});
