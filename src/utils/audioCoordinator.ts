export type AudioChannel = 'quran' | 'adhan' | 'tts' | 'tasbih_loop' | 'adhkar';

type StopHandler = () => void;

class AudioCoordinator {
  private stopHandlers = new Map<AudioChannel, StopHandler>();

  register(channel: AudioChannel, stopFn: StopHandler): () => void {
    this.stopHandlers.set(channel, stopFn);
    return () => {
      if (this.stopHandlers.get(channel) === stopFn) {
        this.stopHandlers.delete(channel);
      }
    };
  }

  /**
   * Stops/pauses all other registered audio channels before a channel starts playing.
   */
  claimFocus(activeChannel: AudioChannel) {
    for (const [channel, stopFn] of this.stopHandlers.entries()) {
      if (channel !== activeChannel) {
        try {
          stopFn();
        } catch {
          // Ignore errors from inactive channels
        }
      }
    }
  }
}

export const audioCoordinator = new AudioCoordinator();
