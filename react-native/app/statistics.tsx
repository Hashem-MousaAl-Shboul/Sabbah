import React from 'react';
import { useRouter } from 'expo-router';
import { StatisticsScreen } from '@/screens/StatisticsScreen';

export default function StatisticsRoute() {
  const router = useRouter();
  return <StatisticsScreen onBack={() => router.back()} />;
}
