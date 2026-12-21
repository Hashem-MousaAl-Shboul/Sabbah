import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TAP_SOUND_ID,
  TASBIH_SOUND_LIBRARY,
  getTasbihSoundPreset,
  isValidTasbihSoundId,
  soundService,
} from '@/utils/soundService';
import { sanitizeSettingsPartial } from '@/utils/rollback';

describe('Tasbih Sound Library', () => {
  it('provides 6 unique curated presets with Arabic and English metadata', () => {
    expect(TASBIH_SOUND_LIBRARY).toHaveLength(6);
    const ids = new Set(TASBIH_SOUND_LIBRARY.map((p) => p.id));
    expect(ids.size).toBe(6);

    for (const preset of TASBIH_SOUND_LIBRARY) {
      expect(preset.nameAr.trim().length).toBeGreaterThan(0);
      expect(preset.nameEn.trim().length).toBeGreaterThan(0);
      expect(preset.descriptionAr.trim().length).toBeGreaterThan(0);
      expect(preset.descriptionEn.trim().length).toBeGreaterThan(0);
      expect(isValidTasbihSoundId(preset.id)).toBe(true);
    }
  });

  it('validates sound IDs and resolves fallback preset safely', () => {
    expect(isValidTasbihSoundId('wood_misbaha')).toBe(true);
    expect(isValidTasbihSoundId('crystal_chime')).toBe(true);
    expect(isValidTasbihSoundId('invalid_sound')).toBe(false);
    expect(isValidTasbihSoundId(null)).toBe(false);

    const preset = getTasbihSoundPreset('water_drop');
    expect(preset.id).toBe('water_drop');

    const fallback = getTasbihSoundPreset('non_existent' as never);
    expect(fallback.id).toBe(DEFAULT_TAP_SOUND_ID);
  });

  it('switches active tap sound and plays safely in jsdom environment', () => {
    soundService.setTapSound('amber_resonance');
    expect(soundService.getTapSound()).toBe('amber_resonance');

    expect(() => soundService.playClickSync()).not.toThrow();
    expect(() => soundService.previewSound('crystal_chime')).not.toThrow();
    expect(() => soundService.playCompletionSync()).not.toThrow();

    // Reset back to default
    soundService.setTapSound(DEFAULT_TAP_SOUND_ID);
    expect(soundService.getTapSound()).toBe(DEFAULT_TAP_SOUND_ID);
  });

  it('whitelists valid tapSoundId in sanitizeSettingsPartial and strips invalid values', () => {
    const valid = sanitizeSettingsPartial({ tapSoundId: 'crystal_chime', sound: true });
    expect(valid.tapSoundId).toBe('crystal_chime');
    expect(valid.sound).toBe(true);

    const invalid = sanitizeSettingsPartial({ tapSoundId: 'malicious_url' });
    expect(invalid.tapSoundId).toBeUndefined();
  });

  it('supports volume clamping and milestone chime playback safely in jsdom', () => {
    const initialVolume = soundService.getVolume();
    soundService.setVolume(0.02);
    expect(soundService.getVolume()).toBe(0.15);

    soundService.setVolume(2.5);
    expect(soundService.getVolume()).toBe(1);

    expect(() => soundService.playMilestoneSync()).not.toThrow();

    soundService.setVolume(initialVolume);
  });

  it('supports adhkar playlist queue navigation, live speed updates, and clean stop', async () => {
    const { adhkarAudioService } = await import('@/utils/adhkarAudioService');

    adhkarAudioService.setPlaybackSpeed(1.15);
    adhkarAudioService.playPlaylist([
      { id: 'morning-1', arabicText: 'آية الكرسي', title: 'آية الكرسي' },
      { id: 'morning-3', arabicText: 'أصبحنا وأصبح الملك لله', title: 'دعاء الصباح' },
    ]);

    expect(adhkarAudioService.getState().queueCount).toBe(2);
    expect(adhkarAudioService.getState().queueIndex).toBe(0);
    expect(adhkarAudioService.getState().autoAdvance).toBe(true);

    adhkarAudioService.playNext();
    expect(adhkarAudioService.getState().queueIndex).toBe(1);

    adhkarAudioService.playPrevious();
    expect(adhkarAudioService.getState().queueIndex).toBe(0);

    adhkarAudioService.stop();
    expect(adhkarAudioService.getState().activeId).toBeNull();
    expect(adhkarAudioService.getState().queueCount).toBe(0);
    expect(adhkarAudioService.getState().autoAdvance).toBe(false);
  });
});
