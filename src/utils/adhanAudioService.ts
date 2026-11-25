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
    originEn: 'Local Web Audio',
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

class AdhanAudioService {
  private audioEl: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private chimeTimers: number[] = [];
  private chimeIntervalId: number | null = null;
  private playSessionToken = 0;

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
    if (this.audioEl) {
      this.audioEl.volume = clamped;
    }
  }

  private cleanupAudioResources() {
    if (this.audioEl) {
      try {
        this.audioEl.onended = null;
        this.audioEl.onerror = null;
        this.audioEl.ontimeupdate = null;
        this.audioEl.onloadedmetadata = null;
        this.audioEl.oncanplay = null;
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
        this.audioEl.src = '';
      } catch {
        // Ignore cleanup errors
      }
      this.audioEl = null;
    }

    for (const timer of this.chimeTimers) {
      window.clearTimeout(timer);
    }
    this.chimeTimers = [];

    if (this.chimeIntervalId !== null) {
      window.clearInterval(this.chimeIntervalId);
      this.chimeIntervalId = null;
    }

    if (this.audioCtx) {
      try {
        void this.audioCtx.close();
      } catch {
        // Ignore context close errors
      }
      this.audioCtx = null;
    }
  }

  stop() {
    this.playSessionToken += 1;
    this.cleanupAudioResources();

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
    if (this.audioEl && this.state.isPlaying) {
      try {
        this.audioEl.pause();
        this.updateState({ isPlaying: false, isPaused: true, isLoading: false });
      } catch {
        this.stop();
      }
      return;
    }
    if (this.audioCtx && this.state.isPlaying) {
      // Chime cannot cleanly resume mid-envelope, stop cleanly
      this.stop();
    }
  }

  async resume(): Promise<boolean> {
    if (!this.audioEl || !this.state.isPaused) return false;
    audioCoordinator.claimFocus('adhan');
    try {
      await this.audioEl.play();
      this.updateState({ isPlaying: true, isPaused: false, isLoading: false });
      return true;
    } catch {
      return false;
    }
  }

  seek(seconds: number) {
    if (!this.audioEl || !Number.isFinite(seconds)) return;
    const dur = Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : this.state.duration;
    const target = Math.max(0, Math.min(dur > 0 ? dur : seconds, seconds));
    try {
      this.audioEl.currentTime = target;
      this.updateState({ currentTime: target });
    } catch {
      // Ignore seek errors on unready streams
    }
  }

  /**
   * Plays a warm Web Audio API Hijaz-inspired chime cadence (reliable offline fallback).
   */
  private playHarmonicChime(
    volume: number,
    muezzinId: MuezzinId,
    isFallback: boolean
  ): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    const sessionToken = this.playSessionToken;
    this.cleanupAudioResources();

    try {
      const ctx = new AudioCtx();
      this.audioCtx = ctx;
      const chimeDurationSec = 4.6;
      const startMs = Date.now();

      this.updateState({
        isPlaying: true,
        isPaused: false,
        isLoading: false,
        activeMuezzinId: muezzinId,
        currentTime: 0,
        duration: chimeDurationSec,
        usedFallbackChime: isFallback,
      });

      // Hijaz maqam cadence notes (Hz)
      const notes = [
        { freq: 293.66, start: 0.0, dur: 0.7 }, // D4
        { freq: 311.13, start: 0.55, dur: 0.65 }, // Eb4
        { freq: 369.99, start: 1.05, dur: 0.8 }, // F#4
        { freq: 392.0, start: 1.65, dur: 1.1 }, // G4
        { freq: 369.99, start: 2.55, dur: 0.7 }, // F#4
        { freq: 293.66, start: 3.15, dur: 1.3 }, // D4
      ];

      const gainLevel = Math.max(0.04, Math.min(0.45, volume * 0.35));

      for (const note of notes) {
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(note.freq, ctx.currentTime + note.start);

        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(note.freq * 2, ctx.currentTime + note.start);

        const overtoneGain = ctx.createGain();
        overtoneGain.gain.setValueAtTime(0.18, ctx.currentTime + note.start);

        gain.gain.setValueAtTime(0.0001, ctx.currentTime + note.start);
        gain.gain.exponentialRampToValueAtTime(
          gainLevel,
          ctx.currentTime + note.start + 0.06
        );
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          ctx.currentTime + note.start + note.dur
        );

        osc.connect(gain);
        overtone.connect(overtoneGain);
        overtoneGain.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime + note.start);
        overtone.start(ctx.currentTime + note.start);
        osc.stop(ctx.currentTime + note.start + note.dur + 0.05);
        overtone.stop(ctx.currentTime + note.start + note.dur + 0.05);
      }

      this.chimeIntervalId = window.setInterval(() => {
        if (this.playSessionToken !== sessionToken) return;
        const elapsed = Math.min(chimeDurationSec, (Date.now() - startMs) / 1000);
        this.updateState({ currentTime: elapsed });
      }, 200);

      const endTimer = window.setTimeout(() => {
        if (this.playSessionToken === sessionToken) {
          this.stop();
        }
      }, chimeDurationSec * 1000);
      this.chimeTimers.push(endTimer);
      return true;
    } catch {
      this.stop();
      return false;
    }
  }

  private async tryAudioUrl(
    url: string,
    muezzinId: MuezzinId,
    volume: number,
    sessionToken: number,
    fallbackUrl?: string
  ): Promise<'audio' | 'chime' | 'blocked'> {
    if (typeof Audio === 'undefined') {
      this.playHarmonicChime(volume, muezzinId, true);
      return 'chime';
    }

    this.cleanupAudioResources();
    const audio = new Audio(url);
    audio.preload = 'auto';
    audio.volume = Math.max(0, Math.min(1, volume));
    this.audioEl = audio;

    this.updateState({
      isPlaying: true,
      isPaused: false,
      isLoading: true,
      activeMuezzinId: muezzinId,
      currentTime: 0,
      duration: 0,
      usedFallbackChime: false,
    });

    audio.onloadedmetadata = () => {
      if (this.playSessionToken !== sessionToken || this.audioEl !== audio) return;
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      this.updateState({ duration: dur });
    };

    audio.oncanplay = () => {
      if (this.playSessionToken !== sessionToken || this.audioEl !== audio) return;
      this.updateState({ isLoading: false });
    };

    audio.ontimeupdate = () => {
      if (this.playSessionToken !== sessionToken || this.audioEl !== audio) return;
      const dur = Number.isFinite(audio.duration) ? audio.duration : this.state.duration;
      this.updateState({
        currentTime: audio.currentTime || 0,
        duration: dur,
        isLoading: false,
      });
    };

    audio.onended = () => {
      if (this.playSessionToken === sessionToken && this.audioEl === audio) {
        this.stop();
      }
    };

    audio.onerror = () => {
      if (this.playSessionToken !== sessionToken || this.audioEl !== audio) return;
      if (fallbackUrl && fallbackUrl !== url) {
        void this.tryAudioUrl(fallbackUrl, muezzinId, volume, sessionToken);
        return;
      }
      this.playHarmonicChime(volume, muezzinId, true);
    };

    try {
      await audio.play();
      if (this.playSessionToken === sessionToken && this.audioEl === audio) {
        this.updateState({ isPlaying: true, isPaused: false, isLoading: false });
      }
      return 'audio';
    } catch (err) {
      if (this.playSessionToken !== sessionToken) {
        return 'blocked';
      }
      const isNotAllowed = err instanceof DOMException && err.name === 'NotAllowedError';
      if (isNotAllowed) {
        this.stop();
        return 'blocked';
      }
      if (fallbackUrl && fallbackUrl !== url) {
        return this.tryAudioUrl(fallbackUrl, muezzinId, volume, sessionToken);
      }
      this.playHarmonicChime(volume, muezzinId, true);
      return 'chime';
    }
  }

  async play(muezzinId: MuezzinId, volume = 0.85): Promise<'audio' | 'chime' | 'blocked'> {
    this.stop();
    audioCoordinator.claimFocus('adhan');
    const sessionToken = this.playSessionToken;
    const preset = getMuezzinById(muezzinId);

    if (!preset.audioUrl || preset.id === 'chime') {
      this.playHarmonicChime(volume, preset.id, false);
      return 'chime';
    }

    return this.tryAudioUrl(
      preset.audioUrl,
      preset.id,
      volume,
      sessionToken,
      preset.fallbackUrl
    );
  }
}

export const adhanAudioService = new AdhanAudioService();
audioCoordinator.register('adhan', () => {
  adhanAudioService.stop();
});
