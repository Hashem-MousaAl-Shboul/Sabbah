import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  EXIT_DHIKR_OPTIONS,
  ROTATION_EXIT_PHRASES,
  isValidExitDhikrPhraseId,
  resetExitDhikrCooldownForTest,
  resolveExitDhikrPhrase,
  speakExitDhikr,
} from '@/utils/exitDhikrService';
import { sanitizeSettingsPartial } from '@/utils/rollback';
import { storage } from '@/utils/storage';
import { ttsService } from '@/utils/ttsService';

describe('Exit Dhikr Speech Service', () => {
  beforeEach(() => {
    storage.removeItem('tasbih_exit_dhikr_cursor');
    resetExitDhikrCooldownForTest();
    vi.restoreAllMocks();
  });

  it('includes SubhanAllah first in rotation and provides distinct options', () => {
    expect(EXIT_DHIKR_OPTIONS.length).toBeGreaterThanOrEqual(8);
    expect(ROTATION_EXIT_PHRASES[0].id).toBe('subhanallah');
    expect(ROTATION_EXIT_PHRASES[0].speechTextAr).toContain('سُبْحَانَ اللَّهِ');
  });

  it('cycles through SubhanAllah and other blessed phrases in rotate mode', () => {
    const first = resolveExitDhikrPhrase('rotate', undefined, true);
    const second = resolveExitDhikrPhrase('rotate', undefined, true);
    const third = resolveExitDhikrPhrase('rotate', undefined, true);

    expect(first.text).toBe(ROTATION_EXIT_PHRASES[0].speechTextAr);
    expect(second.text).toBe(ROTATION_EXIT_PHRASES[1].speechTextAr);
    expect(third.text).toBe(ROTATION_EXIT_PHRASES[2].speechTextAr);
  });

  it('resolves active tasbih dhikr and fixed phrase ids accurately', () => {
    const active = resolveExitDhikrPhrase('active', 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', true);
    expect(active.text).toBe('الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ');

    const fallbackActive = resolveExitDhikrPhrase('active', '   ', true);
    expect(fallbackActive.text).toBe('سُبْحَانَ اللَّهِ');

    const tahlil = resolveExitDhikrPhrase('tahlil', undefined, true);
    expect(tahlil.text).toBe('لَا إِلَٰهَ إِلَّا اللَّهُ');
  });

  it('speaks on exit, respects cooldown against duplicate events, and skips when disabled or audio plays', () => {
    const speakSpy = vi.spyOn(ttsService, 'speak').mockReturnValue(true);

    // Disabled -> does not speak
    const disabledRes = speakExitDhikr({ enabled: false });
    expect(disabledRes.spoken).toBe(false);
    expect(speakSpy).not.toHaveBeenCalled();

    // Other audio active -> does not interrupt
    const busyRes = speakExitDhikr({ enabled: true, isOtherAudioPlaying: true });
    expect(busyRes.spoken).toBe(false);
    expect(speakSpy).not.toHaveBeenCalled();

    // First exit -> speaks SubhanAllah
    const firstExit = speakExitDhikr({ enabled: true, phraseId: 'rotate' });
    expect(firstExit.spoken).toBe(true);
    expect(firstExit.text).toBe(ROTATION_EXIT_PHRASES[0].speechTextAr);
    expect(speakSpy).toHaveBeenCalledTimes(1);

    // Immediate duplicate event (e.g. pagehide right after visibilitychange) -> blocked by cooldown
    const duplicateExit = speakExitDhikr({ enabled: true, phraseId: 'rotate' });
    expect(duplicateExit.spoken).toBe(false);
    expect(speakSpy).toHaveBeenCalledTimes(1);

    // Bypass cooldown (e.g. Settings test button) -> speaks next rotated phrase
    const manualTest = speakExitDhikr({
      enabled: true,
      phraseId: 'rotate',
      bypassCooldown: true,
    });
    expect(manualTest.spoken).toBe(true);
    expect(manualTest.text).toBe(ROTATION_EXIT_PHRASES[1].speechTextAr);
    expect(speakSpy).toHaveBeenCalledTimes(2);
  });

  it('validates and sanitizes exitDhikr settings in rollback', () => {
    expect(isValidExitDhikrPhraseId('rotate')).toBe(true);
    expect(isValidExitDhikrPhraseId('subhanallah')).toBe(true);
    expect(isValidExitDhikrPhraseId('invalid_phrase')).toBe(false);

    const valid = sanitizeSettingsPartial({
      exitDhikrEnabled: false,
      exitDhikrPhraseId: 'istighfar',
    });
    expect(valid.exitDhikrEnabled).toBe(false);
    expect(valid.exitDhikrPhraseId).toBe('istighfar');

    const invalid = sanitizeSettingsPartial({
      exitDhikrEnabled: 'yes',
      exitDhikrPhraseId: 'bad_id',
    });
    expect(invalid.exitDhikrEnabled).toBeUndefined();
    expect(invalid.exitDhikrPhraseId).toBeUndefined();
  });
});
