import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/theme/useTheme';

export function ThemedBackground({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const isGolden = theme.isGolden;
  const isDarkLike = theme.isDarkLike;
  const customUri = theme.backgroundTheme.customUri;

  const gradientColors: [string, string] = isGolden
    ? ['#0B0A07', '#171209']
    : !isDarkLike &&
        theme.backgroundTheme.key !== 'default' &&
        theme.backgroundTheme.colors.length >= 2
      ? [theme.backgroundTheme.colors[0], theme.backgroundTheme.colors[1]]
      : isDarkLike
        ? ['#0E1422', '#171E30']
        : ['#FFF8F0', '#FAF0E2'];

  return (
    <LinearGradient colors={gradientColors} style={styles.root}>
      {Boolean(customUri) && (
        <>
          <Image
            source={{ uri: customUri }}
            style={StyleSheet.absoluteFillObject}
            resizeMode="cover"
          />
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFillObject,
              {
                backgroundColor: isGolden
                  ? 'rgba(11, 10, 7, 0.72)'
                  : isDarkLike
                    ? 'rgba(14, 20, 34, 0.72)'
                    : 'rgba(255, 248, 240, 0.68)',
              },
            ]}
          />
        </>
      )}
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.inner}>{children}</View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  inner: { flex: 1 },
});
