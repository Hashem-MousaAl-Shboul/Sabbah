import * as Haptics from 'expo-haptics';

export type HapticIntensity = 'light' | 'medium' | 'heavy' | 'strong';
export type HapticEvent = 'tap' | 'milestone' | 'complete' | 'reset' | 'undo' | 'select';

class HapticService {
  private intensity: HapticIntensity = 'medium';

  setIntensity(intensity: HapticIntensity) {
    this.intensity = intensity;
  }

  getIntensity(): HapticIntensity {
    return this.intensity;
  }

  trigger(event: HapticEvent) {
    try {
      if (event === 'complete') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        return;
      }
      if (event === 'milestone') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        return;
      }
      if (event === 'select' || event === 'undo') {
        void Haptics.selectionAsync();
        return;
      }
      if (event === 'reset') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        return;
      }

      const style =
        this.intensity === 'light'
          ? Haptics.ImpactFeedbackStyle.Light
          : this.intensity === 'heavy' || this.intensity === 'strong'
            ? Haptics.ImpactFeedbackStyle.Heavy
            : Haptics.ImpactFeedbackStyle.Medium;
      void Haptics.impactAsync(style);
    } catch {
      // Ignore on unsupported simulators
    }
  }

  cancel() {
    // expo-haptics triggers discrete native pulses
  }
}

export const hapticService = new HapticService();
