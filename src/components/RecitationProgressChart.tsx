import { useMemo, useState } from 'react';
import { BookOpen, Clock, Headphones, Sparkles } from 'lucide-react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useRecitationStats } from '@/hooks/useRecitationStats';
import { useScreenRouter } from '@/hooks/useScreenRouter';
import {
  buildRecitationSeries,
  formatListeningDuration,
  summarizeRecitationSeries,
  type RecitationChartPoint,
} from '@/utils/recitationStats';

type RangeDays = 7 | 14 | 30;
const RANGE_OPTIONS: readonly RangeDays[] = [7, 14, 30];

export function RecitationProgressChart() {
  const theme = useTheme();
  const { currentLanguage } = useLanguageStore();
  const { settings } = useTasbihStore();
  const { navigateTo } = useScreenRouter();
  const records = useRecitationStats();

  const [range, setRange] = useState<RangeDays>(7);
  const [showVerses, setShowVerses] = useState(true);
  const [showListening, setShowListening] = useState(true);

  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const dateLocale =
    currentLanguage === 'ar'
      ? 'ar-SA'
      : currentLanguage === 'ur'
        ? 'ur-PK'
        : currentLanguage === 'fr'
          ? 'fr-FR'
          : 'en-US';

  const series = useMemo(
    () => buildRecitationSeries(range, dateLocale, records),
    [range, dateLocale, records]
  );

  const summary = useMemo(() => summarizeRecitationSeries(series), [series]);
  const hasAnyDataInRange =
    summary.totalVerses > 0 || summary.totalListeningSeconds > 0;
  const hasAnyAllTimeData = records.some(
    (r) => r.versesRead > 0 || r.listeningSeconds > 0
  );

  // Distinct high-contrast dual series palette across Light / Dark / Golden themes
  const versesColor = theme.isGolden
    ? '#F5C451'
    : theme.isDarkLike
      ? '#4CC39A'
      : '#2D8B6F';
  const listeningColor = theme.isGolden
    ? '#60A5FA'
    : theme.isDarkLike
      ? '#E0B866'
      : '#B97E1A';
  const gridStrokeColor = theme.isDarkLike
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(27, 67, 50, 0.09)';

  const maxListeningMin = useMemo(() => {
    const maxVal = Math.max(...series.map((p) => p.listeningMinutes), 0);
    if (maxVal <= 1) return 1;
    if (maxVal <= 5) return Math.ceil(maxVal);
    return Math.ceil(maxVal / 5) * 5;
  }, [series]);

  const handleToggleVerses = () => {
    if (showVerses && !showListening) return;
    setShowVerses((prev) => !prev);
  };

  const handleToggleListening = () => {
    if (showListening && !showVerses) return;
    setShowListening((prev) => !prev);
  };

  const xAxisInterval = range === 7 ? 0 : range === 14 ? 1 : 4;
  const barSize = range === 7 ? 28 : range === 14 ? 16 : 9;

  return (
    <section
      className="rounded-[18px] border p-3.5 sm:p-4 surface-card"
      style={{
        backgroundColor: theme.card,
        borderColor: theme.border,
        color: theme.text,
      }}
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 mb-3">
        <div className="min-w-0">
          <h3 className="text-xs sm:text-sm font-extrabold flex items-center gap-1.5">
            <BookOpen size={16} style={{ color: versesColor }} />
            <span>
              {isArabic ? 'تقدم التلاوة والاستماع' : 'Recitation Progress'}
            </span>
          </h3>
          <p
            className="text-[11px] mt-0.5 tabular-nums flex items-center gap-1.5 flex-wrap"
            style={{ color: theme.textSecondary }}
          >
            <span>
              {isArabic ? 'الآيات المقروءة يومياً' : 'Daily verses read'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {isArabic ? 'مدة الاستماع' : 'Listening time'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {isArabic ? `آخر ${range} أيام` : `Last ${range} days`}
            </span>
          </p>
        </div>

        {/* Segmented Range Selector */}
        <div
          className="inline-flex items-center p-0.5 rounded-xl border self-start shrink-0"
          style={{
            backgroundColor: theme.cardElevated,
            borderColor: theme.border,
          }}
          role="group"
          aria-label={isArabic ? 'الفترة الزمنية' : 'Time range'}
        >
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setRange(opt)}
                className="min-h-[30px] px-2.5 rounded-[9px] text-[11px] font-extrabold cursor-pointer transition-colors tabular-nums whitespace-nowrap"
                style={
                  active
                    ? {
                        backgroundColor: theme.buttonBg,
                        color: theme.buttonText,
                      }
                    : { color: theme.textSecondary }
                }
              >
                {isArabic ? `${opt} ي` : `${opt}D`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Series Filter Legend & Active Days */}
      <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={handleToggleVerses}
            aria-pressed={showVerses}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer transition-opacity"
            style={{
              opacity: showVerses ? 1 : 0.42,
              color: theme.text,
            }}
          >
            <span
              className="w-2.5 h-2.5 rounded-[3px] shrink-0"
              style={{ backgroundColor: versesColor }}
            />
            <span>{isArabic ? 'الآيات المقروءة' : 'Verses read'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleListening}
            aria-pressed={showListening}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer transition-opacity"
            style={{
              opacity: showListening ? 1 : 0.42,
              color: theme.text,
            }}
          >
            <span
              className="w-3 h-0.5 rounded-full shrink-0"
              style={{ backgroundColor: listeningColor }}
            />
            <span>{isArabic ? 'وقت الاستماع (دقائق)' : 'Listening time (min)'}</span>
          </button>
        </div>

        <span
          className="text-[11px] font-semibold tabular-nums"
          style={{ color: theme.textSecondary }}
        >
          {isArabic
            ? `${summary.activeDays} من ${range} أيام نشطة`
            : `${summary.activeDays} of ${range} active days`}
        </span>
      </div>

      {/* Chart Area or Clean Empty State */}
      {!hasAnyDataInRange ? (
        <div
          className="rounded-2xl border border-dashed py-10 px-4 flex flex-col items-center justify-center text-center gap-2.5"
          style={{
            borderColor: theme.border,
            backgroundColor: theme.isDarkLike
              ? 'rgba(255,255,255,0.02)'
              : 'rgba(27,67,50,0.025)',
          }}
        >
          <div className="flex items-center gap-2" style={{ color: versesColor }}>
            <BookOpen size={20} strokeWidth={2} />
            <Headphones size={19} strokeWidth={2} style={{ color: listeningColor }} />
          </div>
          <div className="max-w-sm space-y-1">
            <p className="text-xs sm:text-sm font-extrabold">
              {hasAnyAllTimeData
                ? isArabic
                  ? `لا توجد تلاوة مسجلة في آخر ${range} أيام`
                  : `No recitation recorded in the last ${range} days`
                : isArabic
                  ? 'ابدأ القراءة أو الاستماع لعرض تقدمك اليومي'
                  : 'Start reading or listening to track your progress'}
            </p>
            <p className="text-[11px] leading-relaxed" style={{ color: theme.textSecondary }}>
              {isArabic
                ? 'تُسجَّل الآيات المقروءة ودقائق الاستماع تلقائياً وبشكل يومي عند استخدام قارئ القرآن الكريم.'
                : 'Verses read and listening minutes are recorded automatically as you read or listen in the Quran reader.'}
            </p>
          </div>
          <div className="flex items-center gap-2 mt-1 flex-wrap justify-center">
            <button
              type="button"
              onClick={() => navigateTo('quran', { type: 'tabs' })}
              className="min-h-[38px] px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: theme.buttonBg,
                color: theme.buttonText,
              }}
            >
              {isArabic ? 'افتح القرآن الكريم' : 'Open Quran'}
            </button>
            {hasAnyAllTimeData && range < 30 && (
              <button
                type="button"
                onClick={() => setRange(30)}
                className="min-h-[38px] px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-opacity hover:opacity-85"
                style={{
                  backgroundColor: theme.cardElevated,
                  borderColor: theme.border,
                  color: theme.text,
                }}
              >
                {isArabic ? 'عرض 30 يوماً' : 'View 30D'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div dir="ltr" className="w-full h-56 sm:h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={series}
              margin={{ top: 12, right: showListening ? 6 : 12, left: showVerses ? -8 : 4, bottom: 2 }}
            >
              <defs>
                <linearGradient id="recitationVersesFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={versesColor} stopOpacity={0.92} />
                  <stop offset="100%" stopColor={versesColor} stopOpacity={0.45} />
                </linearGradient>
                <linearGradient id="recitationListeningFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={listeningColor} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={listeningColor} stopOpacity={0.02} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={gridStrokeColor}
              />

              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                interval={xAxisInterval}
                tick={{
                  fill: theme.textSecondary,
                  fontSize: 10.5,
                  fontWeight: 700,
                }}
                dy={6}
              />

              {showVerses && (
                <YAxis
                  yAxisId="verses"
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  width={36}
                  tick={{
                    fill: versesColor,
                    fontSize: 10.5,
                    fontWeight: 700,
                  }}
                />
              )}

              {showListening && (
                <YAxis
                  yAxisId="minutes"
                  orientation={showVerses ? 'right' : 'left'}
                  domain={[0, maxListeningMin]}
                  axisLine={false}
                  tickLine={false}
                  width={42}
                  tickFormatter={(v: number) => `${v}${isArabic ? 'د' : 'm'}`}
                  tick={{
                    fill: listeningColor,
                    fontSize: 10.5,
                    fontWeight: 700,
                  }}
                />
              )}

              <Tooltip
                cursor={{
                  fill: theme.isDarkLike
                    ? 'rgba(255, 255, 255, 0.04)'
                    : 'rgba(27, 67, 50, 0.05)',
                }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const point = payload[0].payload as RecitationChartPoint;
                  return (
                    <div
                      dir={isArabic ? 'rtl' : 'ltr'}
                      className="rounded-xl border px-3 py-2.5 shadow-xl text-xs space-y-1.5 min-w-[168px]"
                      style={{
                        backgroundColor: theme.cardElevated,
                        borderColor: theme.border,
                        color: theme.text,
                      }}
                    >
                      <p className="font-extrabold border-b pb-1" style={{ borderColor: theme.border }}>
                        {point.fullDateLabel}
                      </p>

                      {showVerses && (
                        <div className="flex items-center justify-between gap-4">
                          <span className="inline-flex items-center gap-1.5" style={{ color: theme.textSecondary }}>
                            <span
                              className="w-2 h-2 rounded-[2px]"
                              style={{ backgroundColor: versesColor }}
                            />
                            {isArabic ? 'الآيات' : 'Verses'}
                          </span>
                          <span className="font-extrabold tabular-nums" style={{ color: versesColor }}>
                            {point.versesRead.toLocaleString('en-US')}
                          </span>
                        </div>
                      )}

                      {showListening && (
                        <div className="flex items-center justify-between gap-4">
                          <span className="inline-flex items-center gap-1.5" style={{ color: theme.textSecondary }}>
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: listeningColor }}
                            />
                            {isArabic ? 'الاستماع' : 'Listening'}
                          </span>
                          <span className="font-extrabold tabular-nums" style={{ color: listeningColor }}>
                            {formatListeningDuration(point.listeningSeconds, isArabic)}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                }}
              />

              {showVerses && (
                <Bar
                  yAxisId="verses"
                  dataKey="versesRead"
                  fill="url(#recitationVersesFill)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={barSize}
                  isAnimationActive={settings.animationsEnabled}
                />
              )}

              {showListening && (
                <Area
                  yAxisId="minutes"
                  type="monotone"
                  dataKey="listeningMinutes"
                  stroke={listeningColor}
                  strokeWidth={2.4}
                  fill="url(#recitationListeningFill)"
                  dot={
                    range <= 14
                      ? {
                          r: range === 7 ? 3.8 : 2.8,
                          fill: theme.card,
                          stroke: listeningColor,
                          strokeWidth: 2,
                        }
                      : false
                  }
                  activeDot={{
                    r: 5.5,
                    fill: listeningColor,
                    stroke: theme.card,
                    strokeWidth: 2,
                  }}
                  isAnimationActive={settings.animationsEnabled}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* 4-Column Summary Strip separated by hairline divider */}
      <div
        className="mt-4 pt-3.5 border-t grid grid-cols-2 sm:grid-cols-4 gap-3 text-center"
        style={{ borderColor: theme.border }}
      >
        <div>
          <p className="text-base font-extrabold tabular-nums" style={{ color: versesColor }}>
            {summary.totalVerses.toLocaleString('en-US')}
          </p>
          <p
            className="text-[11px] font-semibold mt-0.5 flex items-center justify-center gap-1"
            style={{ color: theme.textSecondary }}
          >
            <BookOpen size={11} />
            <span>{isArabic ? 'إجمالي الآيات' : 'Verses Read'}</span>
          </p>
        </div>

        <div>
          <p className="text-base font-extrabold tabular-nums" style={{ color: listeningColor }}>
            {formatListeningDuration(summary.totalListeningSeconds, isArabic)}
          </p>
          <p
            className="text-[11px] font-semibold mt-0.5 flex items-center justify-center gap-1"
            style={{ color: theme.textSecondary }}
          >
            <Clock size={11} />
            <span>{isArabic ? 'إجمالي الاستماع' : 'Listening Time'}</span>
          </p>
        </div>

        <div>
          <p className="text-base font-extrabold tabular-nums">
            {summary.avgVersesPerDay.toLocaleString('en-US')}
            <span className="text-[11px] font-semibold opacity-65 ms-1">
              · {formatListeningDuration(summary.avgListeningSecondsPerDay, isArabic)}
            </span>
          </p>
          <p className="text-[11px] font-semibold mt-0.5" style={{ color: theme.textSecondary }}>
            {isArabic ? 'المتوسط اليومي' : 'Daily Average'}
          </p>
        </div>

        <div>
          <p className="text-base font-extrabold tabular-nums" style={{ color: theme.accent }}>
            {summary.peakVersesDay
              ? summary.peakVersesDay.versesRead.toLocaleString('en-US')
              : summary.peakListeningDay
                ? formatListeningDuration(summary.peakListeningDay.listeningSeconds, isArabic)
                : '0'}
          </p>
          <p
            className="text-[11px] font-semibold mt-0.5 flex items-center justify-center gap-1 truncate"
            style={{ color: theme.textSecondary }}
          >
            <Sparkles size={11} />
            <span>
              {summary.peakVersesDay
                ? isArabic
                  ? `الذروة (${summary.peakVersesDay.label})`
                  : `Peak (${summary.peakVersesDay.label})`
                : summary.peakListeningDay
                  ? isArabic
                    ? `ذروة الاستماع (${summary.peakListeningDay.label})`
                    : `Peak (${summary.peakListeningDay.label})`
                  : isArabic
                    ? 'أعلى يوم'
                    : 'Peak Day'}
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
