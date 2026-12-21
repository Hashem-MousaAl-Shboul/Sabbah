import React from 'react';
import { useRouter } from 'expo-router';
import { QuranScreen } from '@/screens/QuranScreen';

export default function QuranRoute() {
  const router = useRouter();
  return (
    <QuranScreen
      onOpenSurah={(surahNumber, ayahNumber) =>
        router.push({
          pathname: '/quran-reader',
          params: {
            surah: String(surahNumber),
            ...(ayahNumber ? { ayah: String(ayahNumber) } : {}),
          },
        })
      }
    />
  );
}
