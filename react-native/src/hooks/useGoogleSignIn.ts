import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { signInWithGoogleIdToken } from '@/lib/firebase';

WebBrowser.maybeCompleteAuthSession();

const DEFAULT_WEB_CLIENT_ID =
  '142936178448-9ib1slodl71rjc9mihpahphaoibrp007.apps.googleusercontent.com';

export function useGoogleSignIn() {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || '';
  const androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim() || '';
  const webClientId =
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || DEFAULT_WEB_CLIENT_ID;

  const hasPlatformClientId =
    Platform.OS === 'ios'
      ? Boolean(iosClientId)
      : Platform.OS === 'android'
        ? Boolean(androidClientId)
        : Boolean(webClientId);

  const [request, , promptAsync] = Google.useIdTokenAuthRequest({
    iosClientId: iosClientId || webClientId,
    androidClientId: androidClientId || webClientId,
    webClientId,
  });

  const mountedRef = useRef(true);
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const signIn = useCallback(async (): Promise<boolean> => {
    if (!hasPlatformClientId && Platform.OS !== 'web') {
      throw new Error('MISSING_GOOGLE_CLIENT_ID');
    }
    if (!request) {
      throw new Error('GOOGLE_AUTH_REQUEST_NOT_READY');
    }
    const res = await promptAsync();
    if (res.type === 'cancel' || res.type === 'dismiss') {
      return false;
    }
    if (res.type === 'success') {
      const idToken =
        res.params?.id_token ||
        (typeof res.authentication?.idToken === 'string' ? res.authentication.idToken : undefined);
      if (!idToken) {
        throw new Error('MISSING_GOOGLE_ID_TOKEN');
      }
      await signInWithGoogleIdToken(idToken);
      return true;
    }
    throw new Error('GOOGLE_AUTH_FAILED');
  }, [hasPlatformClientId, promptAsync, request]);

  return {
    signIn,
    isReady: Boolean(request),
    hasPlatformClientId,
  };
}
