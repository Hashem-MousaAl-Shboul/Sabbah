import { useMemo } from 'react';
import { Bookmark, Check, Copy } from 'lucide-react';
import { IslamicStarEmblem } from '@/components/IslamicStarEmblem';
import { cleanSurahName, toArabicDigits, type Verse } from '@/utils/quranApi';
import { getSurahByNumber, getSurahTypeLabel } from '@/utils/quranData';
import { useTheme } from '@/theme/ThemeProvider';
import type { ReaderDisplayMode } from '@/hooks/useQuranStore';

interface FullSurahDisplayProps {
  verses: Verse[];
  surahNumber: number;
  fontSize?: number;
  selectedAyah?: number;
  selectedSurah?: number;
  displayMode?: ReaderDisplayMode;
  tafsirMap?: Record<string, string>;
  tafsirLoading?: boolean;
  isBookmarked?: (surahNum: number, ayahNum: number) => boolean;
  onSelectAyah?: (ayahNumber: number, surahNum: number) => void;
  onToggleBookmark?: (verse: Verse) => void;
  onCopyVerse?: (verse: Verse) => void;
  copiedAyahKey?: string | null;
}

interface SurahSegment {
  surahNumber: number;
  surahName: string;
  verses: Verse[];
}

export function FullSurahDisplay({
  verses,
  surahNumber,
  fontSize = 24,
  selectedAyah,
  selectedSurah,
  displayMode = 'mushaf',
  tafsirMap,
  tafsirLoading = false,
  isBookmarked,
  onSelectAyah,
  onToggleBookmark,
  onCopyVerse,
  copiedAyahKey,
}: FullSurahDisplayProps) {
  const theme = useTheme();

  const segments = useMemo<SurahSegment[]>(() => {
    const grouped: SurahSegment[] = [];
    for (const verse of verses) {
      const sNum = verse.surahNumber || surahNumber;
      const meta = getSurahByNumber(sNum);
      const sName = meta?.name ?? cleanSurahName(verse.surahName, sNum);
      const last = grouped[grouped.length - 1];
      if (last && last.surahNumber === sNum) {
        last.verses.push(verse);
      } else {
        grouped.push({
          surahNumber: sNum,
          surahName: sName,
          verses: [verse],
        });
      }
    }
    return grouped;
  }, [verses, surahNumber]);

  const surfaceBg = theme.isGolden
    ? '#1A160C'
    : theme.mode === 'dark'
      ? '#232838'
      : '#FFFDF8';
  const borderCol = theme.isGolden
    ? '#D4A853'
    : theme.mode === 'dark'
      ? '#353B4E'
      : '#D6DFC8';
  const dividerCol = theme.isGolden
    ? 'rgba(212, 168, 83, 0.25)'
    : theme.mode === 'dark'
      ? 'rgba(255, 255, 255, 0.08)'
      : 'rgba(27, 67, 50, 0.1)';
  const textCol = theme.isGolden
    ? '#FFF7DF'
    : theme.mode === 'dark'
      ? '#F2F5F3'
      : '#2F3B33';
  const mutedCol = theme.isGolden
    ? '#EFE5C8'
    : theme.mode === 'dark'
      ? '#B9C3BD'
      : '#5D6F66';
  const markerCol = theme.isGolden
    ? '#FFD166'
    : theme.mode === 'dark'
      ? '#D4A853'
      : '#3E6B54';
  const selectedBg = theme.isGolden
    ? 'rgba(245, 196, 81, 0.22)'
    : theme.mode === 'dark'
      ? 'rgba(212, 168, 83, 0.18)'
      : '#DCEBE4';
  const bannerBg = theme.isGolden
    ? 'rgba(245, 196, 81, 0.09)'
    : theme.mode === 'dark'
      ? 'rgba(212, 168, 83, 0.08)'
      : '#F5F1E3';

  return (
    <div
      className="w-full rounded-[22px] px-4 py-5 sm:p-8 shadow-sm border space-y-7"
      style={{
        backgroundColor: surfaceBg,
        borderColor: borderCol,
      }}
      dir="rtl"
    >
      {segments.map((segment, segIdx) => {
        const segSurah = segment.surahNumber;
        const surahMeta = getSurahByNumber(segSurah);
        const startsAtFirstAyah = segment.verses[0]?.numberInSurah === 1;
        const showBismillah =
          startsAtFirstAyah && segSurah !== 1 && segSurah !== 9;
        const isShortCompleteSurah =
          startsAtFirstAyah && segment.verses.length <= 7;

        return (
          <section
            key={`${segSurah}-${segIdx}`}
            className={segIdx > 0 ? 'pt-6 border-t' : undefined}
            style={segIdx > 0 ? { borderColor: dividerCol } : undefined}
          >
            {/* Ornamental Surah Banner when starting a Surah, or compact header mid-Surah */}
            {startsAtFirstAyah ? (
              <div
                className="rounded-2xl border px-4 py-3 mb-5 flex items-center justify-between gap-3"
                style={{
                  backgroundColor: bannerBg,
                  borderColor: dividerCol,
                }}
              >
                <IslamicStarEmblem size={32} accent={markerCol} variant="ornament" />

                <div className="text-center min-w-0 flex-1">
                  <h2
                    className="font-quran text-xl sm:text-2xl font-bold truncate"
                    style={{ color: theme.isGolden ? markerCol : textCol }}
                  >
                    سورة {segment.surahName}
                  </h2>
                  {surahMeta && (
                    <p
                      className="text-xs font-medium mt-0.5 tabular-nums"
                      style={{ color: mutedCol }}
                    >
                      {getSurahTypeLabel(surahMeta.revelationType)} ·{' '}
                      {toArabicDigits(surahMeta.numberOfAyahs)} آية
                    </p>
                  )}
                </div>

                <IslamicStarEmblem size={32} accent={markerCol} variant="ornament" />
              </div>
            ) : (
              <div
                className="flex items-center justify-between pb-3 mb-4 border-b text-xs font-bold"
                style={{ borderColor: dividerCol, color: mutedCol }}
              >
                <span className="font-quran text-base" style={{ color: markerCol }}>
                  سورة {segment.surahName}
                </span>
                <span className="tabular-nums">
                  الآيات {toArabicDigits(segment.verses[0]?.numberInSurah ?? 1)} –{' '}
                  {toArabicDigits(
                    segment.verses[segment.verses.length - 1]?.numberInSurah ?? 1
                  )}
                </span>
              </div>
            )}

            {showBismillah && (
              <div
                className="text-center pb-4 mb-5 border-b"
                style={{ borderColor: dividerCol }}
              >
                <p
                  className="font-quran text-2xl sm:text-[26px] font-bold"
                  style={{ color: markerCol }}
                >
                  بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                </p>
              </div>
            )}

            {displayMode === 'mushaf' ? (
              <div
                className={`font-quran leading-[2.35] ${
                  isShortCompleteSurah
                    ? 'text-center'
                    : 'text-justify [text-align-last:center]'
                }`}
                style={{
                  fontSize: `${fontSize}px`,
                  color: textCol,
                }}
                dir="rtl"
              >
                {segment.verses.map((verse) => {
                  const vSurah = verse.surahNumber || segSurah;
                  const isSelected =
                    selectedAyah === verse.numberInSurah &&
                    (selectedSurah === undefined || selectedSurah === vSurah);
                  const bookmarked =
                    isBookmarked?.(vSurah, verse.numberInSurah) ?? false;

                  return (
                    <span
                      key={`${vSurah}-${verse.numberInSurah}`}
                      data-ayah={`${vSurah}-${verse.numberInSurah}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelectAyah?.(verse.numberInSurah, vSurah)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectAyah?.(verse.numberInSurah, vSurah);
                        }
                      }}
                      className="inline transition-colors rounded-lg px-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                      style={{
                        backgroundColor: isSelected
                          ? selectedBg
                          : bookmarked
                            ? 'rgba(212, 168, 83, 0.12)'
                            : 'transparent',
                      }}
                    >
                      {verse.arabicText}
                      {'\u00A0'}
                      <span
                        dir="rtl"
                        className="inline whitespace-nowrap font-bold select-none"
                        style={{
                          color: markerCol,
                          fontSize: `${Math.max(16, Math.round(fontSize * 0.85))}px`,
                        }}
                      >
                        ﴿{toArabicDigits(verse.numberInSurah)}﴾
                        {bookmarked && (
                          <Bookmark
                            size={12}
                            fill={markerCol}
                            color={markerCol}
                            className="inline-block mr-0.5 align-middle"
                          />
                        )}
                      </span>{' '}
                    </span>
                  );
                })}
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: dividerCol }}>
                {segment.verses.map((verse) => {
                  const vSurah = verse.surahNumber || segSurah;
                  const verseKey = `${vSurah}-${verse.numberInSurah}`;
                  const isSelected =
                    selectedAyah === verse.numberInSurah &&
                    (selectedSurah === undefined || selectedSurah === vSurah);
                  const bookmarked =
                    isBookmarked?.(vSurah, verse.numberInSurah) ?? false;
                  const tafsirText = tafsirMap?.[verseKey];
                  const isCopied = copiedAyahKey === verseKey;

                  return (
                    <article
                      key={verseKey}
                      data-ayah={verseKey}
                      onClick={() => onSelectAyah?.(verse.numberInSurah, vSurah)}
                      className="py-5 first:pt-2 last:pb-2 transition-colors rounded-xl px-2 cursor-pointer"
                      style={{
                        borderColor: dividerCol,
                        backgroundColor: isSelected ? selectedBg : 'transparent',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span
                          className="text-xs font-extrabold tabular-nums"
                          style={{ color: markerCol }}
                        >
                          الآية {toArabicDigits(verse.numberInSurah)}
                        </span>

                        <div className="flex items-center gap-1">
                          {onCopyVerse && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onCopyVerse(verse);
                              }}
                              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-black/5 active:scale-90 transition-all cursor-pointer"
                              style={{ color: isCopied ? markerCol : mutedCol }}
                              aria-label="نسخ الآية"
                              title="نسخ الآية"
                            >
                              {isCopied ? (
                                <Check size={17} strokeWidth={2.3} />
                              ) : (
                                <Copy size={17} strokeWidth={2.1} />
                              )}
                            </button>
                          )}

                          {onToggleBookmark && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleBookmark(verse);
                              }}
                              className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center hover:bg-black/5 active:scale-90 transition-all cursor-pointer"
                              style={{ color: bookmarked ? markerCol : mutedCol }}
                              aria-label={
                                bookmarked ? 'إزالة العلامة' : 'حفظ علامة مرجعية'
                              }
                              title={
                                bookmarked ? 'إزالة العلامة' : 'حفظ علامة مرجعية'
                              }
                            >
                              <Bookmark
                                size={17}
                                strokeWidth={2.1}
                                fill={bookmarked ? markerCol : 'none'}
                              />
                            </button>
                          )}
                        </div>
                      </div>

                      <p
                        className="font-quran leading-[2.2] mb-3"
                        style={{ fontSize: `${fontSize}px`, color: textCol }}
                        dir="rtl"
                      >
                        {verse.arabicText}
                        {'\u00A0'}
                        <span
                          dir="rtl"
                          className="whitespace-nowrap"
                          style={{ color: markerCol }}
                        >
                          ﴿{toArabicDigits(verse.numberInSurah)}﴾
                        </span>
                      </p>

                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: mutedCol }}
                      >
                        {tafsirLoading && !tafsirText
                          ? 'جاري تحميل التفسير الميسّر...'
                          : tafsirText ||
                            'التفسير الميسّر غير متاح لهذه الآية حالياً.'}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
