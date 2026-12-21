import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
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
  freqHz: number;
  durationMs: number;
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
    freqHz: 680,
    durationMs: 42,
  },
  {
    id: 'wood_misbaha',
    nameAr: 'مسبحة خشب عتيق',
    nameEn: 'Vintage Wood Misbaha',
    descriptionAr: 'نغمة خشب جوز دافئة وعميقة مريحة للسمع في جلسات الذكر الطويلة',
    descriptionEn: 'Warm, organic walnut wood knock easy on the ears for long dhikr',
    badgeAr: 'دافئ',
    badgeEn: 'Warm',
    freqHz: 420,
    durationMs: 48,
  },
  {
    id: 'crystal_chime',
    nameAr: 'نقرة كريستال ناعمة',
    nameEn: 'Soft Crystal Chime',
    descriptionAr: 'رنين بلوري نقي بصدى هادئ يضفي سكينة وصفاءً مع كل تسبيحة',
    descriptionEn: 'Pure quartz resonance with gentle shimmer for peaceful focus',
    badgeAr: 'هادئ',
    badgeEn: 'Serene',
    freqHz: 1120,
    durationMs: 65,
  },
  {
    id: 'water_drop',
    nameAr: 'قطرة ماء هادئة',
    nameEn: 'Calm Water Droplet',
    descriptionAr: 'صوت قطرة ندية رقيقة بتموّج طبيعي يبعث على الخشوع والطمأنينة',
    descriptionEn: 'Natural resonant water droplet plink for tranquil mindfulness',
    badgeAr: 'طبيعي',
    badgeEn: 'Natural',
    freqHz: 840,
    durationMs: 55,
  },
  {
    id: 'amber_resonance',
    nameAr: 'مسبحة كهرمان فاخرة',
    nameEn: 'Amber Bead Resonance',
    descriptionAr: 'نغمة كهرمان مخملية غنية بنبرة عميقة ومريحة',
    descriptionEn: 'Velvety low-tone amber bead clack with rich resonance',
    badgeAr: 'فاخر',
    badgeEn: 'Velvet',
    freqHz: 510,
    durationMs: 52,
  },
  {
    id: 'soft_digital',
    nameAr: 'نقرة إلكترونية خفيفة',
    nameEn: 'Soft Tactile Click',
    descriptionAr: 'نقرة قصيرة نقية ودقيقة مثالية للتسبيح السريع والمستمر',
    descriptionEn: 'Ultra-clean, crisp minimal click suited for rapid counting',
    badgeAr: 'سريع',
    badgeEn: 'Crisp',
    freqHz: 960,
    durationMs: 28,
  },
];

export function isValidTasbihSoundId(value: unknown): value is TasbihSoundId {
  return (
    typeof value === 'string' &&
    TASBIH_SOUND_LIBRARY.some((item) => item.id === value)
  );
}

export function getTasbihSoundPreset(id: TasbihSoundId): TasbihSoundPreset {
  return TASBIH_SOUND_LIBRARY.find((item) => item.id === id) ?? TASBIH_SOUND_LIBRARY[0];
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

function generateToneWavBase64(freqHz: number, durationMs: number): string {
  const sampleRate = 22050;
  const numSamples = Math.max(120, Math.floor((sampleRate * durationMs) / 1000));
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
    const env = Math.exp(-t * 48);
    const fundamental = Math.sin(2 * Math.PI * freqHz * t);
    const harmonic = Math.sin(2 * Math.PI * freqHz * 1.98 * t) * 0.25;
    const sample = (fundamental + harmonic) * env * 0.5;
    view.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, Math.round(sample * 32767))), true);
  }

  return encodeBase64(new Uint8Array(buffer));
}

class SoundService {
  private tapSoundId: TasbihSoundId = DEFAULT_TAP_SOUND_ID;
  private volume = 0.85;
  private uriCache = new Map<string, string>();
  private initialized = false;

  async initialize() {
    if (this.initialized) return;
    this.initialized = true;
    try {
      const saved = storage.getItem(SOUND_VOLUME_KEY);
      if (saved) {
        const v = Number(saved);
        if (Number.isFinite(v)) this.volume = Math.max(0.15, Math.min(1, v));
      }
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: false,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });
    } catch {
      // Ignore simulator audio init errors
    }
  }

  setTapSound(id: TasbihSoundId) {
    this.tapSoundId = id;
  }

  getTapSound(): TasbihSoundId {
    return this.tapSoundId;
  }

  setVolume(vol: number) {
    this.volume = Math.max(0.15, Math.min(1, vol));
    storage.setItem(SOUND_VOLUME_KEY, String(this.volume));
  }

  getVolume(): number {
    return this.volume;
  }

  private async getToneUri(freqHz: number, durationMs: number): Promise<string> {
    const key = `${Math.round(freqHz)}_${Math.round(durationMs)}`;
    const existing = this.uriCache.get(key);
    if (existing) return existing;

    const base64 = generateToneWavBase64(freqHz, durationMs);
    if (FileSystem.cacheDirectory) {
      const fileUri = `${FileSystem.cacheDirectory}sabbah_tap_${key}.wav`;
      try {
        await FileSystem.writeAsStringAsync(fileUri, base64, {
          encoding: FileSystem.EncodingType.Base64,
        });
        this.uriCache.set(key, fileUri);
        return fileUri;
      } catch {
        // Fall through to data URI
      }
    }

    const dataUri = `data:audio/wav;base64,${base64}`;
    this.uriCache.set(key, dataUri);
    return dataUri;
  }

  private async playTone(freqHz: number, durationMs: number) {
    try {
      const uri = await this.getToneUri(freqHz, durationMs);
      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true, volume: this.volume }
      );
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          void sound.unloadAsync().catch(() => {});
        }
      });
    } catch {
      // Non-blocking sound playback
    }
  }

  playClickSync() {
    const preset = getTasbihSoundPreset(this.tapSoundId);
    void this.playTone(preset.freqHz, preset.durationMs);
  }

  playMilestoneSync() {
    const preset = getTasbihSoundPreset(this.tapSoundId);
    void this.playTone(preset.freqHz * 1.25, 95);
  }

  playCompletionSync() {
    void this.playTone(880, 140);
  }

  previewSound(soundId: TasbihSoundId) {
    const preset = getTasbihSoundPreset(soundId);
    void this.playTone(preset.freqHz, Math.max(45, preset.durationMs + 20));
  }
}

export const soundService = new SoundService();
