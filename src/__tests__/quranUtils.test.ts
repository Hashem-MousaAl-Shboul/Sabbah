import { describe, expect, it } from 'vitest';
import {
  clampPageNumber,
  clampSurahNumber,
  normalizeArabicText,
  parseArabicOrLatinNumber,
  stripLeadingBismillah,
  toArabicDigits,
} from '@/utils/quranApi';
import { SURAHS, TOTAL_PAGES, getSurahByNumber } from '@/utils/quranData';
import { getAyahRecitationUrl, getQuranRecitationUrl, type ReciterId } from '@/utils/ttsService';

describe('Quran Utilities & Recitation Sync', () => {
  it('contains all 114 surahs with valid metadata', () => {
    expect(SURAHS).toHaveLength(114);
    expect(getSurahByNumber(1)?.name).toBe('الفاتحة');
    expect(getSurahByNumber(114)?.numberOfAyahs).toBe(6);
    expect(TOTAL_PAGES).toBe(604);
  });

  it('clamps surah and page numbers within bounds', () => {
    expect(clampSurahNumber(0)).toBe(1);
    expect(clampSurahNumber(999)).toBe(114);
    expect(clampPageNumber(-5)).toBe(1);
    expect(clampPageNumber(700)).toBe(604);
  });

  it('parses Arabic and Latin numerals and formats Arabic digits', () => {
    expect(parseArabicOrLatinNumber('٢٥٥')).toBe(255);
    expect(parseArabicOrLatinNumber('114')).toBe(114);
    expect(parseArabicOrLatinNumber('abc')).toBeNull();
    expect(toArabicDigits(114)).toBe('١١٤');
  });

  it('normalizes Arabic text and strips leading Bismillah safely', () => {
    expect(normalizeArabicText('سورة البَقَرَة')).toBe('البقره');
    expect(stripLeadingBismillah('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ الم', 2, 1)).toBe('الم');
    expect(stripLeadingBismillah('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ', 1, 1)).toBe(
      'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'
    );
  });

  it('builds valid per-ayah and per-surah recitation URLs for every supported reciter', () => {
    const reciters: ReciterId[] = ['sudais', 'shuraim', 'alafasy', 'maher', 'husary'];
    for (const reciter of reciters) {
      const ayahUrl = getAyahRecitationUrl(2, 255, reciter);
      expect(ayahUrl).toMatch(/^https:\/\/everyayah\.com\/data\/.+\/002255\.mp3$/);

      const surahUrl = getQuranRecitationUrl(1, reciter);
      expect(surahUrl).toMatch(/^https:\/\/server\d+\.mp3quran\.net\/.+\/001\.mp3$/);
    }

    expect(getAyahRecitationUrl(0, 1, 'alafasy')).toBeNull();
    expect(getAyahRecitationUrl(1, 0, 'alafasy')).toBeNull();
    expect(getAyahRecitationUrl(115, 1, 'alafasy')).toBeNull();
  });
});
