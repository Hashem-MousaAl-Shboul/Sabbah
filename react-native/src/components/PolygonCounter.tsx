import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Polygon } from 'react-native-svg';
import { Colors } from '@/constants/colors';
import { useTheme } from '@/theme/useTheme';

interface PolygonCounterProps {
  count: number;
  target?: number;
  size?: number;
  onPress?: () => void;
}

const LOBE_COUNT = 12;
const POLYGON_POINTS = (() => {
  const cx = 50;
  const cy = 50;
  const outerR = 45;
  const innerR = 39;
  const pts: string[] = [];
  for (let i = 0; i < LOBE_COUNT * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / LOBE_COUNT - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
})();

export const PolygonCounter = memo(function PolygonCounter({
  count,
  target,
  size = 74,
  onPress,
}: PolygonCounterProps) {
  const theme = useTheme();
  const isCompleted = target ? count >= target : false;

  const strokeColor = theme.isDarkLike
    ? isCompleted
      ? '#38B28B'
      : theme.isGolden
        ? '#F5C451'
        : '#D4A853'
    : isCompleted
      ? '#2D8B6F'
      : Colors.primary;

  const fillColor = theme.isGolden
    ? isCompleted
      ? '#241D0E'
      : '#1A160C'
    : theme.isDarkLike
      ? isCompleted
        ? '#1B3A30'
        : '#1B1F2E'
      : isCompleted
        ? '#ECF7F1'
        : '#FAF4E8';

  const countColor = theme.isGolden
    ? '#FFF7DF'
    : theme.isDarkLike
      ? '#FFFFFF'
      : isCompleted
        ? '#1B6D52'
        : '#1B4332';

  const targetColor = theme.isGolden ? '#F5C451' : theme.isDarkLike ? '#B9C3BD' : '#5D6F66';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.wrap,
        { width: size, height: size, transform: [{ scale: pressed ? 0.92 : 1 }] },
      ]}
      accessibilityLabel={`عداد الذكر: ${count}`}
    >
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Polygon
          points={POLYGON_POINTS}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <Circle
          cx={50}
          cy={50}
          r={32}
          fill="none"
          stroke={Colors.secondary}
          strokeWidth={1.2}
          strokeDasharray="3,2"
          opacity={0.75}
        />
      </Svg>

      <View style={styles.labelWrap} pointerEvents="none">
        <Text style={[styles.countText, { color: countColor }]}>
          {count.toLocaleString('ar-SA')}
        </Text>
        {target !== undefined && (
          <Text style={[styles.targetText, { color: targetColor }]}>
            /{target.toLocaleString('ar-SA')}
          </Text>
        )}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  labelWrap: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontSize: 17,
    fontWeight: '800',
  },
  targetText: {
    fontSize: 9,
    fontWeight: '700',
    marginTop: 1,
  },
});
