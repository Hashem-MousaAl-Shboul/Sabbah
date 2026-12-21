import { Audio, type AVPlaybackStatus } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { audioCoordinator } from '@/utils/audioCoordinator';

export type MuezzinId =
  | 'makkah'
  | 'madinah'
  | 'alaqsa'
  | 'alafasy'
  | 'abdulbasit'
  | 'nafees'
  | 'zahrani'
  | 'ozcan'
  | 'fajr_makkah'
  | 'chime';

export type MuezzinCategory = 'haramain' | 'reciters' | 'fajr' | 'offline';

export interface MuezzinOption {
  id: MuezzinId;
  category: MuezzinCategory;
  nameAr: string;
  nameEn: string;
  originAr: string;
  originEn: string;
  maqamAr: string;
  maqamEn: string;
  isFajrSpecial?: boolean;
  audioUrl?: string;
  fallbackUrl?: string;
}

export const MUEZZIN_OPTIONS: MuezzinOption[] = [
  {
    id: 'makkah',
    category: 'haramain',
    nameAr: 'أذان المسجد الحرام',
    nameEn: 'Masjid Al-Haram (Makkah)',
    originAr: 'مكة المكرمة',
    originEn: 'Makkah Al-Mukarramah',
    maqamAr: 'المقام الحجازي المكي',
    maqamEn: 'Hijazi Makkah Style',
    audioUrl: 'https://archive.org/download/Mp3CollectionAdzan/Adzan%20Makkah.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a11-mansour-al-zahrani.mp3',
  },
  {
    id: 'madinah',
    category: 'haramain',
    nameAr: 'أذان المسجد النبوي',
    nameEn: 'Al-Masjid an-Nabawi (Madinah)',
    originAr: 'المدينة المنورة',
    originEn: 'Madinah Al-Munawwarah',
    maqamAr: 'الأسلوب المدني الأصيل',
    maqamEn: 'Madinah Tradition',
    audioUrl: 'https://archive.org/download/Mp3CollectionAdzan/Adzan%20Madinah.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
  },
  {
    id: 'alaqsa',
    category: 'haramain',
    nameAr: 'أذان المسجد الأقصى',
    nameEn: 'Al-Aqsa Mosque',
    originAr: 'القدس الشريف',
    originEn: 'Al-Quds (Jerusalem)',
    maqamAr: 'الأداء الشامي الأقصى',
    maqamEn: 'Shami Al-Aqsa Style',
    audioUrl: 'https://archive.org/download/Mp3CollectionAdzan/Adzan%20%28Alaqsa%29.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
  },
  {
    id: 'alafasy',
    category: 'reciters',
    nameAr: 'مشاري راشد العفاسي',
    nameEn: 'Mishary Rashid Alafasy',
    originAr: 'الكويت',
    originEn: 'Kuwait',
    maqamAr: 'نبرة عذبة · مقام بياتي',
    maqamEn: 'Melodic Bayati Maqam',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a9.mp3',
    fallbackUrl:
      'https://archive.org/download/Mp3CollectionAdzan/A%20Very%20Beautiful%20Adzan%20by%20Mishary%20Al%20Afasy.mp3',
  },
  {
    id: 'abdulbasit',
    category: 'reciters',
    nameAr: 'عبد الباسط عبد الصمد',
    nameEn: 'Abdul Basit Abdus Samad',
    originAr: 'مصر',
    originEn: 'Egypt',
    maqamAr: 'المدرسة المصرية الخالدة',
    maqamEn: 'Classic Egyptian Tradition',
    audioUrl: 'https://archive.org/download/Mp3CollectionAdzan/Adzan-Abdel%20Baset.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
  },
  {
    id: 'nafees',
    category: 'reciters',
    nameAr: 'الشيخ أحمد النفيس',
    nameEn: 'Sheikh Ahmad Al-Nafees',
    originAr: 'الكويت',
    originEn: 'Kuwait',
    maqamAr: 'صوت خاشع هادئ',
    maqamEn: 'Serene & Reverent',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a9.mp3',
  },
  {
    id: 'zahrani',
    category: 'reciters',
    nameAr: 'الشيخ منصور الزهراني',
    nameEn: 'Sheikh Mansour Al-Zahrani',
    originAr: 'المملكة العربية السعودية',
    originEn: 'Saudi Arabia',
    maqamAr: 'أداء سعودي شجي',
    maqamEn: 'Melodic Saudi Style',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a11-mansour-al-zahrani.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
  },
  {
    id: 'ozcan',
    category: 'reciters',
    nameAr: 'الحافظ مصطفى أوزجان',
    nameEn: 'Hafiz Mustafa Özcan',
    originAr: 'تركيا',
    originEn: 'Turkey',
    maqamAr: 'الأسلوب العثماني · صبا',
    maqamEn: 'Ottoman Saba Style',
    audioUrl: 'https://cdn.aladhan.com/audio/adhans/a2.mp3',
    fallbackUrl: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
  },
  {
    id: 'fajr_makkah',
    category: 'fajr',
    nameAr: 'أذان الفجر المكي',
    nameEn: 'Makkah Fajr Adhan',
    originAr: 'المسجد الحرام · التثويب',
    originEn: 'Makkah · Fajr Edition',
    maqamAr: 'يتضمن: الصلاة خير من النوم',
    maqamEn: 'Includes As-Salatu Khayrun Minan-Nawm',
    isFajrSpecial: true,
    audioUrl: 'https://archive.org/download/Mp3CollectionAdzan/Adzan-SubuhMakkah1.mp3',
    fallbackUrl: 'https://archive.org/download/Mp3CollectionAdzan/Adzan%20Makkah.mp3',
  },
  {
    id: 'chime',
    category: 'offline',
    nameAr: 'نغمة تنبيه هادئة',
    nameEn: 'Gentle Harmonic Chime',
    originAr: 'صوت محلي فوري',
    originEn: 'Local Harmonic Audio',
    maqamAr: 'يعمل 100% بدون إنترنت · مقام حجاز',
    maqamEn: '100% Offline · Hijaz Chime',
  },
];

export function getMuezzinById(id: string | null | undefined): MuezzinOption {
  return MUEZZIN_OPTIONS.find((m) => m.id === id) ?? MUEZZIN_OPTIONS[0];
}

export function formatAudioClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export interface AdhanAudioSnapshot {
  isPlaying: boolean;
  isPaused: boolean;
  isLoading: boolean;
  activeMuezzinId: MuezzinId | null;
  currentTime: number;
  duration: number;
  usedFallbackChime: boolean;
}

type StateListener = (snapshot: AdhanAudioSnapshot) => void;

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

function generateHijazChimeWavBase64(): string {
  const sampleRate = 16000;
  const durationSec = 4.6;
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

  const notes = [
    { freq: 293.66, start: 0.0, dur: 0.7 },
    { freq: 311.13, start: 0.55, dur: 0.65 },
    { freq: 369.99, start: 1.05, dur: 0.8 },
    { freq: 392.0, start: 1.65, dur: 1.1 },
    { freq: 369.99, start: 2.55, dur: 0.7 },
    { freq: 293.66, start: 3.15, dur: 1.3 },
  ];

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sum = 0;
    for (const note of notes) {
      if (t >= note.start && t <= note.start + note.dur) {
        const localT = t - note.start;
        const attack = Math.min(1, localT / 0.05);
        const decay = Math.exp(-localT * 3.1);
        const env = attack * decay;
        sum +=
          (Math.sin(2 * Math.PI * note.freq * localT) +
            0.22 * Math.sin(2 * Math.PI * note.freq * 2 * localT)) *
          env *
          0.32;
      }
    }
    const clamped = Math.max(-0.95, Math.min(0.95, sum));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  return encodeBase64(new Uint8Array(buffer));
}

class AdhanAudioService {
  private sound: Audio.Sound | null = null;
  private chimeUriCache: string | null = null;
  private playSessionToken = 0;
  private currentVolume = 0.85;

  private state: AdhanAudioSnapshot = {
    isPlaying: false,
    isPaused: false,
    isLoading: false,
    activeMuezzinId: null,
    currentTime: 0,
    duration: 0,
    usedFallbackChime: false,
  };

  private listeners = new Set<StateListener>();

  subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    listener({ ...this.state });
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    const snap = { ...this.state };
    for (const listener of this.listeners) {
      listener(snap);
    }
  }

  private updateState(partial: Partial<AdhanAudioSnapshot>) {
    this.state = { ...this.state, ...partial };
    this.notify();
  }

  getSnapshot(): AdhanAudioSnapshot {
    return { ...this.state };
  }

  getIsPlaying(): boolean {
    return this.state.isPlaying;
  }

  getActiveMuezzin(): MuezzinId | null {
    return this.state.activeMuezzinId;
  }

  setVolume(volume: number) {
    const clamped = Math.max(0, Math.min(1, volume));
    this.currentVolume = clamped;
    if (this.sound) {
      void this.sound.setVolumeAsync(clamped).catch(() => {});
    }
  }

  private async cleanupSound() {
    const s = this.sound;
    this.sound = null;
    if (s) {
      try {
        await s.stopAsync().catch(() => {});
        await s.unloadAsync().catch(() => {});
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  stop() {
    this.playSessionToken += 1;
    void this.cleanupSound();
    if (
      this.state.isPlaying ||
      this.state.isPaused ||
      this.state.isLoading ||
      this.state.activeMuezzinId !== null
    ) {
      this.updateState({
        isPlaying: false,
        isPaused: false,
        isLoading: false,
        activeMuezzinId: null,
        currentTime: 0,
        duration: 0,
        usedFallbackChime: false,
      });
    }
  }

  pause() {
    if (this.sound && this.state.isPlaying) {
      void this.sound
        .pauseAsync()
        .then(() => {
          this.updateState({ isPlaying: false, isPaused: true, isLoading: false });
        })
        .catch(() => {
          this.stop();
        });
    }
  }

  async resume(): Promise<boolean> {
    if (!this.sound || !this.state.isPaused) return false;
    audioCoordinator.claimFocus('adhan');
    try {
      await this.sound.playAsync();
      this.updateState({ isPlaying: true, isPaused: false, isLoading: false });
      return true;
    } catch {
      return false;
    }
  }

  seek(seconds: number) {
    if (!this.sound || !Number.isFinite(seconds)) return;
    const dur = this.state.duration;
    const targetSec = Math.max(0, Math.min(dur > 0 ? dur : seconds, seconds));
    void this.sound
      .setPositionAsync(Math.round(targetSec * 1000))
      .then(() => {
        this.updateState({ currentTime: targetSec });
      })
      .catch(() => {});
  }

  private async getChimeUri(): Promise<string> {
    if (this.chimeUriCache) return this.chimeUriCache;
    const base64 = generateHijazChimeWavBase64();
    if (FileSystem.cacheDirectory) {
      const fileUri = `${FileSystem.cacheDirectory}sabbah_hijaz_adhan_chime.wav`;
      try {
        await FileSystem.writeAsStringAsync(fileUri, base64, {
          encoding: FileSystem.EncodingType.Base64,
        });
        this.chimeUriCache = fileUri;
        return fileUri;
      } catch {
        // Fallback to data URI
      }
    }
    this.chimeUriCache = `data:audio/wav;base64,${base64}`;
    return this.chimeUriCache;
  }

  private async playHarmonicChime(
    volume: number,
    muezzinId: MuezzinId,
    isFallback: boolean,
    sessionToken: number
  ): Promise<'chime' | 'blocked'> {
    await this.cleanupSound();
    if (this.playSessionToken !== sessionToken) return 'blocked';

    try {
      const uri = await this.getChimeUri();
      if (this.playSessionToken !== sessionToken) return 'blocked';

      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true, volume: Math.max(0.08, Math.min(1, volume)), progressUpdateIntervalMillis: 250 }
      );
      if (this.playSessionToken !== sessionToken) {
        void sound.unloadAsync().catch(() => {});
        return 'blocked';
      }
      this.sound = sound;
      this.updateState({
        isPlaying: true,
        isPaused: false,
        isLoading: false,
        activeMuezzinId: muezzinId,
        currentTime: 0,
        duration: 4.6,
        usedFallbackChime: isFallback,
      });

      sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
        if (this.playSessionToken !== sessionToken || this.sound !== sound) return;
        if (!status.isLoaded) return;
        const pos = (status.positionMillis ?? 0) / 1000;
        const dur = (status.durationMillis ?? 4600) / 1000;
        this.updateState({
          currentTime: pos,
          duration: dur,
          isPlaying: status.isPlaying,
        });
        if (status.didJustFinish) {
          this.stop();
        }
      });

      return 'chime';
    } catch {
      this.stop();
      return 'blocked';
    }
  }

  private async tryAudioUrl(
    url: string,
    muezzinId: MuezzinId,
    volume: number,
    sessionToken: number,
    fallbackUrl?: string
  ): Promise<'audio' | 'chime' | 'blocked'> {
    await this.cleanupSound();
    if (this.playSessionToken !== sessionToken) return 'blocked';

    this.updateState({
      isPlaying: true,
      isPaused: false,
      isLoading: true,
      activeMuezzinId: muezzinId,
      currentTime: 0,
      duration: 0,
      usedFallbackChime: false,
    });

    try {
      const { sound } = await Audio.Sound.createAsync(
        { uri: url },
        { shouldPlay: true, volume: Math.max(0, Math.min(1, volume)), progressUpdateIntervalMillis: 400 }
      );

      if (this.playSessionToken !== sessionToken) {
        void sound.unloadAsync().catch(() => {});
        return 'blocked';
      }

      this.sound = sound;
      this.updateState({ isPlaying: true, isPaused: false, isLoading: false });

      sound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
        if (this.playSessionToken !== sessionToken || this.sound !== sound) return;
        if (!status.isLoaded) {
          if (status.error) {
            if (fallbackUrl && fallbackUrl !== url) {
              void this.tryAudioUrl(fallbackUrl, muezzinId, volume, sessionToken);
            } else {
              void this.playHarmonicChime(volume, muezzinId, true, sessionToken);
            }
          }
          return;
        }
        const pos = (status.positionMillis ?? 0) / 1000;
        const dur = status.durationMillis ? status.durationMillis / 1000 : this.state.duration;
        this.updateState({
          currentTime: pos,
          duration: dur,
          isPlaying: status.isPlaying,
          isPaused: !status.isPlaying && pos > 0 && !status.didJustFinish,
          isLoading: status.isBuffering && !status.isPlaying,
        });
        if (status.didJustFinish) {
          this.stop();
        }
      });

      return 'audio';
    } catch {
      if (this.playSessionToken !== sessionToken) return 'blocked';
      if (fallbackUrl && fallbackUrl !== url) {
        return this.tryAudioUrl(fallbackUrl, muezzinId, volume, sessionToken);
      }
      await this.playHarmonicChime(volume, muezzinId, true, sessionToken);
      return 'chime';
    }
  }

  async play(muezzinId: MuezzinId, volume = 0.85): Promise<'audio' | 'chime' | 'blocked'> {
    this.stop();
    audioCoordinator.claimFocus('adhan');
    this.currentVolume = Math.max(0, Math.min(1, volume));
    const sessionToken = this.playSessionToken;
    const preset = getMuezzinById(muezzinId);

    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
      });
    } catch {
      // Non-blocking
    }

    if (!preset.audioUrl || preset.id === 'chime') {
      await this.playHarmonicChime(this.currentVolume, preset.id, false, sessionToken);
      return 'chime';
    }

    return this.tryAudioUrl(
      preset.audioUrl,
      preset.id,
      this.currentVolume,
      sessionToken,
      preset.fallbackUrl
    );
  }
}

export const adhanAudioService = new AdhanAudioService();
audioCoordinator.register('adhan', () => {
  adhanAudioService.stop();
});
