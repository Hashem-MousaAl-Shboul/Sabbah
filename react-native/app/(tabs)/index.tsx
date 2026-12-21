import React from 'react';
import { useRouter } from 'expo-router';
import { TasbihScreen } from '@/screens/TasbihScreen';

export default function TasbihRoute() {
  const router = useRouter();
  return <TasbihScreen onOpenStatistics={() => router.push('/statistics')} />;
}
