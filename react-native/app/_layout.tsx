import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  type AppStateStatus,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, usePathname, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Fingerprint } from 'lucide-react-native';

import { initStorage } from '@/utils/storage';
import { speakExitDhikr } from '@/utils/exitDhikrService';
import { authenticateWithBiometrics } from '@/utils/biometricService';
import { LanguageProvider } from '@/providers/LanguageProvider';
import { TasbihProvider } from '@/providers/TasbihProvider';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { DialogProvider } from '@/providers/DialogProvider';
import { AdhkarCountsProvider } from '@/providers/AdhkarCountsProvider';
import { FavoritesProvider } from '@/providers/FavoritesProvider';
import { CompassStyleProvider } from '@/providers/CompassStyleProvider';
import { QuranProvider } from '@/providers/QuranProvider';
import { ReciterProvider } from '@/providers/ReciterProvider';
import { QuranAudioProvider } from '@/providers/QuranAudioProvider';
import { AdhanProvider } from '@/providers/AdhanProvider';
import { useTheme } from '@/theme/useTheme';
import { useLanguageStore } from '@/hooks/useLanguageStore';
import { useTasbihStore } from '@/hooks/useTasbihStore';
import { QuranMiniPlayer } from '@/components/QuranMiniPlayer';
import { AdhanMiniPlayer } from '@/components/AdhanMiniPlayer';

void SplashScreen.preventAutoHideAsync().catch(() => {});

function AppShell() {
  const theme = useTheme();
  const { currentLanguage } = useLanguageStore();
  const { settings, activeDhikr } = useTasbihStore();
  const isArabic = currentLanguage === 'ar' || currentLanguage === 'ur';
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const biometricEnabled = Boolean(settings.biometricLockEnabled);
  const [locked, setLocked] = useState<boolean>(() => biometricEnabled);
  const unlockingRef = useRef(false);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const spokenForExitRef = useRef(false);

  const exitCfgRef = useRef({
    enabled: settings.exitDhikrEnabled ?? true,
    phraseId: settings.exitDhikrPhraseId ?? 'rotate',
    activeDhikrArabic: activeDhikr?.arabicText,
    ttsSpeed: settings.ttsSpeed,
    biometricEnabled,
    isArabic,
  });
  exitCfgRef.current = {
    enabled: settings.exitDhikrEnabled ?? true,
    phraseId: settings.exitDhikrPhraseId ?? 'rotate',
    activeDhikrArabic: activeDhikr?.arabicText,
    ttsSpeed: settings.ttsSpeed,
    biometricEnabled,
    isArabic,
  };

  const runBiometricUnlock = useCallback(async () => {
    if (unlockingRef.current) return;
    unlockingRef.current = true;
    try {
      const ok = await authenticateWithBiometrics(exitCfgRef.current.isArabic);
      if (ok) {
        setLocked(false);
      }
    } finally {
      setTimeout(() => {
        unlockingRef.current = false;
      }, 600);
    }
  }, []);

  useEffect(() => {
    if (biometricEnabled) {
      void runBiometricUnlock();
    } else {
      setLocked(false);
    }
  }, [biometricEnabled, runBiometricUnlock]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;

      if (nextState === 'active') {
        spokenForExitRef.current = false;
        if (
          prevState === 'background' &&
          exitCfgRef.current.biometricEnabled &&
          !unlockingRef.current
        ) {
          setLocked(true);
          void runBiometricUnlock();
        }
        return;
      }

      if (
        prevState === 'active' &&
        (nextState === 'background' || nextState === 'inactive') &&
        !spokenForExitRef.current
      ) {
        spokenForExitRef.current = true;
        const cfg = exitCfgRef.current;
        void speakExitDhikr({
          enabled: cfg.enabled,
          phraseId: cfg.phraseId,
          activeDhikrArabic: cfg.activeDhikrArabic,
          rate: cfg.ttsSpeed ? Math.max(0.75, Math.min(1.15, cfg.ttsSpeed * 0.9)) : 0.9,
        });
      }
    });

    return () => subscription.remove();
  }, [runBiometricUnlock]);

  const inReader = pathname.includes('quran-reader');
  const inAdhan = pathname.includes('adhan');
  const inModalRoute =
    inReader ||
    pathname.includes('statistics') ||
    pathname.includes('privacy') ||
    pathname.includes('terms');

  const baseBottomOffset = inModalRoute ? insets.bottom + 8 : insets.bottom + 50;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <StatusBar style={theme.isDarkLike ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          gestureEnabled: true,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
        <Stack.Screen
          name="statistics"
          options={{ animation: 'fade_from_bottom', presentation: 'card' }}
        />
        <Stack.Screen
          name="quran-reader"
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen name="privacy" options={{ animation: 'fade_from_bottom' }} />
        <Stack.Screen name="terms" options={{ animation: 'fade_from_bottom' }} />
      </Stack>

      {!inReader && (
        <QuranMiniPlayer
          bottomOffset={baseBottomOffset}
          onOpenReader={(surahNumber) =>
            router.push({
              pathname: '/quran-reader',
              params: { surah: String(surahNumber) },
            })
          }
        />
      )}

      <AdhanMiniPlayer
        hidden={inAdhan}
        baseBottomOffset={baseBottomOffset}
        onOpenAdhan={() => router.push('/(tabs)/adhan')}
      />

      <Modal visible={locked} transparent={false} animationType="fade">
        <View style={[styles.lockScreen, { backgroundColor: theme.background }]}>
          <View
            style={[
              styles.lockBadge,
              { backgroundColor: theme.card, borderColor: theme.accent },
            ]}
          >
            <Fingerprint size={36} color={theme.accent} />
          </View>
          <Text style={[styles.lockTitle, { color: theme.text }]}>
            {isArabic ? 'التطبيق مقفل بالبصمة' : 'Sabbah is Locked'}
          </Text>
          <Text style={[styles.lockSub, { color: theme.textSecondary }]}>
            {isArabic
              ? 'استخدم بصمة الوجه أو الإصبع للمتابعة'
              : 'Authenticate with Face ID or Fingerprint to continue'}
          </Text>
          <Pressable
            onPress={() => void runBiometricUnlock()}
            style={[styles.unlockBtn, { backgroundColor: theme.buttonBg }]}
          >
            <Text style={[styles.unlockText, { color: theme.buttonText }]}>
              {isArabic ? 'فتح بالبصمة' : 'Unlock Now'}
            </Text>
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void initStorage().finally(() => {
      setReady(true);
      void SplashScreen.hideAsync().catch(() => {});
    });
  }, []);

  if (!ready) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <TasbihProvider>
          <ThemeProvider>
            <DialogProvider>
              <AdhkarCountsProvider>
                <FavoritesProvider>
                  <CompassStyleProvider>
                    <QuranProvider>
                      <ReciterProvider>
                        <QuranAudioProvider>
                          <AdhanProvider>
                            <AppShell />
                          </AdhanProvider>
                        </QuranAudioProvider>
                      </ReciterProvider>
                    </QuranProvider>
                  </CompassStyleProvider>
                </FavoritesProvider>
              </AdhkarCountsProvider>
            </DialogProvider>
          </ThemeProvider>
        </TasbihProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  lockScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
    gap: 10,
  },
  lockBadge: {
    width: 74,
    height: 74,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  lockTitle: { fontSize: 18, fontWeight: '900', textAlign: 'center' },
  lockSub: { fontSize: 12, textAlign: 'center', lineHeight: 18 },
  unlockBtn: {
    marginTop: 8,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 13,
  },
  unlockText: { fontSize: 13, fontWeight: '900' },
});
