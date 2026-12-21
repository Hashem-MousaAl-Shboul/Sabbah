import React from 'react';
import { useRouter } from 'expo-router';
import { TermsOfUseScreen } from '@/screens/TermsOfUseScreen';

export default function TermsRoute() {
  const router = useRouter();
  return <TermsOfUseScreen onBack={() => router.back()} />;
}
