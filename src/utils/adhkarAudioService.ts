import { audioCoordinator } from '@/utils/audioCoordinator';
import { ttsService } from '@/utils/ttsService';

export const SUDAIS_RECITER_NAME_AR = 'الشيخ عبد الرحمن السديس';
export const SUDAIS_RECITER_NAME_EN = 'Sheikh Abdulrahman Al-Sudais';
export const HISN_RECITER_NAME_AR = 'الشيخ حمد الدريمي · حصن المسلم';

export type AdhkarAudioSource = 'sudais_quran' | 'hisn_mp3' | 'arabic_tts' | null;

export interface AdhkarAudioState {
  activeId: string | null;
  activeTitle: string | null;
  isPlaying: boolean;
  isLoading: boolean;
  source: AdhkarAudioSource;
  trackIndex: number;
  trackCount: number;
}

interface AudioTrack {
  url: string;
  labelAr: string;
}

// Verified HTTP/2 200 MP3 streams recited by Sheikh Abdulrahman Al-Sudais (Quranic Adhkar)
const SUDAIS_QURAN_ADHKAR_TRACKS: Record<string, AudioTrack[]> = {
  'morning-1': [
    {
      url: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/002255.mp3',
      labelAr: 'آية الكرسي · السديس',
    },
  ],
  'evening-1': [
    {
      url: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/002255.mp3',
      labelAr: 'آية الكرسي · السديس',
    },
  ],
  'after-prayer-4': [
    {
      url: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/002255.mp3',
      labelAr: 'آية الكرسي · السديس',
    },
  ],
  'sleep-7': [
    {
      url: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/002255.mp3',
      labelAr: 'آية الكرسي · السديس',
    },
  ],
  'morning-2': [
    {
      url: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/112.mp3',
      labelAr: 'سورة الإخلاص · السديس',
    },
    {
      url: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/113.mp3',
      labelAr: 'سورة الفلق · السديس',
    },
    {
      url: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/114.mp3',
      labelAr: 'سورة الناس · السديس',
    },
  ],
  'evening-2': [
    {
      url: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/112.mp3',
      labelAr: 'سورة الإخلاص · السديس',
    },
    {
      url: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/113.mp3',
      labelAr: 'سورة الفلق · السديس',
    },
    {
      url: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/114.mp3',
      labelAr: 'سورة الناس · السديس',
    },
  ],
  'morning-9': [
    {
      url: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/009129.mp3',
      labelAr: 'حسبي الله (التوبة ١٢٩) · السديس',
    },
  ],
  'evening-9': [
    {
      url: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/009129.mp3',
      labelAr: 'حسبي الله (التوبة ١٢٩) · السديس',
    },
  ],
  'sleep-8': [
    {
      url: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/002285.mp3',
      labelAr: 'خواتيم البقرة · السديس',
    },
  ],
  'dua-1': [
    {
      url: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/002201.mp3',
      labelAr: 'دعاء الخيرين (البقرة ٢٠١) · السديس',
    },
  ],
  'dua-5': [
    {
      url: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/003008.mp3',
      labelAr: 'تثبيت القلوب (آل عمران ٨) · السديس',
    },
  ],
};

// Verified HTTP/2 200 Hisn Al-Muslim studio MP3 streams for Prophetic Adhkar
// (Sheikh Al-Sudais does not have published studio recordings of Hisn Al-Muslim prophetic invocations)
const HISN_PROPHETIC_ADHKAR_TRACKS: Record<string, AudioTrack[]> = {
  'morning-3': [
    { url: 'https://www.hisnmuslim.com/audio/ar/77.mp3', labelAr: 'دعاء الصباح' },
  ],
  'morning-4': [
    { url: 'https://www.hisnmuslim.com/audio/ar/79.mp3', labelAr: 'سيد الاستغفار' },
  ],
  'morning-5': [
    { url: 'https://www.hisnmuslim.com/audio/ar/87.mp3', labelAr: 'رضيت بالله رباً' },
  ],
  'morning-6': [
    { url: 'https://www.hisnmuslim.com/audio/ar/88.mp3', labelAr: 'يا حي يا قيوم' },
  ],
  'morning-7': [
    { url: 'https://www.hisnmuslim.com/audio/ar/81.mp3', labelAr: 'شكر النعمة' },
  ],
  'morning-8': [
    { url: 'https://www.hisnmuslim.com/audio/ar/80.mp3', labelAr: 'شهادة الصباح' },
  ],
  'morning-10': [
    { url: 'https://www.hisnmuslim.com/audio/ar/86.mp3', labelAr: 'باسم الله الذي لا يضر' },
  ],
  'morning-11': [
    { url: 'https://www.hisnmuslim.com/audio/ar/97.mp3', labelAr: 'كلمات الله التامات' },
  ],
  'morning-12': [
    { url: 'https://www.hisnmuslim.com/audio/ar/95.mp3', labelAr: 'طلب العلم والرزق' },
  ],
  'morning-13': [
    { url: 'https://www.hisnmuslim.com/audio/ar/96.mp3', labelAr: 'الاستغفار' },
  ],
  'morning-14': [
    { url: 'https://www.hisnmuslim.com/audio/ar/91.mp3', labelAr: 'التسبيح والتحميد' },
  ],
  'morning-15': [
    { url: 'https://www.hisnmuslim.com/audio/ar/85.mp3', labelAr: 'أعوذ بك من الشيطان' },
  ],
  'evening-4': [
    { url: 'https://www.hisnmuslim.com/audio/ar/79.mp3', labelAr: 'سيد الاستغفار' },
  ],
  'evening-5': [
    { url: 'https://www.hisnmuslim.com/audio/ar/87.mp3', labelAr: 'رضيت بالله رباً' },
  ],
  'evening-6': [
    { url: 'https://www.hisnmuslim.com/audio/ar/88.mp3', labelAr: 'يا حي يا قيوم' },
  ],
  'evening-10': [
    { url: 'https://www.hisnmuslim.com/audio/ar/86.mp3', labelAr: 'باسم الله الذي لا يضر' },
  ],
  'evening-11': [
    { url: 'https://www.hisnmuslim.com/audio/ar/97.mp3', labelAr: 'كلمات الله التامات' },
  ],
  'evening-12': [
    { url: 'https://www.hisnmuslim.com/audio/ar/84.mp3', labelAr: 'العفو والعافية' },
  ],
  'evening-13': [
    { url: 'https://www.hisnmuslim.com/audio/ar/85.mp3', labelAr: 'أعوذ بك من الشيطان' },
  ],
  'evening-14': [
    { url: 'https://www.hisnmuslim.com/audio/ar/96.mp3', labelAr: 'الاستغفار' },
  ],
  'evening-15': [
    { url: 'https://www.hisnmuslim.com/audio/ar/91.mp3', labelAr: 'التسبيح والتحميد' },
  ],
  'after-prayer-1': [
    { url: 'https://www.hisnmuslim.com/audio/ar/66.mp3', labelAr: 'الاستغفار بعد الصلاة' },
  ],
  'after-prayer-2': [
    { url: 'https://www.hisnmuslim.com/audio/ar/67.mp3', labelAr: 'لا إله إلا الله' },
  ],
  'after-prayer-3': [
    { url: 'https://www.hisnmuslim.com/audio/ar/69.mp3', labelAr: 'التسبيح بعد الصلاة' },
  ],
  'after-prayer-5': [
    { url: 'https://www.hisnmuslim.com/audio/ar/72.mp3', labelAr: 'التهليل بعد الصلاة' },
  ],
  'dua-6': [
    { url: 'https://www.hisnmuslim.com/audio/ar/121.mp3', labelAr: 'الاستعاذة من الهم' },
  ],
  'sleep-1': [
    { url: 'https://www.hisnmuslim.com/audio/ar/102.mp3', labelAr: 'دعاء النوم' },
  ],
  'sleep-2': [
    { url: 'https://www.hisnmuslim.com/audio/ar/103.mp3', labelAr: 'توفيق النفس' },
  ],
  'sleep-3': [
    { url: 'https://www.hisnmuslim.com/audio/ar/104.mp3', labelAr: 'وقاية من العذاب' },
  ],
  'sleep-4': [
    { url: 'https://www.hisnmuslim.com/audio/ar/105.mp3', labelAr: 'باسمك أموت وأحيا' },
  ],
  'sleep-6': [
    { url: 'https://www.hisnmuslim.com/audio/ar/107.mp3', labelAr: 'دعاء الحماية' },
  ],
  'sleep-9': [
    { url: 'https://www.hisnmuslim.com/audio/ar/111.mp3', labelAr: 'دعاء التسليم' },
  ],
  'sleep-10': [
    { url: 'https://www.hisnmuslim.com/audio/ar/106.mp3', labelAr: 'التسبيح قبل النوم' },
  ],
  'wakeup-1': [
    { url: 'https://www.hisnmuslim.com/audio/ar/1.mp3', labelAr: 'الحمد لله الذي أحيانا' },
  ],
  'wakeup-2': [
    { url: 'https://www.hisnmuslim.com/audio/ar/3.mp3', labelAr: 'الحمد لله على العافية' },
  ],
  'wakeup-3': [
    { url: 'https://www.hisnmuslim.com/audio/ar/2.mp3', labelAr: 'التهليل عند الاستيقاظ' },
  ],
  'wakeup-5': [
    { url: 'https://www.hisnmuslim.com/audio/ar/78.mp3', labelAr: 'دعاء الاستيقاظ والصباح' },
  ],
  'wakeup-6': [
    { url: 'https://www.hisnmuslim.com/audio/ar/90.mp3', labelAr: 'فطرة الإسلام' },
  ],
};

type Listener = (state: AdhkarAudioState) => void;

class AdhkarAudioService {
  private audio: HTMLAudioElement | null = null;
  private sessionToken = 0;
  private listeners = new Set<Listener>();
  private state: AdhkarAudioState = {
    activeId: null,
    activeTitle: null,
    isPlaying: false,
    isLoading: false,
    source: null,
    trackIndex: 0,
    trackCount: 0,
  };

  hasSudaisRecording(dhikrId: string): boolean {
    return Boolean(SUDAIS_QURAN_ADHKAR_TRACKS[dhikrId]);
  }

  getAudioSourceKind(dhikrId: string): Exclude<AdhkarAudioSource, null> {
    if (SUDAIS_QURAN_ADHKAR_TRACKS[dhikrId]) return 'sudais_quran';
    if (HISN_PROPHETIC_ADHKAR_TRACKS[dhikrId]) return 'hisn_mp3';
    return 'arabic_tts';
  }

  getState(): AdhkarAudioState {
    return this.state;
  }

  private setState(partial: Partial<AdhkarAudioState>) {
    this.state = { ...this.state, ...partial };
    this.listeners.forEach((listener) => listener(this.state));
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private cleanupAudioElement() {
    if (this.audio) {
      try {
        this.audio.oncanplay = null;
        this.audio.onplaying = null;
        this.audio.onended = null;
        this.audio.onerror = null;
        this.audio.pause();
        this.audio.src = '';
      } catch {
        // Ignore audio element cleanup errors
      }
      this.audio = null;
    }
  }

  stop() {
    this.sessionToken += 1;
    this.cleanupAudioElement();
    ttsService.stop();
    if (
      this.state.activeId !== null ||
      this.state.isPlaying ||
      this.state.isLoading
    ) {
      this.setState({
        activeId: null,
        activeTitle: null,
        isPlaying: false,
        isLoading: false,
        source: null,
        trackIndex: 0,
        trackCount: 0,
      });
    }
  }

  private speakFallback(
    token: number,
    id: string,
    title: string | undefined,
    arabicText: string,
    ttsSpeed: number
  ) {
    if (token !== this.sessionToken) return;
    this.setState({
      activeId: id,
      activeTitle: title || null,
      isPlaying: true,
      isLoading: false,
      source: 'arabic_tts',
      trackIndex: 0,
      trackCount: 1,
    });

    const started = ttsService.speak(arabicText, {
      rate: Math.max(0.72, Math.min(1.2, (ttsSpeed || 1) * 0.85)),
      pitch: 0.88,
      preferMaleArabic: true,
      skipCoordinator: true,
      onStart: () => {
        if (token !== this.sessionToken) return;
        this.setState({ isPlaying: true, isLoading: false });
      },
      onEnd: () => {
        if (token !== this.sessionToken) return;
        this.stop();
      },
      onError: () => {
        if (token !== this.sessionToken) return;
        this.stop();
      },
    });

    if (!started && token === this.sessionToken) {
      this.stop();
    }
  }

  private playTrackAt(
    token: number,
    id: string,
    title: string | undefined,
    arabicText: string,
    tracks: AudioTrack[],
    sourceKind: 'sudais_quran' | 'hisn_mp3',
    index: number,
    ttsSpeed: number
  ) {
    if (token !== this.sessionToken) return;
    if (index >= tracks.length) {
      this.stop();
      return;
    }

    const track = tracks[index];
    this.cleanupAudioElement();

    this.setState({
      activeId: id,
      activeTitle:
        track.labelAr ||
        title ||
        (sourceKind === 'sudais_quran' ? SUDAIS_RECITER_NAME_AR : HISN_RECITER_NAME_AR),
      isPlaying: false,
      isLoading: true,
      source: sourceKind,
      trackIndex: index,
      trackCount: tracks.length,
    });

    const audio = new Audio(track.url);
    audio.preload = 'auto';
    this.audio = audio;

    audio.onplaying = () => {
      if (token !== this.sessionToken || this.audio !== audio) return;
      this.setState({ isPlaying: true, isLoading: false });
    };

    audio.onended = () => {
      if (token !== this.sessionToken || this.audio !== audio) return;
      this.playTrackAt(
        token,
        id,
        title,
        arabicText,
        tracks,
        sourceKind,
        index + 1,
        ttsSpeed
      );
    };

    audio.onerror = () => {
      if (token !== this.sessionToken || this.audio !== audio) return;
      this.cleanupAudioElement();
      this.speakFallback(token, id, title, arabicText, ttsSpeed);
    };

    void audio.play().catch(() => {
      if (token !== this.sessionToken || this.audio !== audio) return;
      this.cleanupAudioElement();
      this.speakFallback(token, id, title, arabicText, ttsSpeed);
    });
  }

  togglePlay(
    id: string,
    arabicText: string,
    options?: { title?: string; ttsSpeed?: number }
  ) {
    if (this.state.activeId === id) {
      this.stop();
      return;
    }

    audioCoordinator.claimFocus('adhkar');
    this.cleanupAudioElement();
    ttsService.stop();

    const token = ++this.sessionToken;
    const ttsSpeed = options?.ttsSpeed ?? 1.0;

    const sudaisTracks = SUDAIS_QURAN_ADHKAR_TRACKS[id];
    if (sudaisTracks && sudaisTracks.length > 0) {
      this.playTrackAt(
        token,
        id,
        options?.title,
        arabicText,
        sudaisTracks,
        'sudais_quran',
        0,
        ttsSpeed
      );
      return;
    }

    const hisnTracks = HISN_PROPHETIC_ADHKAR_TRACKS[id];
    if (hisnTracks && hisnTracks.length > 0) {
      this.playTrackAt(
        token,
        id,
        options?.title,
        arabicText,
        hisnTracks,
        'hisn_mp3',
        0,
        ttsSpeed
      );
      return;
    }

    this.speakFallback(token, id, options?.title, arabicText, ttsSpeed);
  }
}

export const adhkarAudioService = new AdhkarAudioService();

audioCoordinator.register('adhkar', () => {
  adhkarAudioService.stop();
});
