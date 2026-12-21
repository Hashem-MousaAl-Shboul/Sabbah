import React from 'react';
import { useRouter } from 'expo-router';
import { SettingsScreen } from '@/screens/SettingsScreen';

export default function SettingsRoute() {
  const router = useRouter();
  return (
    <SettingsScreen
      onOpenStatistics={() => router.push('/statistics')}
      onOpenPrivacy={() => router.push('/privacy')}
      onOpenTerms={() => router.push('/terms')}
    />
  );
}
