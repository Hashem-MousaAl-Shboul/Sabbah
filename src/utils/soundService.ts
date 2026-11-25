const CLICK_SFX_URL = 'https://assets.mixkit.co/active_storage/sfx/2570/2570-preview.mp3';
const COMPLETION_SFX_URL = 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3';

class SoundService {
  private clickAudio: HTMLAudioElement | null = null;
  private completionAudio: HTMLAudioElement | null = null;

  initialize() {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    if (!this.clickAudio) {
      this.clickAudio = new Audio(CLICK_SFX_URL);
      this.clickAudio.volume = 0.5;
    }
    if (!this.completionAudio) {
      this.completionAudio = new Audio(COMPLETION_SFX_URL);
      this.completionAudio.volume = 0.7;
    }
  }

  playClickSync() {
    try {
      const audio = new Audio(CLICK_SFX_URL);
      audio.volume = 0.5;
      void audio.play().catch(() => {});
    } catch {
      // Ignore autoplay errors
    }
  }

  playCompletionSync() {
    try {
      const audio = new Audio(COMPLETION_SFX_URL);
      audio.volume = 0.7;
      void audio.play().catch(() => {});
    } catch {
      // Ignore autoplay errors
    }
  }

  unload() {
    this.clickAudio = null;
    this.completionAudio = null;
  }
}

export const soundService = new SoundService();
