import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BookOpen,
  CircleDot,
  Clock,
  Compass,
  HeartHandshake,
  Settings,
} from 'lucide-react-native';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { useQuranAudio } from '@/hooks/useQuranAudio';
import { useAdhanStore } from '@/hooks/useAdhanStore';

function TabIconWithDot({
  children,
  activeDot,
  dotColor,
}: {
  children: React.ReactNode;
  activeDot?: boolean;
  dotColor: string;
}) {
  return (
    <View style={styles.iconWrap}>
      {children}
      {activeDot ? (
        <View style={[styles.liveDot, { backgroundColor: dotColor }]} />
      ) : null}
    </View>
  );
}

export default function TabsLayout() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { currentLanguage } = useLanguageStore();
  const { settings } = useTasbihStore();
  const { currentSurah, isPlaying: isQuranPlaying } = useQuranAudio();
  const { isAdhanPlaying } = useAdhanStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';

  const onTabPress = () => {
    if (settings.vibration) {
      void Haptics.selectionAsync().catch(() => {});
    }
  };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        lazy: false,
        animation: 'shift',
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.tabBar,
          borderTopColor: theme.border,
          height: 44 + insets.bottom,
          paddingBottom: Math.max(3, insets.bottom),
          paddingTop: 3,
        },
        tabBarLabelStyle: { fontSize: 8.5, fontWeight: '800' },
      }}
      screenListeners={{
        tabPress: onTabPress,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: isArabic ? 'المسبحة' : 'Tasbih',
          tabBarIcon: ({ color, size }) => (
            <CircleDot size={Math.min(size, 19)} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="adhan"
        options={{
          title: isArabic ? 'الأذان' : 'Adhan',
          tabBarIcon: ({ color, size }) => (
            <TabIconWithDot activeDot={isAdhanPlaying} dotColor={theme.accent}>
              <Clock size={Math.min(size, 19)} color={color} />
            </TabIconWithDot>
          ),
        }}
      />
      <Tabs.Screen
        name="qibla"
        options={{
          title: isArabic ? 'القبلة' : 'Qibla',
          tabBarIcon: ({ color, size }) => <Compass size={Math.min(size, 19)} color={color} />,
        }}
      />
      <Tabs.Screen
        name="quran"
        options={{
          title: isArabic ? 'القرآن' : 'Quran',
          tabBarIcon: ({ color, size }) => (
            <TabIconWithDot
              activeDot={Boolean(currentSurah !== null && isQuranPlaying)}
              dotColor={theme.accent}
            >
              <BookOpen size={Math.min(size, 19)} color={color} />
            </TabIconWithDot>
          ),
        }}
      />
      <Tabs.Screen
        name="adhkar"
        options={{
          title: isArabic ? 'الأذكار' : 'Adhkar',
          tabBarIcon: ({ color, size }) => (
            <HeartHandshake size={Math.min(size, 19)} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: isArabic ? 'الإعدادات' : 'Settings',
          tabBarIcon: ({ color, size }) => <Settings size={Math.min(size, 19)} color={color} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveDot: {
    position: 'absolute',
    top: -1,
    right: -4,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
