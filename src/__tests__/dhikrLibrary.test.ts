import { describe, expect, it } from 'vitest';
import {
  COMMON_DHIKR_PRESETS,
  DEFAULT_DHIKR_LIST,
  DHIKR_LIBRARY_CATEGORIES,
} from '@/constants/dhikr';
import { sanitizeDhikrList } from '@/utils/rollback';

describe('Dhikr Library presets & persistence sanitization', () => {
  it('includes SubhanAllah, Alhamdulillah, and Astaghfirullah with pre-set target counts', () => {
    const texts = COMMON_DHIKR_PRESETS.map((p) => p.arabicText);
    expect(texts).toContain('سبحان الله');
    expect(texts).toContain('الحمد لله');
    expect(texts).toContain('أستغفر الله');

    const ids = new Set(COMMON_DHIKR_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(COMMON_DHIKR_PRESETS.length);

    const validCategories = new Set(DHIKR_LIBRARY_CATEGORIES.map((c) => c.id));
    for (const preset of COMMON_DHIKR_PRESETS) {
      expect(validCategories.has(preset.category)).toBe(true);
      expect(preset.targetCount).toBeGreaterThan(0);
      expect(preset.targetOptions.length).toBeGreaterThanOrEqual(2);
      expect(preset.targetOptions).toContain(preset.targetCount);
      expect(preset.color).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it('sanitizes and preserves saved library presets in dhikrList', () => {
    const chosenPreset = COMMON_DHIKR_PRESETS.find(
      (p) => p.id === 'preset-subhanallahi-wabihamdihi'
    )!;
    const savedList = [
      ...DEFAULT_DHIKR_LIST,
      {
        id: 'custom-1730000000000-abc1',
        arabicText: chosenPreset.arabicText,
        transliteration: chosenPreset.transliteration,
        translation: chosenPreset.translation,
        category: chosenPreset.category,
        targetCount: 100,
        count: 0,
        color: chosenPreset.color,
      },
    ];

    const sanitized = sanitizeDhikrList(savedList);
    expect(sanitized).not.toBeNull();
    expect(sanitized).toHaveLength(DEFAULT_DHIKR_LIST.length + 1);
    const last = sanitized![sanitized!.length - 1];
    expect(last.arabicText).toBe(chosenPreset.arabicText);
    expect(last.targetCount).toBe(100);
    expect(last.category).toBe(chosenPreset.category);
  });
});
