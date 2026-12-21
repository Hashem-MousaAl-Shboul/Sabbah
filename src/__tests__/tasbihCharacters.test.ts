import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TASBIH_CHARACTER_ID,
  TASBIH_CHARACTERS,
  getTasbihCharacter,
  isValidTasbihCharacterId,
} from '@/constants/tasbihCharacters';
import { sanitizeSettingsPartial } from '@/utils/rollback';

describe('tasbihCharacters', () => {
  it('defines multiple distinct cartoon character presets with bilingual names and palettes', () => {
    expect(TASBIH_CHARACTERS.length).toBeGreaterThanOrEqual(4);
    const ids = new Set(TASBIH_CHARACTERS.map((c) => c.id));
    expect(ids.size).toBe(TASBIH_CHARACTERS.length);

    for (const char of TASBIH_CHARACTERS) {
      expect(char.nameAr.trim().length).toBeGreaterThan(0);
      expect(char.nameEn.trim().length).toBeGreaterThan(0);
      expect(char.subtitleAr.trim().length).toBeGreaterThan(0);
      expect(char.subtitleEn.trim().length).toBeGreaterThan(0);
      expect(char.paletteLight.robeBase).toBeTruthy();
      expect(char.paletteDark.robeBase).toBeTruthy();
    }
  });

  it('validates known character IDs and falls back to default for invalid inputs', () => {
    for (const char of TASBIH_CHARACTERS) {
      expect(isValidTasbihCharacterId(char.id)).toBe(true);
      expect(getTasbihCharacter(char.id).id).toBe(char.id);
    }

    expect(isValidTasbihCharacterId('unknown_char')).toBe(false);
    expect(isValidTasbihCharacterId(null)).toBe(false);
    expect(getTasbihCharacter('invalid_id').id).toBe(DEFAULT_TASBIH_CHARACTER_ID);
    expect(getTasbihCharacter(undefined).id).toBe(DEFAULT_TASBIH_CHARACTER_ID);
  });

  it('sanitizes tasbihCharacterId in settings rollback/import without keeping invalid IDs', () => {
    const valid = sanitizeSettingsPartial({ tasbihCharacterId: 'sister' });
    expect(valid.tasbihCharacterId).toBe('sister');

    const validElder = sanitizeSettingsPartial({ tasbihCharacterId: 'sheikh' });
    expect(validElder.tasbihCharacterId).toBe('sheikh');

    const invalid = sanitizeSettingsPartial({ tasbihCharacterId: 'evil_script' });
    expect(invalid.tasbihCharacterId).toBeUndefined();
  });
});
