import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import type { CompassTheme } from '@/constants/compassThemes';
import { useTheme } from '@/theme/useTheme';

interface QiblaCompassDialProps {
  heading: number;
  qiblaAngle: number;
  isAligned: boolean;
  compassTheme: CompassTheme;
  size?: number;
  isArabic?: boolean;
}

const MAJOR_DEGREES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
const MINOR_DEGREES = Array.from({ length: 36 }, (_, i) => i * 10).filter(
  (d) => d % 30 !== 0
);

export function QiblaCompassDial({
  heading,
  qiblaAngle,
  isAligned,
  compassTheme,
  size = 224,
  isArabic = true,
}: QiblaCompassDialProps) {
  const theme = useTheme();
  const isDarkLike = theme.isDarkLike;
  const { dialStyle, arrowColor } = compassTheme;

  const faceGrad = isDarkLike
    ? dialStyle.faceGradientDark
    : dialStyle.faceGradientLight;
  const patternColor = isDarkLike
    ? dialStyle.patternColorDark
    : dialStyle.patternColorLight;
  const cardTextColor = isDarkLike ? '#E5E7EB' : '#1B4332';

  const dialRotation = -heading;
  const qiblaRelative = qiblaAngle - heading;
  const activeArrowColor = isAligned ? '#2E8B57' : arrowColor.color;

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 300 300">
        <Defs>
          <LinearGradient id="dialRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={dialStyle.ringGradient[0]} />
            <Stop offset="100%" stopColor={dialStyle.ringGradient[1]} />
          </LinearGradient>
          <LinearGradient id="dialFaceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={faceGrad[0]} />
            <Stop offset="100%" stopColor={faceGrad[1]} />
          </LinearGradient>
        </Defs>

        {/* Outer Alignment Glow */}
        {isAligned && (
          <Circle
            cx={150}
            cy={150}
            r={146}
            fill="none"
            stroke="#2E8B57"
            strokeWidth={5}
            opacity={0.45}
          />
        )}

        {/* Outer Bezel */}
        <Circle
          cx={150}
          cy={150}
          r={142}
          fill="url(#dialRingGrad)"
          stroke={isAligned ? '#2E8B57' : '#D4A853'}
          strokeWidth={isAligned ? 3 : 2}
        />

        {/* Dial Face */}
        <Circle cx={150} cy={150} r={128} fill="url(#dialFaceGrad)" />

        {/* Subtle Decorative Inner Ring */}
        <Circle
          cx={150}
          cy={150}
          r={92}
          fill="none"
          stroke={dialStyle.innerRingColor}
          strokeWidth={dialStyle.innerRingStyle === 'double' ? 2.5 : 1.4}
          strokeDasharray={
            dialStyle.innerRingStyle === 'dashed'
              ? '6,4'
              : dialStyle.innerRingStyle === 'dotted'
                ? '2,4'
                : undefined
          }
        />

        {/* Decorative Geometric / Arabesque Pattern */}
        {dialStyle.pattern !== 'none' && (
          <G opacity={0.9}>
            {[0, 45, 90, 135].map((deg) => (
              <Rect
                key={deg}
                x={102}
                y={102}
                width={96}
                height={96}
                rx={dialStyle.pattern === 'floral' ? 28 : 4}
                fill="none"
                stroke={patternColor}
                strokeWidth={2}
                transform={`rotate(${deg} 150 150)`}
              />
            ))}
          </G>
        )}

        {/* Rotating Compass Rose (Ticks + Cardinal Letters) */}
        <G transform={`rotate(${dialRotation} 150 150)`}>
          {MINOR_DEGREES.map((deg) => (
            <Line
              key={`min-${deg}`}
              x1={150}
              y1={28}
              x2={150}
              y2={35}
              stroke={isDarkLike ? 'rgba(255,255,255,0.28)' : 'rgba(27,67,50,0.25)'}
              strokeWidth={1.2}
              transform={`rotate(${deg} 150 150)`}
            />
          ))}

          {MAJOR_DEGREES.map((deg) => (
            <G key={`maj-${deg}`} transform={`rotate(${deg} 150 150)`}>
              {dialStyle.tickShape === 'diamond' ? (
                <Polygon
                  points="150,25 153,31 150,37 147,31"
                  fill={deg === 0 ? '#D4A853' : cardTextColor}
                />
              ) : (
                <Line
                  x1={150}
                  y1={25}
                  x2={150}
                  y2={38}
                  stroke={deg === 0 ? '#D4A853' : cardTextColor}
                  strokeWidth={deg % 90 === 0 ? 2.5 : 1.6}
                />
              )}
            </G>
          ))}

          <SvgText
            x={150}
            y={54}
            fill="#D4A853"
            fontSize={16}
            fontWeight="900"
            textAnchor="middle"
          >
            {isArabic ? 'ش' : 'N'}
          </SvgText>
          <SvgText
            x={248}
            y={155}
            fill={cardTextColor}
            fontSize={13}
            fontWeight="800"
            textAnchor="middle"
          >
            {isArabic ? 'ق' : 'E'}
          </SvgText>
          <SvgText
            x={150}
            y={254}
            fill={cardTextColor}
            fontSize={13}
            fontWeight="800"
            textAnchor="middle"
          >
            {isArabic ? 'ج' : 'S'}
          </SvgText>
          <SvgText
            x={52}
            y={155}
            fill={cardTextColor}
            fontSize={13}
            fontWeight="800"
            textAnchor="middle"
          >
            {isArabic ? 'غ' : 'W'}
          </SvgText>
        </G>

        {/* Top Phone Reference Triangle */}
        <Polygon points="150,8 144,20 156,20" fill="#D4A853" />

        {/* Qibla Pointer Needle */}
        <G transform={`rotate(${qiblaRelative} 150 150)`}>
          {/* Kaaba Beacon at Tip */}
          <Rect
            x={140}
            y={38}
            width={20}
            height={20}
            rx={4}
            fill="#141414"
            stroke="#D4A853"
            strokeWidth={2}
          />
          <Line
            x1={141}
            y1={45}
            x2={159}
            y2={45}
            stroke="#D4A853"
            strokeWidth={2.2}
          />
          {/* Needle Body */}
          <Polygon
            points="150,62 158,150 150,140 142,150"
            fill={activeArrowColor}
          />
          {/* Tail */}
          <Polygon
            points="150,140 156,150 150,210 144,150"
            fill={arrowColor.dimColor}
            opacity={0.45}
          />
        </G>

        {/* Center Pivot Hub */}
        <Circle
          cx={150}
          cy={150}
          r={13}
          fill={isDarkLike ? '#171C29' : '#FFFFFF'}
          stroke={activeArrowColor}
          strokeWidth={3}
        />
        <Circle cx={150} cy={150} r={5} fill={activeArrowColor} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
