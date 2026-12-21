import React from 'react';
import { useRouter } from 'expo-router';
import { PrivacyPolicyScreen } from '@/screens/PrivacyPolicyScreen';

export default function PrivacyRoute() {
  const router = useRouter();
  return <PrivacyPolicyScreen onBack={() => router.back()} />;
}
