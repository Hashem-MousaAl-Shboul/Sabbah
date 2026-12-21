import { storage } from '@/utils/storage';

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
const SOUND_VOLUME_KEY = 'tasbih_tap_sound_volume';

export const TASBIH_SOUND_LIBRARY: readonly TasbihSoundPreset[] = [
  {
    id: 'classic_bead',
    nameAr: 'خرزة المسبحة الكلاسيكية',
    nameEn: 'Classic Rosary Bead',
    descriptionAr: 'رنين حجر عقيق أصيل ونقرة متوازنة تمنح إحساس المسبحة التقليدية',
    descriptionEn: 'Authentic agate stone-bead resonance with crisp rosary tap',
    badgeAr: 'الافتراضي',
    badgeEn: 'Default',
  },
  {
    id: 'wood_misbaha',
    nameAr: 'مسبحة خشب عتيق',
    nameEn: 'Vintage Wood Misbaha',
    descriptionAr: 'نغمة خشب جوز دافئة وعميقة مريحة للسمع في جلسات الذكر الطويلة',
    descriptionEn: 'Warm, organic walnut wood knock easy on the ears for long dhikr',
    badgeAr: 'دافئ',
    badgeEn: 'Warm',
  },
  {
    id: 'crystal_chime',
    nameAr: 'نقرة كريستال ناعمة',
    nameEn: 'Soft Crystal Chime',
    descriptionAr: 'رنين بلوري نقي بصدى هادئ يضفي سكينة وصفاءً مع كل تسبيحة',
    descriptionEn: 'Pure quartz resonance with gentle shimmer for peaceful focus',
    badgeAr: 'هادئ',
    badgeEn: 'Serene',
  },
  {
    id: 'water_drop',
    nameAr: 'قطرة ماء هادئة',
    nameEn: 'Calm Water Droplet',
    descriptionAr: 'صوت قطرة ندية رقيقة بتموّج طبيعي يبعث على الخشوع والطمأنينة',
    descriptionEn: 'Natural resonant water droplet plink for tranquil mindfulness',
    badgeAr: 'طبيعي',
    badgeEn: 'Natural',
  },
  {
    id: 'amber_resonance',
    nameAr: 'مسبحة كهرمان فاخرة',
    nameEn: 'Amber Bead Resonance',
    descriptionAr: 'نغمة كهرمان مخملية غنية بنبرة عميقة ومريحة',
    descriptionEn: 'Velvety low-tone amber bead clack with rich resonance',
    badgeAr: 'فاخر',
    badgeEn: 'Velvet',
  },
  {
    id: 'soft_digital',
    nameAr: 'نقرة إلكترونية خفيفة',
    nameEn: 'Soft Tactile Click',
    descriptionAr: 'نقرة قصيرة نقية ودقيقة مثالية للتسبيح السريع والمستمر',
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

function clampSoundVolume(v: number): number {
  if (!Number.isFinite(v)) return 0.85;
  return Math.max(0.15, Math.min(1, Math.round(v * 100) / 100));
}

function loadSavedVolume(): number {
  try {
    const raw = storage.getItem(SOUND_VOLUME_KEY);
    if (!raw) return 0.85;
    return clampSoundVolume(Number(raw));
  } catch {
    return 0.85;
  }
}

type WindowWithWebkitAudio = Window & {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
};

class SoundService {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeTapSoundId: TasbihSoundId = DEFAULT_TAP_SOUND_ID;
  private volume: number = loadSavedVolume();
  private noiseBuffer: AudioBuffer | null = null;
  private tapStepIndex = 0;

  private ensureContext(): { ctx: AudioContext; destination: AudioNode } | null {
    if (typeof window === 'undefined') return null;
    try {
      const win = window as WindowWithWebkitAudio;
      const AudioCtx = win.AudioContext ?? win.webkitAudioContext;
      if (!AudioCtx) return null;

      if (!this.audioCtx) {
        this.audioCtx = new AudioCtx();
        this.masterGain = null;
      }
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume().catch(() => {});
      }

      if (!this.masterGain) {
        const master = this.audioCtx.createGain();
        master.gain.value = this.volume;

        // Warm high-cut shelf prevents harshness on phone speakers during fast taps
        const warmthFilter = this.audioCtx.createBiquadFilter();
        warmthFilter.type = 'lowshelf';
        warmthFilter.frequency.value = 320;
        warmthFilter.gain.value = 1.8;

        if (typeof this.audioCtx.createDynamicsCompressor === 'function') {
          const comp = this.audioCtx.createDynamicsCompressor();
          comp.threshold.value = -14;
          comp.knee.value = 18;
          comp.ratio.value = 4;
          comp.attack.value = 0.002;
          comp.release.value = 0.09;
          master.connect(warmthFilter);
          warmthFilter.connect(comp);
          comp.connect(this.audioCtx.destination);
        } else {
          master.connect(warmthFilter);
          warmthFilter.connect(this.audioCtx.destination);
        }
        this.masterGain = master;
      }

      return {
        ctx: this.audioCtx,
        destination: this.masterGain ?? this.audioCtx.destination,
      };
    } catch {
      return null;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    try {
      const length = Math.max(1, Math.floor(ctx.sampleRate * 0.09));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.24));
      }
      this.noiseBuffer = buffer;
      return buffer;
    } catch {
      return null;
    }
  }

  initialize() {
    if (typeof window === 'undefined') return;
    const win = window as WindowWithWebkitAudio;
    if (!win.AudioContext && !win.webkitAudioContext) return;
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

  setVolume(vol: number) {
    this.volume = clampSoundVolume(vol);
    storage.setItem(SOUND_VOLUME_KEY, String(this.volume));
    if (this.audioCtx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.audioCtx.currentTime, 0.02);
    }
  }

  getVolume(): number {
    return this.volume;
  }

  private nextOrganicJitter(): { pitchMult: number; gainMult: number } {
    // Deterministic subtle organic variation per bead so rapid taps sound natural
    this.tapStepIndex = (this.tapStepIndex + 1) % 7;
    const offsets = [-0.014, 0.008, -0.005, 0.016, -0.01, 0.004, 0.012];
    const pitchMult = 1 + offsets[this.tapStepIndex];
    const gainMult = 0.96 + (this.tapStepIndex % 3) * 0.03;
    return { pitchMult, gainMult };
  }

  private playSynthesizedTap(soundId: TasbihSoundId) {
    const graph = this.ensureContext();
    if (!graph) return;
    const { ctx, destination } = graph;
    const now = ctx.currentTime;
    const { pitchMult, gainMult } = this.nextOrganicJitter();

    const playFilteredBurst = (
      filterFreq: number,
      q: number,
      peakGain: number,
      duration: number
    ) => {
      const buf = this.getNoiseBuffer(ctx);
      if (!buf) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq * pitchMult, now);
      filter.Q.setValueAtTime(q, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain * gainMult, now + 0.0018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      src.start(now);
      src.stop(now + duration + 0.015);
    };

    const playModalTone = (
      type: OscillatorType,
      startFreq: number,
      endFreq: number,
      peakGain: number,
      attackSec: number,
      decaySec: number
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq * pitchMult, now);
      if (endFreq !== startFreq) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(40, endFreq * pitchMult),
          now + Math.min(decaySec * 0.85, 0.07)
        );
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain * gainMult, now + attackSec);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + decaySec);

      osc.connect(gain);
      gain.connect(destination);
      osc.start(now);
      osc.stop(now + decaySec + 0.015);
    };

    switch (soundId) {
      case 'wood_misbaha': {
        // Warm olive/walnut wooden bead modal knock + dry woody click
        playModalTone('sine', 360, 168, 0.28, 0.002, 0.068);
        playModalTone('triangle', 740, 420, 0.09, 0.0015, 0.036);
        playFilteredBurst(940, 2.6, 0.17, 0.028);
        break;
      }

      case 'crystal_chime': {
        // Serene quartz crystal shimmer with gentle onset (zero piercing harshness)
        playModalTone('sine', 1046.5, 1046.5, 0.14, 0.008, 0.19);
        playModalTone('sine', 1567.98, 1567.98, 0.07, 0.01, 0.15);
        playModalTone('sine', 2093.0, 2093.0, 0.028, 0.012, 0.11);
        playFilteredBurst(3200, 3.2, 0.05, 0.015);
        break;
      }

      case 'water_drop': {
        // Minnaert droplet pitch glide + soft ceramic water surface ripple
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(460 * pitchMult, now);
        osc.frequency.exponentialRampToValueAtTime(1120 * pitchMult, now + 0.062);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.22 * gainMult, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);

        osc.connect(gain);
        gain.connect(destination);
        osc.start(now);
        osc.stop(now + 0.115);

        playModalTone('sine', 690, 640, 0.05, 0.018, 0.12);
        break;
      }

      case 'amber_resonance': {
        // Rich velvety amber resin bead clack
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(480 * pitchMult, now);
        osc.frequency.exponentialRampToValueAtTime(215 * pitchMult, now + 0.058);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(980, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.26 * gainMult, now + 0.0025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(destination);
        osc.start(now);
        osc.stop(now + 0.095);

        playModalTone('sine', 720, 490, 0.08, 0.003, 0.048);
        playFilteredBurst(1180, 2.2, 0.11, 0.022);
        break;
      }

      case 'soft_digital': {
        // Tight precision tactile click for rapid tasbih
        playModalTone('sine', 920, 380, 0.19, 0.0012, 0.028);
        playFilteredBurst(2600, 1.5, 0.07, 0.012);
        break;
      }

      case 'classic_bead':
      default: {
        // Polished agate stone bead collision (dual modal body + crisp ceramic contact)
        playModalTone('triangle', 980, 460, 0.2, 0.0016, 0.046);
        playModalTone('sine', 1640, 1180, 0.085, 0.0015, 0.032);
        playFilteredBurst(2450, 2.1, 0.15, 0.018);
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

  /**
   * Gentle two-note bell interval played on every 33rd count milestone (33, 66, 99).
   */
  playMilestoneSync() {
    try {
      this.playSynthesizedTap(this.activeTapSoundId);
      const graph = this.ensureContext();
      if (!graph) return;
      const { ctx, destination } = graph;
      const now = ctx.currentTime;

      const isWarm =
        this.activeTapSoundId === 'wood_misbaha' ||
        this.activeTapSoundId === 'amber_resonance';
      const notes = isWarm ? [440.0, 587.33] : [587.33, 880.0];

      notes.forEach((freq, idx) => {
        const startAt = now + 0.015 + idx * 0.075;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startAt);

        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.linearRampToValueAtTime(0.11, startAt + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.34);

        osc.connect(gain);
        gain.connect(destination);
        osc.start(startAt);
        osc.stop(startAt + 0.36);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * Warm reverent arpeggio with gentle shimmer tail when a Dhikr goal is completed.
   */
  playCompletionSync() {
    try {
      const graph = this.ensureContext();
      if (!graph) return;
      const { ctx, destination } = graph;

      const now = ctx.currentTime;
      const isWarmPreset =
        this.activeTapSoundId === 'wood_misbaha' ||
        this.activeTapSoundId === 'amber_resonance';

      const baseNotes = isWarmPreset
        ? [392.0, 493.88, 587.33, 783.99] // G4 - B4 - D5 - G5 warm chord
        : [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6 serene chord

      const toneFilter = ctx.createBiquadFilter();
      toneFilter.type = 'lowpass';
      toneFilter.frequency.setValueAtTime(2400, now);
      toneFilter.connect(destination);

      baseNotes.forEach((freq, idx) => {
        const startAt = now + idx * 0.095;
        const osc = ctx.createOscillator();
        const shimmer = ctx.createOscillator();
        const shimmerGain = ctx.createGain();
        const gain = ctx.createGain();

        osc.type = isWarmPreset ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, startAt);

        shimmer.type = 'sine';
        shimmer.frequency.setValueAtTime(freq * 2, startAt);
        shimmerGain.gain.setValueAtTime(0.14, startAt);

        const duration = idx === baseNotes.length - 1 ? 0.82 : 0.48;
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.linearRampToValueAtTime(0.14, startAt + 0.016);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

        osc.connect(gain);
        shimmer.connect(shimmerGain);
        shimmerGain.connect(gain);
        gain.connect(toneFilter);

        osc.start(startAt);
        shimmer.start(startAt);
        osc.stop(startAt + duration + 0.04);
        shimmer.stop(startAt + duration + 0.04);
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
    this.masterGain = null;
    this.noiseBuffer = null;
  }
}

export const soundService = new SoundService();
