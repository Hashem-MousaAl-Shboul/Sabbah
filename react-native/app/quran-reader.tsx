import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { QuranReaderScreen } from '@/screens/QuranReaderScreen';

export default function QuranReaderRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ surah?: string; ayah?: string }>();
  const surahNum = Math.max(1, Math.min(114, Number(params.surah) || 1));
  const ayahNum = params.ayah ? Number(params.ayah) : undefined;

  return (
    <QuranReaderScreen
      surahNumber={surahNum}
      initialAyah={ayahNum && Number.isFinite(ayahNum) ? ayahNum : undefined}
      onBack={() => router.back()}
    />
  );
}
