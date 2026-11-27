export type TasbihSoundId =
  | 'classic_bead'
  | 'wood_misbaha'
  | 'crystal_chime'
  | 'water_drop'
  | 'amber_resonance'
  | 'soft_digital';

export interface TasbihSoundPreset {
  id: TasbihSoundId;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  badgeAr: string;
  badgeEn: string;
}

export const DEFAULT_TAP_SOUND_ID: TasbihSoundId = 'classic_bead';

export const TASBIH_SOUND_LIBRARY: readonly TasbihSoundPreset[] = [
  {
    id: 'classic_bead',
    nameAr: 'خرزة المسبحة الكلاسيكية',
    nameEn: 'Classic Rosary Bead',
    descriptionAr: 'نقرة حجرية متوازنة وواضحة تمنح إحساس المسبحة التقليدية',
    descriptionEn: 'Balanced, crisp stone-bead tap with traditional rosary feel',
    badgeAr: 'الافتراضي',
    badgeEn: 'Default',
  },
  {
    id: 'wood_misbaha',
    nameAr: 'مسبحة خشب عتيق',
    nameEn: 'Vintage Wood Misbaha',
    descriptionAr: 'صوت خشبي دافئ وعميق مريح للسمع في جلسات الذكر الطويلة',
    descriptionEn: 'Warm, organic wooden knock easy on the ears for long dhikr',
    badgeAr: 'دافئ',
    badgeEn: 'Warm',
  },
  {
    id: 'crystal_chime',
    nameAr: 'نقرة كريستال ناعمة',
    nameEn: 'Soft Crystal Chime',
    descriptionAr: 'رنين بلوري لطيف وشفاف يضفي سكينة وصفاءً مع كل تسبيحة',
    descriptionEn: 'Delicate crystalline resonance for peaceful focus',
    badgeAr: 'هادئ',
    badgeEn: 'Serene',
  },
  {
    id: 'water_drop',
    nameAr: 'قطرة ماء هادئة',
    nameEn: 'Calm Water Droplet',
    descriptionAr: 'صوت قطرة ندية رقيقة يبعث على الخشوع والطمأنينة',
    descriptionEn: 'Gentle water droplet plink for tranquil mindfulness',
    badgeAr: 'طبيعي',
    badgeEn: 'Natural',
  },
  {
    id: 'amber_resonance',
    nameAr: 'مسبحة كهرمان فاخرة',
    nameEn: 'Amber Bead Resonance',
    descriptionAr: 'نغمة كهرمان ناعمة ومخمليّة بنبرة منخفضة ومريحة',
    descriptionEn: 'Velvety low-tone amber bead clack with subtle resonance',
    badgeAr: 'فاخر',
    badgeEn: 'Velvet',
  },
  {
    id: 'soft_digital',
    nameAr: 'نقرة إلكترونية خفيفة',
    nameEn: 'Soft Tactile Click',
    descriptionAr: 'نقرة قصيرة ودقيقة مثالية للتسبيح السريع والمستمر',
    descriptionEn: 'Ultra-clean, crisp minimal click suited for rapid counting',
    badgeAr: 'سريع',
    badgeEn: 'Crisp',
  },
];

const VALID_SOUND_IDS = new Set<string>(TASBIH_SOUND_LIBRARY.map((item) => item.id));

export function isValidTasbihSoundId(value: unknown): value is TasbihSoundId {
  return typeof value === 'string' && VALID_SOUND_IDS.has(value);
}

export function getTasbihSoundPreset(id: TasbihSoundId): TasbihSoundPreset {
  return (
    TASBIH_SOUND_LIBRARY.find((item) => item.id === id) ?? TASBIH_SOUND_LIBRARY[0]
  );
}

type WindowWithWebkitAudio = Window & {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
};

class SoundService {
  private audioCtx: AudioContext | null = null;
  private activeTapSoundId: TasbihSoundId = DEFAULT_TAP_SOUND_ID;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      const win = window as WindowWithWebkitAudio;
      const AudioCtx = win.AudioContext ?? win.webkitAudioContext;
      if (!AudioCtx) return null;

      if (!this.audioCtx) {
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume().catch(() => {});
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    try {
      const length = Math.max(1, Math.floor(ctx.sampleRate * 0.08));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.28));
      }
      this.noiseBuffer = buffer;
      return buffer;
    } catch {
      return null;
    }
  }

  initialize() {
    // Lazily prepare noise/context when called after user gesture; safe no-op in SSR/test
    if (typeof window === 'undefined') return;
    const win = window as WindowWithWebkitAudio;
    if (!win.AudioContext && !win.webkitAudioContext) return;
    // Do not force-create AudioContext before user gesture unless already created
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {});
    }
  }

  setTapSound(soundId: TasbihSoundId) {
    this.activeTapSoundId = isValidTasbihSoundId(soundId)
      ? soundId
      : DEFAULT_TAP_SOUND_ID;
  }

  getTapSound(): TasbihSoundId {
    return this.activeTapSoundId;
  }

  private playSynthesizedTap(soundId: TasbihSoundId) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const playNoiseBurst = (filterFreq: number, q: number, peakGain: number, duration: number) => {
      const buf = this.getNoiseBuffer(ctx);
      if (!buf) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.Q.setValueAtTime(q, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.01);
    };

    switch (soundId) {
      case 'wood_misbaha': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(410, now);
        osc.frequency.exponentialRampToValueAtTime(175, now + 0.048);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.28, now + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.07);

        playNoiseBurst(860, 2.4, 0.16, 0.032);
        break;
      }

      case 'crystal_chime': {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(1567.98, now); // G6
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(2349.32, now); // D7 harmonic

        const subGain = ctx.createGain();
        subGain.gain.setValueAtTime(0.32, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

        osc1.connect(gain);
        osc2.connect(subGain);
        subGain.connect(gain);
        gain.connect(ctx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.17);
        osc2.stop(now + 0.17);
        break;
      }

      case 'water_drop': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(1240, now + 0.065);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.22, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.105);
        break;
      }

      case 'amber_resonance': {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(610, now);
        osc.frequency.exponentialRampToValueAtTime(250, now + 0.055);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1100, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.25, now + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);

        playNoiseBurst(1250, 2.0, 0.12, 0.025);
        break;
      }

      case 'soft_digital': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1040, now);
        osc.frequency.exponentialRampToValueAtTime(440, now + 0.022);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.0015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.04);
        break;
      }

      case 'classic_bead':
      default: {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1280, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.035);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.22, now + 0.0018);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.046);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.055);

        playNoiseBurst(2100, 1.8, 0.15, 0.022);
        break;
      }
    }
  }

  playClickSync(overrideSoundId?: TasbihSoundId) {
    try {
      const targetId =
        overrideSoundId && isValidTasbihSoundId(overrideSoundId)
          ? overrideSoundId
          : this.activeTapSoundId;
      this.playSynthesizedTap(targetId);
    } catch {
      // Ignore audio errors
    }
  }

  previewSound(soundId: TasbihSoundId) {
    this.playClickSync(soundId);
  }

  playCompletionSync() {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const isWarmPreset =
        this.activeTapSoundId === 'wood_misbaha' ||
        this.activeTapSoundId === 'amber_resonance';
      const baseNotes = isWarmPreset
        ? [392.0, 493.88, 587.33] // G4 - B4 - D5 warm triad
        : [523.25, 659.25, 783.99]; // C5 - E5 - G5 serene triad

      baseNotes.forEach((freq, idx) => {
        const startAt = now + idx * 0.085;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = isWarmPreset ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, startAt);

        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.linearRampToValueAtTime(0.16, startAt + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.42);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + 0.45);
      });
    } catch {
      // Ignore audio errors
    }
  }

  unload() {
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.noiseBuffer = null;
  }
}

export const soundService = new SoundService();
