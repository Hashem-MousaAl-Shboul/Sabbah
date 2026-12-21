import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { useRouter } from 'expo-router';
import { BookOpen, Clock, Headphones } from 'lucide-react-native';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useRecitationStats } from '@/hooks/useRecitationStats';
import {
  buildRecitationSeries,
  formatListeningDuration,
  summarizeRecitationSeries,
} from '@/utils/recitationStats';

type RangeDays = 7 | 14 | 30;
const RANGE_OPTIONS: readonly RangeDays[] = [7, 14, 30];

const CHART_HEIGHT = 152;
const PAD_TOP = 14;
const PAD_BOTTOM = 24;
const PAD_LEFT = 28;
const PAD_RIGHT = 32;

export function RecitationProgressChart() {
  const theme = useTheme();
  const router = useRouter();
  const { currentLanguage } = useLanguageStore();
  const records = useRecitationStats();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';

  const [range, setRange] = useState<RangeDays>(7);
  const [showVerses, setShowVerses] = useState(true);
  const [showListening, setShowListening] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [chartWidth, setChartWidth] = useState(280);

  const series = useMemo(
    () => buildRecitationSeries(range, records, isArabic),
    [range, records, isArabic]
  );
  const summary = useMemo(() => summarizeRecitationSeries(series), [series]);
  const hasAnyDataInRange =
    summary.totalVerses > 0 || summary.totalListeningSeconds > 0;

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
  const gridColor = theme.isDarkLike
    ? 'rgba(255,255,255,0.09)'
    : 'rgba(27,67,50,0.09)';

  const plotW = Math.max(120, chartWidth - PAD_LEFT - PAD_RIGHT);
  const plotH = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

  const maxVerses = Math.max(...series.map((p) => p.versesRead), 5);
  const maxMinRaw = Math.max(...series.map((p) => p.listeningMinutes), 0);
  const maxMinutes = maxMinRaw <= 1 ? 1 : maxMinRaw <= 5 ? Math.ceil(maxMinRaw) : Math.ceil(maxMinRaw / 5) * 5;

  const stepX = plotW / Math.max(1, series.length);
  const barW = Math.max(4, Math.min(18, stepX * 0.56));

  const linePoints = useMemo(() => {
    return series.map((p, idx) => {
      const cx = PAD_LEFT + stepX * idx + stepX / 2;
      const ratio = Math.min(1, p.listeningMinutes / Math.max(0.001, maxMinutes));
      const cy = PAD_TOP + plotH * (1 - ratio);
      return { x: cx, y: cy };
    });
  }, [series, stepX, plotH, maxMinutes]);

  const linePath = useMemo(() => {
    if (linePoints.length === 0) return '';
    return linePoints
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }, [linePoints]);

  const areaPath = useMemo(() => {
    if (linePoints.length === 0) return '';
    const baseY = PAD_TOP + plotH;
    const first = linePoints[0];
    const last = linePoints[linePoints.length - 1];
    return `${linePath} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`;
  }, [linePath, linePoints, plotH]);

  const selectedPoint =
    selectedIdx !== null && selectedIdx >= 0 && selectedIdx < series.length
      ? series[selectedIdx]
      : null;

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 100 && Math.abs(w - chartWidth) > 2) {
      setChartWidth(w);
    }
  };

  const labelStep = range === 7 ? 1 : range === 14 ? 2 : 6;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.titleRow}>
            <BookOpen size={13} color={versesColor} />
            <Text style={[styles.title, { color: theme.text }]}>
              {isArabic ? 'تقدم التلاوة والاستماع' : 'Recitation Progress'}
            </Text>
          </View>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {isArabic
              ? `الآيات · وقت الاستماع · آخر ${range} أيام`
              : `Verses · Listening · Last ${range} days`}
          </Text>
        </View>

        <View
          style={[
            styles.segmentWrap,
            { backgroundColor: theme.cardElevated, borderColor: theme.border },
          ]}
        >
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt;
            return (
              <Pressable
                key={opt}
                onPress={() => {
                  setRange(opt);
                  setSelectedIdx(null);
                }}
                style={[
                  styles.segmentBtn,
                  active && { backgroundColor: theme.buttonBg },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? theme.buttonText : theme.textSecondary },
                  ]}
                >
                  {isArabic ? `${opt}ي` : `${opt}D`}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Legend Toggles */}
      <View style={styles.legendRow}>
        <Pressable
          onPress={() => {
            if (showVerses && !showListening) return;
            setShowVerses((v) => !v);
          }}
          style={[styles.legendItem, { opacity: showVerses ? 1 : 0.4 }]}
        >
          <View style={[styles.swatchBar, { backgroundColor: versesColor }]} />
          <Text style={[styles.legendText, { color: theme.text }]}>
            {isArabic ? 'الآيات' : 'Verses'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            if (showListening && !showVerses) return;
            setShowListening((v) => !v);
          }}
          style={[styles.legendItem, { opacity: showListening ? 1 : 0.4 }]}
        >
          <View style={[styles.swatchLine, { backgroundColor: listeningColor }]} />
          <Text style={[styles.legendText, { color: theme.text }]}>
            {isArabic ? 'الاستماع (د)' : 'Listening (m)'}
          </Text>
        </Pressable>

        <Text style={[styles.activeDays, { color: theme.textSecondary }]}>
          {isArabic
            ? `${summary.activeDays}/${range} نشط`
            : `${summary.activeDays}/${range} active`}
        </Text>
      </View>

      {!hasAnyDataInRange ? (
        <View
          style={[
            styles.emptyBox,
            { borderColor: theme.border },
          ]}
        >
          <View style={styles.emptyIcons}>
            <BookOpen size={17} color={versesColor} />
            <Headphones size={16} color={listeningColor} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            {isArabic
              ? 'ابدأ القراءة أو الاستماع لتتبع تقدمك'
              : 'Read or listen to track your progress'}
          </Text>
          <Pressable
            onPress={() => router.push('/(tabs)/quran')}
            style={[styles.emptyBtn, { backgroundColor: theme.buttonBg }]}
          >
            <Text style={[styles.emptyBtnText, { color: theme.buttonText }]}>
              {isArabic ? 'افتح القرآن' : 'Open Quran'}
            </Text>
          </Pressable>
        </View>
      ) : (
        <View onLayout={handleLayout}>
          <Svg width={chartWidth} height={CHART_HEIGHT}>
            <Defs>
              <LinearGradient id="rnReciteArea" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={listeningColor} stopOpacity="0.28" />
                <Stop offset="1" stopColor={listeningColor} stopOpacity="0.02" />
              </LinearGradient>
            </Defs>

            {/* Horizontal grid lines */}
            {[0, 0.5, 1].map((frac) => {
              const y = PAD_TOP + plotH * frac;
              return (
                <Line
                  key={frac}
                  x1={PAD_LEFT}
                  x2={PAD_LEFT + plotW}
                  y1={y}
                  y2={y}
                  stroke={gridColor}
                  strokeWidth={1}
                  strokeDasharray="3,3"
                />
              );
            })}

            {/* Left Y-axis bounds (Verses) */}
            {showVerses && (
              <>
                <SvgText
                  x={PAD_LEFT - 5}
                  y={PAD_TOP + 4}
                  fontSize={8.5}
                  fontWeight="700"
                  fill={versesColor}
                  textAnchor="end"
                >
                  {maxVerses}
                </SvgText>
                <SvgText
                  x={PAD_LEFT - 5}
                  y={PAD_TOP + plotH + 3}
                  fontSize={8.5}
                  fontWeight="700"
                  fill={versesColor}
                  textAnchor="end"
                >
                  0
                </SvgText>
              </>
            )}

            {/* Right Y-axis bounds (Minutes) */}
            {showListening && (
              <>
                <SvgText
                  x={PAD_LEFT + plotW + 5}
                  y={PAD_TOP + 4}
                  fontSize={8.5}
                  fontWeight="700"
                  fill={listeningColor}
                  textAnchor="start"
                >
                  {`${maxMinutes}${isArabic ? 'د' : 'm'}`}
                </SvgText>
                <SvgText
                  x={PAD_LEFT + plotW + 5}
                  y={PAD_TOP + plotH + 3}
                  fontSize={8.5}
                  fontWeight="700"
                  fill={listeningColor}
                  textAnchor="start"
                >
                  0
                </SvgText>
              </>
            )}

            {/* Bars for Verses Read */}
            {showVerses &&
              series.map((p, idx) => {
                if (p.versesRead <= 0) return null;
                const h = Math.max(3, (p.versesRead / maxVerses) * plotH);
                const x = PAD_LEFT + stepX * idx + (stepX - barW) / 2;
                const y = PAD_TOP + plotH - h;
                return (
                  <Rect
                    key={p.date}
                    x={x}
                    y={y}
                    width={barW}
                    height={h}
                    rx={Math.min(4, barW / 2)}
                    fill={versesColor}
                    opacity={selectedIdx === null || selectedIdx === idx ? 0.9 : 0.4}
                    onPress={() => setSelectedIdx(selectedIdx === idx ? null : idx)}
                  />
                );
              })}

            {/* Area + Line for Listening Time */}
            {showListening && areaPath ? (
              <Path d={areaPath} fill="url(#rnReciteArea)" />
            ) : null}
            {showListening && linePath ? (
              <Path
                d={linePath}
                stroke={listeningColor}
                strokeWidth={2}
                fill="none"
              />
            ) : null}
            {showListening &&
              range <= 14 &&
              linePoints.map((pt, idx) => (
                <Circle
                  key={series[idx].date}
                  cx={pt.x}
                  cy={pt.y}
                  r={selectedIdx === idx ? 4.5 : 2.6}
                  fill={selectedIdx === idx ? listeningColor : theme.card}
                  stroke={listeningColor}
                  strokeWidth={1.6}
                  onPress={() => setSelectedIdx(selectedIdx === idx ? null : idx)}
                />
              ))}

            {/* X-axis Labels */}
            {series.map((p, idx) => {
              if (idx % labelStep !== 0 && idx !== series.length - 1) return null;
              const cx = PAD_LEFT + stepX * idx + stepX / 2;
              return (
                <SvgText
                  key={`lbl-${p.date}`}
                  x={cx}
                  y={CHART_HEIGHT - 6}
                  fontSize={8}
                  fontWeight="700"
                  fill={theme.textSecondary}
                  textAnchor="middle"
                >
                  {p.label}
                </SvgText>
              );
            })}
          </Svg>

          {selectedPoint && (
            <View
              style={[
                styles.tooltipRow,
                { backgroundColor: theme.cardElevated, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.tooltipDate, { color: theme.text }]}>
                {selectedPoint.date}
              </Text>
              <Text style={[styles.tooltipMetric, { color: versesColor }]}>
                {selectedPoint.versesRead} {isArabic ? 'آية' : 'verses'}
              </Text>
              <Text style={[styles.tooltipMetric, { color: listeningColor }]}>
                {formatListeningDuration(selectedPoint.listeningSeconds, isArabic)}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Summary Strip */}
      <View style={[styles.summaryRow, { borderTopColor: theme.border }]}>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryVal, { color: versesColor }]}>
            {summary.totalVerses}
          </Text>
          <Text style={[styles.summaryLbl, { color: theme.textSecondary }]}>
            {isArabic ? 'الآيات' : 'Verses'}
          </Text>
        </View>

        <View style={styles.summaryItem}>
          <Text style={[styles.summaryVal, { color: listeningColor }]}>
            {formatListeningDuration(summary.totalListeningSeconds, isArabic)}
          </Text>
          <View style={styles.summaryLblRow}>
            <Clock size={9} color={theme.textSecondary} />
            <Text style={[styles.summaryLbl, { color: theme.textSecondary }]}>
              {isArabic ? 'الاستماع' : 'Listened'}
            </Text>
          </View>
        </View>

        <View style={styles.summaryItem}>
          <Text style={[styles.summaryVal, { color: theme.text }]}>
            {summary.avgVersesPerDay}
          </Text>
          <Text style={[styles.summaryLbl, { color: theme.textSecondary }]}>
            {isArabic ? 'المعدل/يوم' : 'Avg/Day'}
          </Text>
        </View>

        <View style={styles.summaryItem}>
          <Text style={[styles.summaryVal, { color: theme.accent }]}>
            {summary.peakVersesDay
              ? summary.peakVersesDay.versesRead
              : summary.peakListeningDay
                ? formatListeningDuration(summary.peakListeningDay.listeningSeconds, isArabic)
                : 0}
          </Text>
          <Text style={[styles.summaryLbl, { color: theme.textSecondary }]}>
            {isArabic ? 'الأعلى' : 'Peak'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 10, borderRadius: 13, borderWidth: 1, gap: 6 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  title: { fontSize: 11.5, fontWeight: '800' },
  subtitle: { fontSize: 9.5, marginTop: 1 },
  segmentWrap: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 8,
    padding: 2,
  },
  segmentBtn: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  segmentText: { fontSize: 9.5, fontWeight: '800' },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  swatchBar: { width: 8, height: 8, borderRadius: 2 },
  swatchLine: { width: 10, height: 2.5, borderRadius: 2 },
  legendText: { fontSize: 9.5, fontWeight: '700' },
  activeDays: { fontSize: 9.5, fontWeight: '600', marginLeft: 'auto' },
  emptyBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 11,
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 6,
  },
  emptyIcons: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 11, fontWeight: '800', textAlign: 'center' },
  emptyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 2,
  },
  emptyBtnText: { fontSize: 10.5, fontWeight: '800' },
  tooltipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 2,
  },
  tooltipDate: { fontSize: 9.5, fontWeight: '800' },
  tooltipMetric: { fontSize: 9.5, fontWeight: '800' },
  summaryRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    marginTop: 2,
    justifyContent: 'space-between',
  },
  summaryItem: { flex: 1, alignItems: 'center', gap: 1 },
  summaryVal: { fontSize: 12.5, fontWeight: '900' },
  summaryLblRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  summaryLbl: { fontSize: 9, fontWeight: '700' },
});
