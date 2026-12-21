import React, { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { Minus, RotateCcw, Vibrate, VibrateOff } from 'lucide-react-native';

const MALE_DHIKR_IMAGE = require('../../assets/images/male_dhikr.png');
import { useTheme } from '@/theme/useTheme';
import type { TasbihCharacterId } from '@/constants/tasbihCharacters';
import type { Dhikr } from '@/types';

interface TasbihSceneCanvasProps {
  dhikr: Dhikr;
  onTap: () => void;
  onSelectTargetCount?: (targetCount: number) => void;
  showTransliteration: boolean;
  showTranslation: boolean;
  isArabic: boolean;
  characterId?: TasbihCharacterId;
  vibrationEnabled?: boolean;
  onToggleVibration?: () => void;
  onDecrement?: () => void;
  onReset?: () => void;
}

const TARGET_PRESETS = [33, 99, 100] as const;

interface PebbleSlot {
  cx: number;
  cy: number;
  r: number;
}

// Upper-left diagonal coral-peach pearl strand matching the exact screenshot (8 glossy beads)
const ROSARY_BEADS = Array.from({ length: 8 }, (_, i) => {
  const t = 0.045 + (i / 8) * 0.855;
  const inv = 1 - t;
  return {
    x: inv * inv * -10 + 2 * inv * t * 94 + t * t * 184,
    y: inv * inv * 12 + 2 * inv * t * 38 + t * t * 52,
    r: 10.6,
  };
});

const GROUND_TICKS = Array.from({ length: 19 }, (_, i) => 16 + i * 22);

const NIGHT_STARS = [
  { x: 46, y: 24, r: 1.3 },
  { x: 112, y: 50, r: 1.1 },
  { x: 170, y: 20, r: 1.2 },
  { x: 256, y: 34, r: 1.0 },
  { x: 312, y: 22, r: 1.4 },
  { x: 368, y: 42, r: 1.2 },
] as const;

function buildDynamicBowlPebbles(total: number): PebbleSlot[] {
  const count = Math.max(1, Math.min(100, Math.round(total)));
  const rows =
    count === 100
      ? [15, 14, 13, 13, 12, 10, 9, 8, 6]
      : (() => {
          const cap0 = Math.min(15, Math.max(4, Math.ceil(Math.sqrt(count * 2.25))));
          const arr: number[] = [];
          let assigned = 0;
          let rowIdx = 0;
          while (assigned < count) {
            const take = Math.min(Math.max(1, Math.round(cap0 - rowIdx * 1.15)), count - assigned);
            arr.push(take);
            assigned += take;
            rowIdx += 1;
          }
          return arr;
        })();

  const r = count <= 35 ? 6.6 : count <= 65 ? 5.9 : 5.35;
  const dx = r * 1.88;
  const dy = r * 1.56;
  const baseY = 112;
  const centerX = 204;

  const slots: PebbleSlot[] = [];
  rows.forEach((rowCount, rIdx) => {
    const y = baseY - rIdx * dy;
    const rowWidth = (rowCount - 1) * dx;
    const startX = centerX - rowWidth / 2;
    for (let i = 0; i < rowCount; i++) {
      const jitterX = (((i * 7 + rIdx * 13) % 5) - 2) * 0.25;
      const jitterY = (((i * 11 + rIdx * 5) % 3) - 1) * 0.25;
      slots.push({ cx: startX + i * dx + jitterX, cy: y + jitterY, r });
    }
  });

  return slots;
}

function getCategoryLabel(dhikr: Dhikr): string {
  const tr = dhikr.transliteration.toLowerCase();
  if (tr.includes('astaghfir') || dhikr.arabicText.includes('أستغفر')) return 'ISTIGHFAR';
  if (tr.includes('subhan') || dhikr.arabicText.includes('سبحان')) return 'TASBIH';
  if (tr.includes('alhamd') || dhikr.arabicText.includes('الحمد')) return 'TAHMID';
  if (tr.includes('akbar') || dhikr.arabicText.includes('أكبر')) return 'TAKBIR';
  if (tr.includes('ilaha') || dhikr.arabicText.includes('إله')) return 'TAHLIL';
  return 'DHIKR';
}

export const TasbihSceneCanvas = memo(function TasbihSceneCanvas({
  dhikr,
  onTap,
  onSelectTargetCount,
  showTransliteration,
  showTranslation,
  isArabic,
  vibrationEnabled = true,
  onToggleVibration,
  onDecrement,
  onReset,
}: TasbihSceneCanvasProps) {
  const theme = useTheme();
  const isGolden = theme.isGolden;
  const isDark = theme.isDarkLike && !isGolden;

  const ringScale = useRef(new Animated.Value(1)).current;
  const strandShift = useRef(new Animated.Value(0)).current;
  const figureDip = useRef(new Animated.Value(0)).current;
  const dropProgress = useRef(new Animated.Value(0)).current;
  const jumpProgress = useRef(new Animated.Value(0)).current;
  const prevCountRef = useRef<number>(dhikr.count);
  const prevIdRef = useRef<string>(dhikr.id);

  const safeTarget = Math.max(1, dhikr.targetCount || 100);
  const ratio = Math.min(1, dhikr.count / safeTarget);
  const isComplete = dhikr.count >= safeTarget;
  const pebbleTotal = safeTarget <= 100 ? safeTarget : 100;

  const pebbleSlots = useMemo(() => buildDynamicBowlPebbles(pebbleTotal), [pebbleTotal]);

  const visibleBlackCount = useMemo(() => {
    if (dhikr.count >= safeTarget) return 0;
    if (safeTarget <= 100) return Math.max(0, safeTarget - dhikr.count);
    return Math.max(1, Math.round(pebbleTotal * (1 - dhikr.count / safeTarget)));
  }, [dhikr.count, safeTarget, pebbleTotal]);

  useEffect(() => {
    if (!isComplete) {
      jumpProgress.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(jumpProgress, {
          toValue: 0.14,
          duration: 120,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(jumpProgress, {
          toValue: 0.44,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(jumpProgress, {
          toValue: 0.78,
          duration: 300,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(jumpProgress, {
          toValue: 1,
          duration: 260,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [isComplete, jumpProgress]);

  useEffect(() => {
    if (prevIdRef.current !== dhikr.id) {
      prevIdRef.current = dhikr.id;
      prevCountRef.current = dhikr.count;
      return;
    }
    const prevCount = prevCountRef.current;
    prevCountRef.current = dhikr.count;
    if (dhikr.count > prevCount) {
      dropProgress.setValue(0);
      Animated.timing(dropProgress, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    }
  }, [dhikr.id, dhikr.count, dropProgress]);

  const palette = useMemo(
    () =>
      isGolden
        ? {
            pillBg: 'rgba(26, 22, 12, 0.68)',
            pillBorder: 'rgba(245, 196, 81, 0.45)',
            pillText: '#E6D39A',
            pillCount: '#FFD166',
            heroInk: '#FFF7DF',
            translitInk: '#F5C451',
            subInk: '#D9C89C',
            accentInk: '#FFD166',
            dividerLine: 'rgba(245, 196, 81, 0.32)',
            moonFill: '#FFE29A',
            moonGlow: '#FFD166',
            moonGlowOpacity: 0.3,
            counterBg: '#1E180B',
            counterOuterBorder: 'rgba(245, 196, 81, 0.65)',
            counterRingTrack: 'rgba(245, 196, 81, 0.2)',
            counterRingFill: '#F5C451',
            counterText: '#FFF7DF',
            counterSubText: '#D4A853',
            copyTitle: '#FFF7DF',
            copySub: '#D6C494',
            mtnFarTop: '#352610',
            mtnFarBot: '#1E1508',
            mtnMidTop: '#4A3516',
            mtnMidBot: '#2A1D0B',
            mtnLight: '#B08334',
            mtnShade: '#140D04',
            duneBack: '#3D2B10',
            duneFront: '#241808',
            groundLine: 'rgba(245, 196, 81, 0.26)',
            groundTick: 'rgba(245, 196, 81, 0.34)',
            figNear: '#F2CC79',
            figFar: '#B38834',
            eyeInk: '#1A1308',
            bowlFill: '#6B4815',
            bowlShade: '#3E280A',
            bowlRim: '#8C6226',
            bowlText: '#FFF4D6',
            beadTop: '#FFE7CF',
            beadMid: '#E3A73E',
            beadBot: '#946718',
            cordStroke: 'rgba(245, 196, 81, 0.56)',
            footerText: 'rgba(255, 244, 214, 0.78)',
            dockBg: 'rgba(20, 16, 8, 0.62)',
            dockBorder: 'rgba(245, 196, 81, 0.28)',
          }
        : isDark
          ? {
              pillBg: 'rgba(18, 25, 42, 0.68)',
              pillBorder: 'rgba(212, 168, 83, 0.42)',
              pillText: '#CBD5E1',
              pillCount: '#F5C451',
              heroInk: '#FFF9F0',
              translitInk: '#F4DFC8',
              subInk: '#B9C3BD',
              accentInk: '#E89B6C',
              dividerLine: 'rgba(212, 168, 83, 0.32)',
              moonFill: '#FBE6BE',
              moonGlow: '#FBE6BE',
              moonGlowOpacity: 0.25,
              counterBg: '#192238',
              counterOuterBorder: 'rgba(212, 168, 83, 0.6)',
              counterRingTrack: 'rgba(212, 168, 83, 0.2)',
              counterRingFill: '#D4A853',
              counterText: '#FFFFFF',
              counterSubText: '#B9C3BD',
              copyTitle: '#FFF7EE',
              copySub: '#CBD5E1',
              mtnFarTop: '#1E2D50',
              mtnFarBot: '#141E36',
              mtnMidTop: '#26385E',
              mtnMidBot: '#18243E',
              mtnLight: '#496394',
              mtnShade: '#0D1426',
              duneBack: '#1F2D4B',
              duneFront: '#141D32',
              groundLine: 'rgba(212, 168, 83, 0.24)',
              groundTick: 'rgba(212, 168, 83, 0.32)',
              figNear: '#F2E5D5',
              figFar: '#A89B8B',
              eyeInk: '#12192A',
              bowlFill: '#7A4630',
              bowlShade: '#422215',
              bowlRim: '#9C5C40',
              bowlText: '#FFF3E4',
              beadTop: '#FCE0CE',
              beadMid: '#E3976B',
              beadBot: '#9B4F28',
              cordStroke: 'rgba(232, 155, 108, 0.56)',
              footerText: 'rgba(255, 249, 240, 0.78)',
              dockBg: 'rgba(15, 23, 42, 0.6)',
              dockBorder: 'rgba(212, 168, 83, 0.24)',
            }
          : {
              pillBg: 'rgba(255, 252, 246, 0.52)',
              pillBorder: 'rgba(92, 50, 28, 0.34)',
              pillText: '#583320',
              pillCount: '#B84A27',
              heroInk: '#28130B',
              translitInk: '#28130B',
              subInk: '#5F3E2C',
              accentInk: '#B84A27',
              dividerLine: 'rgba(130, 82, 50, 0.28)',
              moonFill: '#FFF1CF',
              moonGlow: '#FFF9E4',
              moonGlowOpacity: 0.75,
              counterBg: '#FFFBF4',
              counterOuterBorder: '#5A2F19',
              counterRingTrack: 'rgba(92, 50, 28, 0.14)',
              counterRingFill: '#B84A27',
              counterText: '#28130B',
              counterSubText: '#6E4C3A',
              copyTitle: '#28130B',
              copySub: '#513424',
              mtnFarTop: '#EFBB87',
              mtnFarBot: '#F7D8B4',
              mtnMidTop: '#DC955F',
              mtnMidBot: '#EAAC77',
              mtnLight: '#F9D6AD',
              mtnShade: '#B66A3A',
              duneBack: '#D88A4E',
              duneFront: '#C67339',
              groundLine: 'rgba(90, 42, 18, 0.28)',
              groundTick: 'rgba(90, 42, 18, 0.34)',
              figNear: '#32150A',
              figFar: '#7D563B',
              eyeInk: '#FFF9F0',
              bowlFill: '#85583B',
              bowlShade: '#4E311C',
              bowlRim: '#A8744E',
              bowlText: '#FFF8EE',
              beadTop: '#FFE9D8',
              beadMid: '#F1A67E',
              beadBot: '#CA6D40',
              cordStroke: '#B0754E',
              footerText: 'rgba(255, 250, 242, 0.92)',
              dockBg: 'rgba(255, 248, 236, 0.56)',
              dockBorder: 'rgba(92, 50, 28, 0.2)',
            },
    [isGolden, isDark]
  );

  const categoryLabel = getCategoryLabel(dhikr);

  const translationParts = useMemo(() => {
    const text = dhikr.translation?.trim() || '';
    if (!text) return null;
    const words = text.split(' ');
    if (words.length <= 1) return { prefix: '', highlight: text };
    const highlight = words.pop() ?? '';
    return { prefix: `${words.join(' ')} `, highlight };
  }, [dhikr.translation]);

  const isIstighfar =
    dhikr.transliteration.toLowerCase().includes('astaghfir') ||
    dhikr.arabicText.includes('أستغفر');

  const motivationTitle = isArabic
    ? isComplete
      ? 'تقبل الله منا ومنكم'
      : 'خفّف\nحِملك'
    : isComplete
      ? 'May Allah\naccept'
      : 'Lighten your\nload';

  const motivationSub = isArabic
    ? isComplete
      ? 'أتممت الذكر بفضل الله\nوخفّ حِملك مطمئناً'
      : isIstighfar
        ? 'كل استغفارٍ\nيحطّ عنك وزراً'
        : 'كل تسبيحةٍ\nتحطّ عنك وزراً'
    : isComplete
      ? 'Your load is lightened\nand your heart is calm'
      : isIstighfar
        ? 'every istighfar\nknocks a sin away'
        : 'every dhikr\nknocks a sin away';

  const ringRadius = 46;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - ratio);

  const PEBBLE_DOME_TRANSFORM = 'translate(210, 128) scale(0.56) translate(-204, -114)';
  const jumpTranslateY = jumpProgress.interpolate({
    inputRange: [0, 0.14, 0.44, 0.78, 1],
    outputRange: [0, 3, -26, 2, 0],
  });
  const jumpScaleY = jumpProgress.interpolate({
    inputRange: [0, 0.14, 0.44, 0.78, 1],
    outputRange: [1, 0.93, 1.06, 0.95, 1],
  });
  const jumpScaleX = jumpProgress.interpolate({
    inputRange: [0, 0.14, 0.44, 0.78, 1],
    outputRange: [1, 1.05, 0.95, 1.04, 1],
  });
  const shadowScaleX = jumpProgress.interpolate({
    inputRange: [0, 0.14, 0.44, 0.78, 1],
    outputRange: [1, 1.06, 0.6, 1.05, 1],
  });
  const shadowOpacity = jumpProgress.interpolate({
    inputRange: [0, 0.14, 0.44, 0.78, 1],
    outputRange: [0.24, 0.28, 0.1, 0.26, 0.24],
  });

  const handlePress = () => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(ringScale, {
          toValue: 0.92,
          duration: 65,
          useNativeDriver: true,
        }),
        Animated.timing(strandShift, {
          toValue: 8,
          duration: 75,
          useNativeDriver: true,
        }),
        Animated.timing(figureDip, {
          toValue: 2.5,
          duration: 75,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.spring(ringScale, {
          toValue: 1,
          friction: 5,
          tension: 160,
          useNativeDriver: true,
        }),
        Animated.spring(strandShift, {
          toValue: 0,
          friction: 6,
          tension: 140,
          useNativeDriver: true,
        }),
        Animated.spring(figureDip, {
          toValue: 0,
          friction: 6,
          tension: 140,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
    onTap();
  };

  const dropTranslateY = dropProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 128],
  });
  const dropTranslateX = dropProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 18],
  });
  const dropOpacity = dropProgress.interpolate({
    inputRange: [0, 0.08, 0.85, 1],
    outputRange: [0, 0.95, 0.88, 0],
  });
  const dropScale = dropProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.62],
  });

  return (
    <Pressable
      onPress={handlePress}
      style={styles.root}
      accessibilityRole="button"
      accessibilityLabel={`${dhikr.arabicText} — ${dhikr.count} / ${safeTarget}`}
    >
      {/* Top-Right Glowing Crescent Moon */}
      <View pointerEvents="none" style={styles.moonWrap}>
        <Svg width={92} height={92} viewBox="0 0 116 116">
          <Defs>
            <RadialGradient id="rnMoonGlow" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={palette.moonGlow} stopOpacity={palette.moonGlowOpacity} />
              <Stop offset="72%" stopColor={palette.moonGlow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={58} cy={58} r={54} fill="url(#rnMoonGlow)" />
          <G transform="translate(32, 30)">
            <Path
              d="M40 10 C25 12, 15 25, 17 39 C19 49, 29 55, 40 53 C28 49, 23 38, 25 26 C27 18, 33 13, 40 10 Z"
              fill={palette.moonFill}
            />
          </G>
        </Svg>
      </View>

      {/* Subtle Night Stars (Dark / Golden modes only) */}
      {(isDark || isGolden) && (
        <View pointerEvents="none" style={styles.starsWrap}>
          <Svg width="100%" height={120} viewBox="0 0 420 120" preserveAspectRatio="xMidYMin slice">
            {NIGHT_STARS.map((star, idx) => (
              <Circle key={idx} cx={star.x} cy={star.y} r={star.r} fill={palette.moonFill} opacity={0.78} />
            ))}
          </Svg>
        </View>
      )}

      {/* 1. Top Sacred Calligraphy Block */}
      <View style={styles.heroBlock}>
        <View
          style={[
            styles.categoryPill,
            { backgroundColor: palette.pillBg, borderColor: palette.pillBorder },
          ]}
        >
          <Text style={[styles.categoryText, { color: palette.pillText }]}>
            {categoryLabel} {' · '}
            <Text style={[styles.categoryCount, { color: palette.pillCount }]}>
              {dhikr.count}
            </Text>
            {' / '}
            {safeTarget}
          </Text>
        </View>

        <Text style={[styles.arabicTitle, { color: palette.heroInk }]} numberOfLines={2}>
          {dhikr.arabicText}
        </Text>

        <View style={styles.dividerRow}>
          <View style={[styles.dividerLine, { backgroundColor: palette.dividerLine }]} />
          <View style={[styles.dividerDiamond, { backgroundColor: palette.accentInk }]} />
          <View style={[styles.dividerLine, { backgroundColor: palette.dividerLine }]} />
        </View>

        {showTransliteration && !!dhikr.transliteration && (
          <Text style={[styles.transliteration, { color: palette.translitInk }]}>
            {dhikr.transliteration}
          </Text>
        )}

        {showTranslation && !!translationParts && (
          <Text style={[styles.translation, { color: palette.subInk }]}>
            {translationParts.prefix}
            <Text style={[styles.translationHighlight, { color: palette.accentInk }]}>
              {translationParts.highlight}
            </Text>
          </Text>
        )}
      </View>

      {/* 2. Upper-Left Diagonal Coral-Peach Pearl Strand (cleanly separated band) */}
      <View pointerEvents="none" style={styles.strandBand}>
        <Animated.View style={{ transform: [{ translateX: strandShift }] }}>
          <Svg width="100%" height={48} viewBox="0 0 420 74">
            <Defs>
              <RadialGradient id="rnPearlBead" cx="34%" cy="28%" r="68%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.95} />
                <Stop offset="22%" stopColor={palette.beadTop} />
                <Stop offset="56%" stopColor={palette.beadMid} />
                <Stop offset="100%" stopColor={palette.beadBot} />
              </RadialGradient>
            </Defs>
            <Path
              d="M -10 12 Q 94 38, 186 52"
              fill="none"
              stroke={palette.cordStroke}
              strokeWidth={1.6}
            />
            <Circle cx={188} cy={52} r={3.6} fill="#C8A028" />
            {ROSARY_BEADS.map((bead, idx) => (
              <G key={idx}>
                <Circle cx={bead.x} cy={bead.y + 3.2} r={bead.r * 0.9} fill="#5C2D14" opacity={0.14} />
                <Circle cx={bead.x} cy={bead.y} r={bead.r} fill="url(#rnPearlBead)" />
              </G>
            ))}
          </Svg>
        </Animated.View>

        {/* Falling coral pearl bead dropping toward the dome */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.fallingBead,
            {
              opacity: dropOpacity,
              transform: [
                { translateX: dropTranslateX },
                { translateY: dropTranslateY },
                { scale: dropScale },
              ],
            },
          ]}
        >
          <Svg width={20} height={20} viewBox="0 0 20 20">
            <Defs>
              <RadialGradient id="rnDropPearl" cx="34%" cy="28%" r="68%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.95} />
                <Stop offset="24%" stopColor={palette.beadTop} />
                <Stop offset="56%" stopColor={palette.beadMid} />
                <Stop offset="100%" stopColor={palette.beadBot} />
              </RadialGradient>
            </Defs>
            <Circle cx={10} cy={10} r={9} fill="url(#rnDropPearl)" />
          </Svg>
        </Animated.View>
      </View>

      {/* 3. Mid-Row Two-Column Split: Left Copy + Right White Counter Ring */}
      <View style={styles.midRow}>
        <View style={[styles.copyCol, isArabic && styles.copyColRtl]}>
          <Text
            style={[
              styles.motivationTitle,
              {
                color: isComplete ? palette.accentInk : palette.copyTitle,
                textAlign: isArabic ? 'right' : 'left',
              },
            ]}
          >
            {motivationTitle}
          </Text>
          <Text
            style={[
              styles.motivationSub,
              {
                color: palette.copySub,
                textAlign: isArabic ? 'right' : 'left',
              },
            ]}
          >
            {motivationSub}
          </Text>
        </View>

        <Animated.View style={[styles.counterRingWrap, { transform: [{ scale: ringScale }] }]}>
          <View
            style={[
              styles.counterOuterRim,
              { borderColor: palette.counterOuterBorder },
            ]}
          />
          <Svg width={78} height={78} viewBox="0 0 112 112" style={styles.ringSvg}>
            <Circle
              cx={56}
              cy={56}
              r={ringRadius}
              fill="none"
              stroke={palette.counterRingTrack}
              strokeWidth={4}
            />
            <Circle
              cx={56}
              cy={56}
              r={ringRadius}
              fill="none"
              stroke={palette.counterRingFill}
              strokeWidth={4}
              strokeLinecap="round"
              strokeDasharray={`${ringCirc} ${ringCirc}`}
              strokeDashoffset={ringOffset}
              transform="rotate(-90 56 56)"
            />
          </Svg>
          <View
            style={[
              styles.counterInnerDisk,
              { backgroundColor: palette.counterBg, borderColor: palette.dividerLine },
            ]}
          >
            <Text style={[styles.counterValue, { color: palette.counterText }]}>
              {dhikr.count}
            </Text>
            <Text style={[styles.counterTarget, { color: palette.counterSubText }]}>
              / {safeTarget}
            </Text>
          </View>
        </Animated.View>
      </View>

      {/* 4. Bottom Symbolic Stage: Grounded Figure + Locked Desert Dunes & Sand Floor */}
      <View style={styles.stageWrap}>
        <View style={styles.horizonRow}>
          <View pointerEvents="none" style={styles.backDuneWrap}>
            <Svg width="100%" height={124} viewBox="0 0 600 150" preserveAspectRatio="xMidYMax slice">
              <Defs>
                <SvgLinearGradient id="rnMtnFarGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor={palette.mtnFarTop} stopOpacity={0.88} />
                  <Stop offset="100%" stopColor={palette.mtnFarBot} stopOpacity={0.52} />
                </SvgLinearGradient>
                <SvgLinearGradient id="rnMtnMidGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor={palette.mtnMidTop} />
                  <Stop offset="100%" stopColor={palette.mtnMidBot} />
                </SvgLinearGradient>
                <SvgLinearGradient id="rnMtnMist" x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor={palette.mtnFarBot} stopOpacity={0} />
                  <Stop offset="100%" stopColor={palette.mtnFarBot} stopOpacity={0.46} />
                </SvgLinearGradient>
              </Defs>

              {/* Layer 1: Far atmospheric mountain range with peaks framing phone screens */}
              <Path
                d="M 0 150 L 0 72 L 74 34 L 138 66 L 194 24 L 246 78 L 288 98 L 328 100 L 372 72 L 424 20 L 478 60 L 534 32 L 600 68 L 600 150 Z"
                fill="url(#rnMtnFarGrad)"
              />

              {/* Soft desert valley mist */}
              <Rect x={0} y={84} width={600} height={66} fill="url(#rnMtnMist)" />

              {/* Layer 2: Mid sculpted desert peaks */}
              <Path
                d="M 0 150 L 0 106 L 84 68 L 146 100 L 210 56 L 260 108 L 306 118 L 358 108 L 408 58 L 466 98 L 526 64 L 580 96 L 600 88 L 600 150 Z"
                fill="url(#rnMtnMidGrad)"
              />

              {/* Sunlit moon-facing ridge bevels */}
              <Polygon points="84,68 108,124 146,100" fill={palette.mtnLight} opacity={0.44} />
              <Polygon points="210,56 232,126 260,108" fill={palette.mtnLight} opacity={0.48} />
              <Polygon points="408,58 434,126 466,98" fill={palette.mtnLight} opacity={0.5} />
              <Polygon points="526,64 552,124 580,96" fill={palette.mtnLight} opacity={0.46} />

              {/* Subtle shadow slopes */}
              <Polygon points="84,68 108,124 52,128" fill={palette.mtnShade} opacity={0.22} />
              <Polygon points="210,56 232,126 174,130" fill={palette.mtnShade} opacity={0.22} />
              <Polygon points="408,58 434,126 376,130" fill={palette.mtnShade} opacity={0.2} />
              <Polygon points="526,64 552,124 494,128" fill={palette.mtnShade} opacity={0.2} />

              {/* Layer 3: Rolling near foothill dune */}
              <Path
                d="M 0 128 Q 95 112, 200 126 Q 315 140, 440 118 Q 535 104, 600 122 L 600 150 L 0 150 Z"
                fill={palette.duneBack}
              />
            </Svg>
          </View>

          <View style={styles.figureWrap}>
            {/* Layer A: Grass ticks + dynamic shadow behind sandals */}
            <Svg width="100%" height={198} viewBox="0 0 420 220" preserveAspectRatio="xMidYMax meet">
              {GROUND_TICKS.map((x, idx) => (
                <Line
                  key={x}
                  x1={x}
                  y1={220}
                  x2={x + (idx % 2 === 0 ? 2.5 : -2)}
                  y2={idx % 3 === 0 ? 212 : 214.5}
                  stroke={palette.groundTick}
                  strokeWidth={1.1}
                  strokeLinecap="round"
                />
              ))}
              {isComplete && (
                <Ellipse cx={98} cy={220} rx={38} ry={3.4} fill="#000000" opacity={0.16} />
              )}
            </Svg>

            {/* Dynamic contact shadow directly under character sandals */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.charShadow,
                {
                  opacity: isComplete ? shadowOpacity : 0.24,
                  transform: [{ scaleX: isComplete ? shadowScaleX : 1 }],
                },
              ]}
            />

            {/* Layer B: Extracted Muslim Male Character dead-center holding his misbaha */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.characterOverlay,
                {
                  transform: isComplete
                    ? [
                        { translateY: jumpTranslateY },
                        { scaleX: jumpScaleX },
                        { scaleY: jumpScaleY },
                      ]
                    : [{ translateY: Animated.multiply(figureDip, -1.2) }],
                },
              ]}
            >
              <Image
                source={MALE_DHIKR_IMAGE}
                style={styles.characterImage}
                resizeMode="contain"
              />
            </Animated.View>

            {/* Layer C: Wooden SINS box with black pebbles ON him while counting; empty tilted box on sand + sparkles on completion */}
            <View pointerEvents="none" style={styles.foregroundSvgWrap}>
              <Svg width="100%" height={198} viewBox="0 0 420 220" preserveAspectRatio="xMidYMax meet">
                <Defs>
                  <RadialGradient id="rnObsidianPebble" cx="34%" cy="26%" r="68%">
                    <Stop offset="0%" stopColor="#A6A4B4" />
                    <Stop offset="28%" stopColor="#2A2733" />
                    <Stop offset="100%" stopColor="#060509" />
                  </RadialGradient>
                  <SvgLinearGradient id="rnBoxGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <Stop offset="0%" stopColor={palette.bowlRim} />
                    <Stop offset="28%" stopColor={palette.bowlFill} />
                    <Stop offset="100%" stopColor={palette.bowlShade} />
                  </SvgLinearGradient>
                </Defs>

                {isComplete ? (
                  <G>
                    {/* Empty wooden box dropped aside on the sand revealing his misbaha */}
                    <G transform="translate(98, 205) scale(0.74) rotate(-7)">
                      <Rect
                        x={-52}
                        y={-18}
                        width={104}
                        height={42}
                        rx={5}
                        fill="url(#rnBoxGrad)"
                        stroke={palette.bowlShade}
                        strokeWidth={1.6}
                      />
                      <Line x1={-50} y1={-4} x2={50} y2={-4} stroke={palette.bowlShade} strokeWidth={1} opacity={0.35} />
                      <Line x1={-50} y1={10} x2={50} y2={10} stroke={palette.bowlShade} strokeWidth={1} opacity={0.35} />
                      <Rect x={-55} y={-23} width={110} height={8} rx={3} fill={palette.bowlRim} />
                      <Circle cx={-45} cy={-12} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                      <Circle cx={45} cy={-12} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                      <Circle cx={-45} cy={17} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                      <Circle cx={45} cy={17} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                      <SvgText
                        x={0}
                        y={8}
                        textAnchor="middle"
                        fill={palette.bowlText}
                        fontSize={isArabic ? 13 : 12}
                        fontWeight="800"
                        letterSpacing={isArabic ? 0 : 3.6}
                        opacity={0.9}
                      >
                        {isArabic ? 'الذنوب' : 'SINS'}
                      </SvgText>
                    </G>

                    {/* Golden sparkles around jumping character */}
                    {[
                      { x: 146, y: 42, s: 1.0 },
                      { x: 276, y: 38, s: 0.95 },
                      { x: 210, y: 2, s: 1.15 },
                      { x: 162, y: 112, s: 0.85 },
                      { x: 260, y: 116, s: 0.85 },
                    ].map((star, idx) => (
                      <G key={idx} transform={`translate(${star.x}, ${star.y}) scale(${star.s})`}>
                        <Path
                          d="M 0 -7 L 1.8 -1.8 L 7 0 L 1.8 1.8 L 0 7 L -1.8 1.8 L -7 0 L -1.8 -1.8 Z"
                          fill={palette.accentInk}
                        />
                      </G>
                    ))}
                  </G>
                ) : (
                  <G>
                    {/* Glossy black pebble dome sitting on top of the box below his beard */}
                    <G transform={PEBBLE_DOME_TRANSFORM}>
                      {pebbleSlots.slice(0, visibleBlackCount).map((p, idx) => (
                        <Circle
                          key={idx}
                          cx={p.cx}
                          cy={p.cy}
                          r={p.r}
                          fill="url(#rnObsidianPebble)"
                          stroke="rgba(255,255,255,0.08)"
                          strokeWidth={0.45}
                        />
                      ))}
                    </G>

                    {/* Sculpted wooden box carried ON the character over his hands & misbaha */}
                    <G transform="translate(210, 146)">
                      <Rect x={-50} y={24} width={100} height={7} rx={3.5} fill="#000000" opacity={0.14} />
                      <Rect
                        x={-52}
                        y={-18}
                        width={104}
                        height={42}
                        rx={5}
                        fill="url(#rnBoxGrad)"
                        stroke={palette.bowlShade}
                        strokeWidth={1.6}
                      />
                      <Line x1={-50} y1={-4} x2={50} y2={-4} stroke={palette.bowlShade} strokeWidth={1} opacity={0.35} />
                      <Line x1={-50} y1={10} x2={50} y2={10} stroke={palette.bowlShade} strokeWidth={1} opacity={0.35} />
                      <Rect x={-55} y={-23} width={110} height={8} rx={3} fill={palette.bowlRim} />
                      <Circle cx={-45} cy={-12} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                      <Circle cx={45} cy={-12} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                      <Circle cx={-45} cy={17} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                      <Circle cx={45} cy={17} r={1.8} fill={palette.bowlShade} opacity={0.55} />
                      <SvgText
                        x={0}
                        y={8}
                        textAnchor="middle"
                        fill={palette.bowlText}
                        fontSize={isArabic ? 13 : 12}
                        fontWeight="800"
                        letterSpacing={isArabic ? 0 : 3.6}
                        opacity={0.96}
                      >
                        {isArabic ? 'الذنوب' : 'SINS'}
                      </SvgText>
                    </G>
                  </G>
                )}
              </Svg>
            </View>
          </View>
        </View>

        {/* Continuous Front Sand Floor starting flush beneath the feet */}
        <View
          style={[
            styles.sandFloor,
            { backgroundColor: palette.duneFront, borderTopColor: palette.groundLine },
          ]}
        >
          <Text style={[styles.footerCaption, { color: palette.footerText }]}>
            road to jannah
          </Text>

        {/* Discreet Utility Pill below caption */}
        {(onSelectTargetCount || onToggleVibration || onDecrement || onReset) && (
          <View
            style={[
              styles.utilityPill,
              { backgroundColor: palette.dockBg, borderColor: palette.dockBorder },
            ]}
          >
            {onSelectTargetCount &&
              TARGET_PRESETS.map((preset) => {
                const active = safeTarget === preset;
                return (
                  <Pressable
                    key={preset}
                    onPress={() => onSelectTargetCount(preset)}
                    style={[
                      styles.presetBtn,
                      active && { backgroundColor: palette.counterRingFill },
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        {
                          color: active
                            ? isGolden || isDark
                              ? '#0B0A07'
                              : '#FFFDF9'
                            : palette.pillText,
                        },
                      ]}
                    >
                      {preset}
                    </Text>
                  </Pressable>
                );
              })}

            {(onToggleVibration || onDecrement || onReset) && (
              <View style={[styles.utilitySep, { backgroundColor: palette.pillText }]} />
            )}

            {onToggleVibration && (
              <Pressable
                onPress={onToggleVibration}
                style={[styles.utilIconBtn, { opacity: vibrationEnabled ? 1 : 0.5 }]}
                accessibilityLabel={isArabic ? 'الاهتزاز' : 'Vibration'}
              >
                {vibrationEnabled ? (
                  <Vibrate size={14} color={palette.accentInk} />
                ) : (
                  <VibrateOff size={14} color={palette.pillText} />
                )}
              </Pressable>
            )}

            {onDecrement && (
              <Pressable
                onPress={onDecrement}
                disabled={dhikr.count <= 0}
                style={[styles.utilIconBtn, dhikr.count <= 0 && styles.utilDisabled]}
                accessibilityLabel={isArabic ? 'تراجع' : 'Undo'}
              >
                <Minus size={14} color={palette.heroInk} />
              </Pressable>
            )}

            {onReset && (
              <Pressable
                onPress={onReset}
                disabled={dhikr.count <= 0}
                style={[styles.utilIconBtn, dhikr.count <= 0 && styles.utilDisabled]}
                accessibilityLabel={isArabic ? 'تصفير' : 'Reset'}
              >
                <RotateCcw size={13} color={palette.heroInk} />
              </Pressable>
            )}
          </View>
        )}
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'space-between',
    width: '100%',
    overflow: 'hidden',
  },
  moonWrap: {
    position: 'absolute',
    top: 4,
    right: 4,
    zIndex: 0,
  },
  starsWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 0,
    opacity: 0.85,
  },
  heroBlock: {
    zIndex: 2,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  categoryPill: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  categoryText: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  categoryCount: {
    fontWeight: '800',
  },
  arabicTitle: {
    fontSize: 31,
    fontWeight: '700',
    lineHeight: 40,
    textAlign: 'center',
    marginTop: 6,
  },
  dividerRow: {
    width: '100%',
    maxWidth: 164,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 5,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  dividerDiamond: {
    width: 6,
    height: 6,
    transform: [{ rotate: '45deg' }],
  },
  transliteration: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  translation: {
    fontSize: 11.5,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 2,
  },
  translationHighlight: {
    fontWeight: '800',
  },
  strandBand: {
    zIndex: 2,
    width: '100%',
    maxWidth: 380,
    alignSelf: 'center',
    marginTop: -2,
    position: 'relative',
  },
  fallingBead: {
    position: 'absolute',
    top: 28,
    left: '41%',
  },
  midRow: {
    zIndex: 2,
    width: '100%',
    maxWidth: 380,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginVertical: 2,
    gap: 10,
  },
  copyCol: {
    maxWidth: '58%',
  },
  copyColRtl: {
    alignItems: 'flex-end',
  },
  motivationTitle: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 21,
  },
  motivationSub: {
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 15.5,
    marginTop: 3,
  },
  counterRingWrap: {
    width: 78,
    height: 78,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  counterOuterRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 39,
    borderWidth: 2,
  },
  ringSvg: {
    position: 'absolute',
  },
  counterInnerDisk: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterValue: {
    fontSize: 23,
    fontWeight: '800',
    lineHeight: 26,
  },
  counterTarget: {
    fontSize: 9.5,
    fontWeight: '700',
    marginTop: 1,
  },
  stageWrap: {
    zIndex: 2,
    width: '100%',
    alignItems: 'center',
    marginTop: 'auto',
  },
  horizonRow: {
    position: 'relative',
    width: '100%',
    alignItems: 'center',
  },
  backDuneWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  figureWrap: {
    width: '100%',
    maxWidth: 380,
    paddingHorizontal: 8,
    zIndex: 1,
    position: 'relative',
    alignItems: 'center',
  },
  charShadow: {
    position: 'absolute',
    bottom: -2,
    alignSelf: 'center',
    width: 78,
    height: 7,
    borderRadius: 99,
    backgroundColor: '#000000',
    zIndex: 0,
  },
  characterOverlay: {
    position: 'absolute',
    bottom: 0,
    alignSelf: 'center',
    zIndex: 2,
    alignItems: 'center',
  },
  characterImage: {
    width: 76,
    height: 198,
  },
  foregroundSvgWrap: {
    position: 'absolute',
    inset: 0,
    zIndex: 3,
  },
  sandFloor: {
    width: '100%',
    alignItems: 'center',
    marginTop: -1,
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: 74,
  },
  footerCaption: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 3.2,
    textTransform: 'lowercase',
  },
  utilityPill: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 5,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  presetBtn: {
    minWidth: 26,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetText: {
    fontSize: 10,
    fontWeight: '700',
  },
  utilitySep: {
    width: 1,
    height: 12,
    opacity: 0.25,
    marginHorizontal: 2,
  },
  utilIconBtn: {
    width: 26,
    height: 24,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  utilDisabled: {
    opacity: 0.3,
  },
});
