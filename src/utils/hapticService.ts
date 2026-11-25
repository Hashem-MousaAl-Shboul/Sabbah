export type HapticPattern =
  | 'tap'
  | 'milestone'
  | 'complete'
  | 'undo'
  | 'reset'
  | 'select';

export type HapticIntensity = 'light' | 'medium' | 'strong';

const HAPTIC_PATTERNS: Record<HapticPattern, VibratePattern> = {
  tap: 18,
  milestone: [22, 35, 28],
  complete: [40, 45, 55, 45, 75],
  undo: 12,
  reset: [30, 40, 20],
  select: 10,
};

const INTENSITY_MULTIPLIER: Record<HapticIntensity, number> = {
  light: 0.6,
  medium: 1.0,
  strong: 1.55,
};

function scalePattern(pattern: VibratePattern, intensity: HapticIntensity): VibratePattern {
  const mult = INTENSITY_MULTIPLIER[intensity] ?? 1.0;
  if (mult === 1.0) return pattern;
  if (typeof pattern === 'number') {
    return Math.max(8, Math.round(pattern * mult));
  }
  return pattern.map((val, idx) =>
    // Odd indices are pauses between pulses; keep pauses crisp, scale vibration pulses
    idx % 2 === 0 ? Math.max(8, Math.round(val * mult)) : val
  );
}

class HapticService {
  private intensity: HapticIntensity = 'medium';
  private lastTapAt = 0;

  isSupported(): boolean {
    return (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    );
  }

  setIntensity(intensity: HapticIntensity): void {
    this.intensity = intensity;
  }

  getIntensity(): HapticIntensity {
    return this.intensity;
  }

  vibrate(pattern: VibratePattern): boolean {
    if (!this.isSupported()) return false;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return false;
    }
    try {
      return navigator.vibrate(pattern);
    } catch {
      return false;
    }
  }

  trigger(
    pattern: HapticPattern = 'tap',
    overrideIntensity?: HapticIntensity
  ): boolean {
    if (!this.isSupported()) return false;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return false;
    }

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (pattern === 'tap' && now - this.lastTapAt < 16) {
      return false;
    }
    if (pattern === 'tap') {
      this.lastTapAt = now;
    }

    try {
      const base = HAPTIC_PATTERNS[pattern];
      const scaled = scalePattern(base, overrideIntensity ?? this.intensity);
      if (Array.isArray(scaled)) {
        // Clear any queued short pulse so multi-pulse milestone/complete patterns play cleanly
        navigator.vibrate(0);
      }
      return navigator.vibrate(scaled);
    } catch {
      return false;
    }
  }

  cancel(): void {
    if (!this.isSupported()) return;
    try {
      navigator.vibrate(0);
    } catch {
      // Ignore cancellation errors
    }
  }
}

export const hapticService = new HapticService();
