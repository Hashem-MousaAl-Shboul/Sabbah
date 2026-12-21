import React, { memo } from 'react';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import {
  getTasbihCharacter,
  type TasbihCharacterId,
} from '@/constants/tasbihCharacters';

interface TasbihCharacterPreviewProps {
  characterId: TasbihCharacterId;
  isDarkLike?: boolean;
  size?: number;
}

/**
 * Handcrafted miniature React Native SVG bust portrait rendered in Settings & Theme picker.
 * Features a slimmed sculpted face, warm eye catchlights, headwear folds, and attire embroidery.
 */
export const TasbihCharacterPreview = memo(function TasbihCharacterPreview({
  characterId,
  isDarkLike = false,
  size = 58,
}: TasbihCharacterPreviewProps) {
  const preset = getTasbihCharacter(characterId);
  const p = isDarkLike ? preset.paletteDark : preset.paletteLight;
  const uid = `char-prev-${characterId}-${isDarkLike ? 'd' : 'l'}`;
  const ringAccent = p.cloakTrim || p.sashTrim || p.headwearBand;
  const backdropTint = p.cloakFill || p.sashFill || p.headwearBand;

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <RadialGradient id={`${uid}-bg`} cx="50%" cy="42%" r="55%">
          <Stop offset="0%" stopColor={ringAccent} stopOpacity={isDarkLike ? 0.24 : 0.22} />
          <Stop offset="68%" stopColor={backdropTint} stopOpacity={isDarkLike ? 0.14 : 0.1} />
          <Stop offset="100%" stopColor={backdropTint} stopOpacity={0.04} />
        </RadialGradient>
        <RadialGradient id={`${uid}-skin`} cx="44%" cy="34%" r="70%">
          <Stop offset="0%" stopColor={p.skinHighlight} />
          <Stop offset="58%" stopColor={p.skinBase} />
          <Stop offset="100%" stopColor={p.skinShadow} />
        </RadialGradient>
        <LinearGradient id={`${uid}-robe`} x1="20%" y1="0%" x2="85%" y2="100%">
          <Stop offset="0%" stopColor={p.robeHighlight} />
          <Stop offset="52%" stopColor={p.robeBase} />
          <Stop offset="100%" stopColor={p.robeShadow} />
        </LinearGradient>
        <LinearGradient id={`${uid}-head`} x1="20%" y1="0%" x2="85%" y2="100%">
          <Stop offset="0%" stopColor={p.headwearBase} />
          <Stop offset="100%" stopColor={p.headwearShadow} />
        </LinearGradient>
        <ClipPath id={`${uid}-circle`}>
          <Circle cx={32} cy={32} r={29} />
        </ClipPath>
      </Defs>

      <Circle cx={32} cy={32} r={29} fill={`url(#${uid}-bg)`} />
      <Circle
        cx={32}
        cy={32}
        r={28.5}
        fill="none"
        stroke={ringAccent}
        strokeWidth={1.1}
        opacity={0.35}
      />

      <G clipPath={`url(#${uid}-circle)`}>
        {characterId === 'scholar' && (
          <>
            <Path
              d="M 14 23 Q 11 43, 13 58 L 51 58 Q 53 43, 50 23 Z"
              fill={`url(#${uid}-head)`}
            />
            <Path
              d="M 17 34 Q 15 46, 16 56 M 47 34 Q 49 46, 48 56"
              fill="none"
              stroke={p.headwearBand}
              strokeWidth={0.9}
              strokeDasharray="2.2,2.2"
              opacity={0.5}
            />
          </>
        )}

        {characterId === 'sister' && (
          <Path
            d="M 15 24 Q 12 43, 15 58 L 49 58 Q 52 43, 49 24 Z"
            fill={`url(#${uid}-head)`}
          />
        )}

        <Path
          d="M 11 60 C 13 45, 22 40.5, 32 40.5 C 42 40.5, 51 45, 53 60 Z"
          fill={`url(#${uid}-robe)`}
        />
        <Path
          d="M 15 51 Q 22 42.5, 32 42 Q 42 42.5, 49 51"
          fill="none"
          stroke={p.robeRim}
          strokeWidth={1.0}
          opacity={0.55}
        />

        {(characterId === 'sheikh' || characterId === 'youth') && p.cloakFill && (
          <>
            <Path
              d="M 11 60 C 13 45, 21 40.5, 27 40.5 L 26.5 60 Z"
              fill={p.cloakFill}
            />
            <Path
              d="M 53 60 C 51 45, 43 40.5, 37 40.5 L 37.5 60 Z"
              fill={p.cloakFill}
            />
            {p.cloakTrim && (
              <>
                <Line x1={26.8} y1={41} x2={26.5} y2={60} stroke={p.cloakTrim} strokeWidth={1.8} />
                <Line x1={37.2} y1={41} x2={37.5} y2={60} stroke={p.cloakTrim} strokeWidth={1.8} />
              </>
            )}
          </>
        )}

        {characterId === 'sister' && p.cloakTrim && (
          <>
            <Path
              d="M 21 44 Q 32 50, 43 44"
              fill="none"
              stroke={p.cloakTrim}
              strokeWidth={1.2}
              opacity={0.75}
            />
            <Line
              x1={32}
              y1={47.5}
              x2={32}
              y2={60}
              stroke={p.cloakTrim}
              strokeWidth={1.1}
              strokeDasharray="2,2.5"
              opacity={0.75}
            />
          </>
        )}

        {characterId !== 'sister' && (
          <>
            <Path
              d="M 27 41 L 32 47.5 L 37 41"
              fill="none"
              stroke={p.headwearBand}
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Line
              x1={32}
              y1={47.5}
              x2={32}
              y2={58}
              stroke={p.headwearBand}
              strokeWidth={1.15}
              opacity={0.65}
            />
            <Circle cx={32} cy={51.5} r={0.85} fill={p.sashTrim} />
            <Circle cx={32} cy={55.5} r={0.85} fill={p.sashTrim} />
          </>
        )}

        {characterId !== 'sister' && (
          <>
            <Rect x={29} y={34.5} width={6} height={8.8} rx={3} fill={`url(#${uid}-skin)`} />
            <Path d="M 29 36.2 Q 32 39.0, 35 36.2" fill={p.skinShadow} opacity={0.45} />
          </>
        )}

        <G translateX={32} translateY={25.5}>
          {characterId !== 'sister' && (
            <>
              <Circle cx={-9.5} cy={1.2} r={2.15} fill={p.skinShadow} />
              <Circle cx={9.5} cy={1.2} r={2.15} fill={p.skinBase} />
            </>
          )}

          {characterId === 'sister' && (
            <>
              <Path
                d="M -12.8 0.6 C -13.0 -14.2, 13.0 -14.2, 12.8 0.6 C 13.2 13.0, 10.2 21.8, 0 22.8 C -10.2 21.8, -13.2 13.0, -12.8 0.6 Z"
                fill={`url(#${uid}-head)`}
              />
              <Path
                d="M -9.8 -3.6 C -8.2 -11.6, 8.2 -11.6, 9.8 -3.6 Q 0 -6.4, -9.8 -3.6 Z"
                fill={p.headwearBand}
              />
            </>
          )}

          {/* Slimmer Sculpted Oval Face Silhouette */}
          <Path
            d="M -9.4 -2.6 C -9.6 -9.6, -5.4 -12.6, 0 -12.6 C 5.4 -12.6, 9.6 -9.6, 9.4 -2.6 C 9.5 1.2, 8.8 4.8, 6.8 8.0 C 4.8 11.0, 2.2 12.6, 0 12.6 C -2.2 12.6, -4.8 11.0, -6.8 8.0 C -8.8 4.8, -9.5 1.2, -9.4 -2.6 Z"
            fill={`url(#${uid}-skin)`}
          />

          <Ellipse cx={-5.0} cy={2.6} rx={2.15} ry={1.25} fill={p.cheekTint} />
          <Ellipse cx={5.0} cy={2.6} rx={2.15} ry={1.25} fill={p.cheekTint} />

          <Path
            d="M -5.7 -4.6 Q -3.6 -6.1, -1.6 -4.8"
            fill="none"
            stroke={characterId === 'sheikh' ? '#E2E8F0' : p.hairColor}
            strokeWidth={characterId === 'sheikh' ? 1.4 : 1.25}
            strokeLinecap="round"
            opacity={0.9}
          />
          <Path
            d="M 1.6 -4.8 Q 3.6 -6.1, 5.7 -4.6"
            fill="none"
            stroke={characterId === 'sheikh' ? '#E2E8F0' : p.hairColor}
            strokeWidth={characterId === 'sheikh' ? 1.4 : 1.25}
            strokeLinecap="round"
            opacity={0.9}
          />

          {/* Eyes */}
          <Ellipse
            cx={-3.55}
            cy={-1.15}
            rx={2.02}
            ry={characterId === 'child' ? 2.45 : 2.2}
            fill="#FFFDF9"
          />
          <Ellipse
            cx={-3.42}
            cy={-1.05}
            rx={1.38}
            ry={characterId === 'child' ? 1.78 : 1.6}
            fill="#4A2B18"
          />
          <Circle cx={-3.42} cy={-1.0} r={0.86} fill="#180E09" />
          <Circle cx={-3.95} cy={-1.75} r={0.55} fill="#FFFFFF" />
          <Circle cx={-2.85} cy={-0.38} r={0.25} fill="#FFFFFF" opacity={0.88} />
          <Path
            d="M -5.75 -2.0 Q -3.55 -3.9, -1.45 -1.9"
            fill="none"
            stroke="#1E140E"
            strokeWidth={characterId === 'sister' ? 1.35 : 1.2}
            strokeLinecap="round"
          />

          <Ellipse
            cx={3.55}
            cy={-1.15}
            rx={2.02}
            ry={characterId === 'child' ? 2.45 : 2.2}
            fill="#FFFDF9"
          />
          <Ellipse
            cx={3.42}
            cy={-1.05}
            rx={1.38}
            ry={characterId === 'child' ? 1.78 : 1.6}
            fill="#4A2B18"
          />
          <Circle cx={3.42} cy={-1.0} r={0.86} fill="#180E09" />
          <Circle cx={2.9} cy={-1.75} r={0.55} fill="#FFFFFF" />
          <Circle cx={4.0} cy={-0.38} r={0.25} fill="#FFFFFF" opacity={0.88} />
          <Path
            d="M 1.45 -1.9 Q 3.55 -3.9, 5.75 -2.0"
            fill="none"
            stroke="#1E140E"
            strokeWidth={characterId === 'sister' ? 1.35 : 1.2}
            strokeLinecap="round"
          />

          {characterId === 'sister' && (
            <>
              <Path
                d="M -5.75 -2.0 Q -6.35 -2.65, -6.75 -3.05"
                fill="none"
                stroke="#1E140E"
                strokeWidth={0.82}
                strokeLinecap="round"
              />
              <Path
                d="M 5.75 -2.0 Q 6.35 -2.65, 6.75 -3.05"
                fill="none"
                stroke="#1E140E"
                strokeWidth={0.82}
                strokeLinecap="round"
              />
            </>
          )}

          {/* Nose */}
          <Ellipse cx={0} cy={0.4} rx={0.52} ry={0.85} fill={p.skinHighlight} opacity={0.65} />
          <Path
            d="M -0.85 1.35 Q 0 2.35, 0.85 1.35"
            fill="none"
            stroke={p.skinShadow}
            strokeWidth={1.05}
            strokeLinecap="round"
            opacity={0.78}
          />

          {characterId === 'sheikh' && (
            <>
              <Path
                d="M -9.2 1.6 C -9.6 10.4, -4.8 15.6, 0 16.2 C 4.8 15.6, 9.6 10.4, 9.2 1.6 Q 5.8 5.4, 3.6 4.2 Q 0 6.8, -3.6 4.2 Q -5.8 5.4, -9.2 1.6 Z"
                fill={p.hairColor}
              />
              <Path
                d="M -4.4 3.1 Q -1.9 1.2, 0 2.6 Q 1.9 1.2, 4.4 3.1"
                fill="none"
                stroke={p.hairColor}
                strokeWidth={1.85}
                strokeLinecap="round"
              />
            </>
          )}

          {characterId === 'scholar' && (
            <>
              <Path
                d="M -8.8 2.2 C -8.4 9.4, -4.0 13.2, 0 13.4 C 4.0 13.2, 8.4 9.4, 8.8 2.2 Q 5.2 7.2, 0 7.4 Q -5.2 7.2, -8.8 2.2 Z"
                fill={p.hairColor}
              />
              <Path
                d="M -3.6 3.0 Q 0 1.8, 3.6 3.0"
                fill="none"
                stroke={p.hairColor}
                strokeWidth={1.3}
                strokeLinecap="round"
                opacity={0.8}
              />
            </>
          )}

          <Path
            d={
              characterId === 'sheikh' || characterId === 'scholar'
                ? 'M -2.8 4.1 Q 0 6.5, 2.8 4.1'
                : 'M -3.4 3.7 Q 0 6.9, 3.4 3.7'
            }
            fill="none"
            stroke="#1E140E"
            strokeWidth={1.5}
            strokeLinecap="round"
          />

          {characterId === 'traveler' && (
            <>
              <Path
                d="M -9.5 -4.4 C -8.6 -14.4, 8.6 -14.4, 9.5 -4.4 Q 0 -6.8, -9.5 -4.4 Z"
                fill={`url(#${uid}-head)`}
              />
              <Path
                d="M -9.2 -4.6 Q 0 -7.0, 9.2 -4.6"
                fill="none"
                stroke={p.headwearBand}
                strokeWidth={1.9}
                strokeLinecap="round"
              />
              <Path
                d="M -4.8 -8.4 L -2.4 -10.0 L 0 -8.4 L 2.4 -10.0 L 4.8 -8.4"
                fill="none"
                stroke={p.headwearBand}
                strokeWidth={0.9}
                opacity={0.8}
              />
            </>
          )}

          {characterId === 'sheikh' && (
            <>
              <Path
                d="M -11.4 -4.2 C -12.6 -14.8, 12.6 -14.8, 11.4 -4.2 Q 0 -7.6, -11.4 -4.2 Z"
                fill={`url(#${uid}-head)`}
              />
              <Ellipse cx={0} cy={-12.5} rx={4.6} ry={3.1} fill={p.headwearBand} />
              <Path
                d="M -10.4 -5.4 Q -1.5 -9.4, 9.4 -7.6"
                fill="none"
                stroke={p.headwearShadow}
                strokeWidth={1.2}
                opacity={0.78}
              />
            </>
          )}

          {characterId === 'youth' && (
            <>
              <Path d="M -9.6 -3.0 L -9.3 1.7 L -8.3 0.5 L -8.4 -3.2 Z" fill={p.hairColor} />
              <Path d="M 9.6 -3.0 L 9.3 1.7 L 8.3 0.5 L 8.4 -3.2 Z" fill={p.hairColor} />
              <Path
                d="M -10.0 -2.2 C -11.0 -13.8, 10.8 -14.4, 10.0 -2.2 C 7.6 -6.2, 3.6 -7.4, -1.0 -5.4 C -4.4 -3.8, -7.6 -6.2, -10.0 -2.2 Z"
                fill={p.hairColor}
              />
            </>
          )}

          {characterId === 'scholar' && (
            <>
              <Path
                d="M -11.4 -3.2 C -11.0 -14.0, 11.0 -14.0, 11.4 -3.2 Q 0 -6.6, -11.4 -3.2 Z"
                fill={`url(#${uid}-head)`}
              />
              <Ellipse
                cx={0}
                cy={-9.5}
                rx={9.8}
                ry={2.5}
                fill="none"
                stroke="#191614"
                strokeWidth={2.7}
              />
            </>
          )}

          {characterId === 'sister' && (
            <>
              <Path
                d="M -11.2 4.2 Q -4.8 14.2, 0 15.1 Q 4.8 14.2, 11.2 4.2 L 10.8 12.6 Q 0 19.0, -10.8 12.6 Z"
                fill={`url(#${uid}-head)`}
              />
              <Circle cx={6.4} cy={12.2} r={1.55} fill={p.sashTrim} />
            </>
          )}

          {characterId === 'child' && (
            <>
              <Path
                d="M -4.8 -4.4 Q -1.2 -7.6, 2.4 -4.5"
                fill="none"
                stroke={p.hairColor}
                strokeWidth={2.2}
                strokeLinecap="round"
              />
              <Path
                d="M -9.4 -4.5 C -8.4 -14.0, 8.4 -14.0, 9.4 -4.5 Q 0 -6.8, -9.4 -4.5 Z"
                fill={`url(#${uid}-head)`}
              />
              <Path
                d="M -9.0 -4.8 Q 0 -7.1, 9.0 -4.8"
                fill="none"
                stroke={p.headwearBand}
                strokeWidth={2.0}
                strokeLinecap="round"
              />
            </>
          )}
        </G>
      </G>
    </Svg>
  );
});
