import {
  SURAHS,
  TOTAL_PAGES,
  getSurahByNumber,
  type SurahMeta,
} from '@/utils/quranData';

export const QURAN_API_URL = 'https://api.alquran.cloud/v1';
export const TOTAL_SURAHS = 114;

const REQUEST_TIMEOUT_MS = 15_000;

export interface Verse {
  numberInSurah: number;
  arabicText: string;
  surahNumber: number;
  surahName: string;
  page?: number;
  juz?: number;
}

export interface SurahTextResult {
  verses: Verse[];
  surahName: string;
}

export interface QuranSearchHit {
  surahNumber: number;
  surahName: string;
  numberInSurah: number;
  arabicText: string;
  page: number;
}

type CompactQuranMap = Record<string, [number, string, number, number][]>;
type CompactTafsirMap = Record<string, string[]>;

let quranDataCache: CompactQuranMap | null = null;
let tafsirDataCache: CompactTafsirMap | null = null;
let pageIndexCache: Map<number, Verse[]> | null = null;

async function loadLocalQuranData(): Promise<CompactQuranMap> {
  if (!quranDataCache) {
    const mod = await import('@/data/quran-uthmani.json');
    quranDataCache = (mod.default ?? mod) as unknown as CompactQuranMap;
  }
  return quranDataCache;
}

async function loadLocalTafsirData(): Promise<CompactTafsirMap> {
  if (!tafsirDataCache) {
    const mod = await import('@/data/quran-tafsir.json');
    tafsirDataCache = (mod.default ?? mod) as unknown as CompactTafsirMap;
  }
  return tafsirDataCache;
}

async function getLocalPageIndex(): Promise<Map<number, Verse[]>> {
  if (pageIndexCache) return pageIndexCache;
  const data = await loadLocalQuranData();
  const index = new Map<number, Verse[]>();

  for (let sNum = 1; sNum <= TOTAL_SURAHS; sNum++) {
    const rows = data[String(sNum)];
    if (!rows) continue;
    const surahName = getSurahByNumber(sNum)?.name ?? `${sNum}`;
    for (const [numberInSurah, arabicText, page, juz] of rows) {
      let bucket = index.get(page);
      if (!bucket) {
        bucket = [];
        index.set(page, bucket);
      }
      bucket.push({
        numberInSurah,
        arabicText,
        surahNumber: sNum,
        surahName,
        page,
        juz,
      });
    }
  }

  pageIndexCache = index;
  return index;
}

interface SurahEditionResponse {
  code: number;
  status: string;
  data: {
    ayahs: { numberInSurah: number; text: string; page?: number; juz?: number }[];
  };
}

interface PageResponse {
  code: number;
  status: string;
  data: {
    ayahs: {
      numberInSurah: number;
      text: string;
      page?: number;
      juz?: number;
      surah?: { number: number; name?: string };
    }[];
  };
}

function buildUrl(path: string): string {
  return `${QURAN_API_URL}${path}`;
}

async function fetchJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Quran API error: ${response.status}`);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

function cleanArabicText(text: string): string {
  return text.replace(/^\uFEFF/, '').trim();
}

const BISMILLAH_PREFIX_RE =
  /^ب[\u064B-\u065F\u0670\u06D6-\u06ED]*س[\u064B-\u065F\u0670\u06D6-\u06ED]*م[\u064B-\u065F\u0670\u06D6-\u06ED]*\s+[اٱ]ل[\u064B-\u065F\u0670\u06D6-\u06ED]*ل[\u064B-\u065F\u0670\u06D6-\u06ED]*ه[\u064B-\u065F\u0670\u06D6-\u06ED]*\s+[اٱ]ل[\u064B-\u065F\u0670\u06D6-\u06ED]*ر[\u064B-\u065F\u0670\u06D6-\u06ED]*ح[\u064B-\u065F\u0670\u06D6-\u06ED]*م[\u064B-\u065F\u0670\u06D6-\u06ED]*ن[\u064B-\u065F\u0670\u06D6-\u06ED]*\s+[اٱ]ل[\u064B-\u065F\u0670\u06D6-\u06ED]*ر[\u064B-\u065F\u0670\u06D6-\u06ED]*ح[\u064B-\u065F\u0670\u06D6-\u06ED]*ي[\u064B-\u065F\u0670\u06D6-\u06ED]*م[\u064B-\u065F\u0670\u06D6-\u06ED]*\s*/u;

export function stripLeadingBismillah(
  text: string,
  surahNumber: number,
  numberInSurah: number
): string {
  const cleaned = cleanArabicText(text);
  if (surahNumber !== 1 && surahNumber !== 9 && numberInSurah === 1) {
    const withoutBismillah = cleaned.replace(BISMILLAH_PREFIX_RE, '').trim();
    return withoutBismillah || cleaned;
  }
  return cleaned;
}

export function cleanSurahName(name: string, surahNumber?: number): string {
  const local = surahNumber ? getSurahByNumber(surahNumber)?.name : undefined;
  if (local) return local;
  return cleanArabicText(name)
    .replace(
      /^س[\u064B-\u065F\u0670\u06D6-\u06ED]*و[\u064B-\u065F\u0670\u06D6-\u06ED]*ر[\u064B-\u065F\u0670\u06D6-\u06ED]*ة[\u064B-\u065F\u0670\u06D6-\u06ED]*\s+/u,
      ''
    )
    .trim();
}

export function normalizeArabicText(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/^سوره\s+/, '')
    .trim()
    .toLowerCase();
}

export function parseArabicOrLatinNumber(input: string): number | null {
  const normalized = input
    .trim()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  if (!/^\d+$/.test(normalized)) return null;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

export function toArabicDigits(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return num
    .toString()
    .split('')
    .map((digit) => digits[parseInt(digit, 10)] || digit)
    .join('');
}

export function clampSurahNumber(surahNumber: number): number {
  return Math.min(Math.max(Math.round(surahNumber) || 1, 1), TOTAL_SURAHS);
}

export function clampPageNumber(pageNumber: number): number {
  return Math.min(Math.max(Math.round(pageNumber) || 1, 1), TOTAL_PAGES);
}

export async function fetchSurahList(): Promise<SurahMeta[]> {
  return SURAHS;
}

export async function fetchSurahVerses(surahNumber: number): Promise<SurahTextResult> {
  const safeNumber = clampSurahNumber(surahNumber);
  const surahName = getSurahByNumber(safeNumber)?.name ?? `${safeNumber}`;

  try {
    const localData = await loadLocalQuranData();
    const rows = localData[String(safeNumber)];
    if (rows && rows.length > 0) {
      const verses: Verse[] = rows.map(([numberInSurah, arabicText, page, juz]) => ({
        numberInSurah,
        arabicText,
        surahNumber: safeNumber,
        surahName,
        page,
        juz,
      }));
      return { verses, surahName };
    }
  } catch {
    // Fall through to remote API
  }

  const json = await fetchJson<SurahEditionResponse>(
    buildUrl(`/surah/${safeNumber}/quran-uthmani`)
  );

  const ayahs = json.data?.ayahs ?? [];
  const verses: Verse[] = ayahs.map((ayah) => ({
    numberInSurah: ayah.numberInSurah,
    arabicText: stripLeadingBismillah(ayah.text, safeNumber, ayah.numberInSurah),
    surahNumber: safeNumber,
    surahName,
    page: ayah.page,
    juz: ayah.juz,
  }));

  return { verses, surahName };
}

export const fetchSurahText = fetchSurahVerses;

export async function fetchPageVerses(pageNumber: number): Promise<SurahTextResult> {
  const safeNumber = clampPageNumber(pageNumber);

  try {
    const pageIndex = await getLocalPageIndex();
    const localVerses = pageIndex.get(safeNumber);
    if (localVerses && localVerses.length > 0) {
      return {
        verses: localVerses,
        surahName: localVerses[0].surahName,
      };
    }
  } catch {
    // Fall through to remote API
  }

  const json = await fetchJson<PageResponse>(
    buildUrl(`/page/${safeNumber}/quran-uthmani`)
  );

  const ayahs = json.data?.ayahs ?? [];
  const verses: Verse[] = ayahs.map((ayah) => {
    const sNum = ayah.surah?.number ?? 0;
    const sName = cleanSurahName(ayah.surah?.name ?? '', sNum);
    return {
      numberInSurah: ayah.numberInSurah,
      arabicText: stripLeadingBismillah(ayah.text, sNum, ayah.numberInSurah),
      surahNumber: sNum,
      surahName: sName,
      page: ayah.page ?? safeNumber,
      juz: ayah.juz,
    };
  });

  const firstName = verses[0]?.surahName || `صفحة ${safeNumber}`;
  return { verses, surahName: firstName };
}

export async function fetchSurahTafsir(
  surahNumber: number
): Promise<Record<number, string>> {
  const safeNumber = clampSurahNumber(surahNumber);

  try {
    const localTafsir = await loadLocalTafsirData();
    const entries = localTafsir[String(safeNumber)];
    if (entries && entries.length > 0) {
      const map: Record<number, string> = {};
      entries.forEach((text, idx) => {
        map[idx + 1] = text;
      });
      return map;
    }
  } catch {
    // Fall through to remote API
  }

  const json = await fetchJson<SurahEditionResponse>(
    buildUrl(`/surah/${safeNumber}/ar.muyassar`)
  );

  const map: Record<number, string> = {};
  for (const ayah of json.data?.ayahs ?? []) {
    map[ayah.numberInSurah] = cleanArabicText(ayah.text);
  }
  return map;
}

export async function fetchAyahTafsir(
  surahNumber: number,
  ayahNumber: number
): Promise<string> {
  const map = await fetchSurahTafsir(surahNumber);
  return map[ayahNumber] ?? '';
}

export async function fetchMultiSurahTafsir(
  surahNumbers: number[]
): Promise<Record<string, string>> {
  const unique = Array.from(
    new Set(surahNumbers.filter((n) => n >= 1 && n <= TOTAL_SURAHS))
  );
  const entries = await Promise.all(
    unique.map(async (sNum) => {
      const map = await fetchSurahTafsir(sNum);
      return { sNum, map };
    })
  );

  const combined: Record<string, string> = {};
  for (const { sNum, map } of entries) {
    for (const [ayahNum, text] of Object.entries(map)) {
      combined[`${sNum}-${ayahNum}`] = text;
    }
  }
  return combined;
}

export async function searchQuranVerses(
  rawQuery: string,
  limit = 20
): Promise<QuranSearchHit[]> {
  const normQuery = normalizeArabicText(rawQuery);
  if (normQuery.length < 3) return [];

  const data = await loadLocalQuranData();
  const hits: QuranSearchHit[] = [];

  for (let sNum = 1; sNum <= TOTAL_SURAHS; sNum++) {
    const rows = data[String(sNum)];
    if (!rows) continue;
    const surahName = getSurahByNumber(sNum)?.name ?? `${sNum}`;

    for (const [numberInSurah, arabicText, page] of rows) {
      if (normalizeArabicText(arabicText).includes(normQuery)) {
        hits.push({
          surahNumber: sNum,
          surahName,
          numberInSurah,
          arabicText,
          page,
        });
        if (hits.length >= limit) return hits;
      }
    }
  }

  return hits;
}

export { SURAHS };
