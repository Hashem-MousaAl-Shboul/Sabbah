import { describe, expect, it } from 'vitest';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  auth,
  buildFirestoreErrorInfo,
  db,
  ensureFirestoreNetworkEnabled,
  getFirestoreSettings,
  getGoogleAuthErrorMessage,
  googleProvider,
  isGooglePopupDismissed,
  OperationType,
  signInWithGooglePopup,
} from '@/lib/firebase';

describe('Firebase Firestore configuration and error handling', () => {
  it('binds Firestore to the provisioned named database ID', () => {
    expect(firebaseConfig.firestoreDatabaseId).toBeTruthy();
    expect(db.app.options.projectId).toBe(firebaseConfig.projectId);
  });

  it('forces long polling with 5s timeout in browser runtimes without conflicting auto-detect flags', () => {
    const browserSettings = getFirestoreSettings(true);
    expect(browserSettings).toEqual({
      experimentalForceLongPolling: true,
      experimentalLongPollingOptions: { timeoutSeconds: 5 },
    });
    expect(browserSettings.experimentalAutoDetectLongPolling).toBeUndefined();

    const nodeSettings = getFirestoreSettings(false);
    expect(nodeSettings).toEqual({});
  });

  it('exposes lazy popup sign-in, Google scopes, and network recovery helpers without eager gapi init', async () => {
    expect(auth.app.options.projectId).toBe(firebaseConfig.projectId);
    expect(typeof signInWithGooglePopup).toBe('function');
    expect(googleProvider.getScopes()).toEqual(expect.arrayContaining(['email', 'profile']));
    await expect(ensureFirestoreNetworkEnabled()).resolves.toBeUndefined();
  });

  it('detects cancelled Google sign-in popups and maps actionable error messages', () => {
    expect(isGooglePopupDismissed({ code: 'auth/popup-closed-by-user' })).toBe(true);
    expect(isGooglePopupDismissed({ code: 'auth/cancelled-popup-request' })).toBe(true);
    expect(isGooglePopupDismissed({ code: 'auth/popup-blocked' })).toBe(false);

    expect(getGoogleAuthErrorMessage({ code: 'auth/popup-blocked' }, true)).toContain('النوافذ المنبثقة');
    expect(getGoogleAuthErrorMessage({ code: 'auth/network-request-failed' }, false)).toContain('Network error');
  });

  it('builds structured FirestoreErrorInfo payloads', () => {
    const info = buildFirestoreErrorInfo(
      new Error('Missing or insufficient permissions.'),
      OperationType.GET,
      'tasbih_leaderboard/user-1'
    );
    expect(info.operationType).toBe(OperationType.GET);
    expect(info.path).toBe('tasbih_leaderboard/user-1');
    expect(info.error).toContain('Missing or insufficient permissions.');
    expect(Array.isArray(info.authInfo.providerIds)).toBe(true);
  });

  it('tracks paused vs reachable Firestore network state cleanly', async () => {
    const {
      isFirestoreNetworkPaused,
      markFirestoreReachable,
      pauseFirestoreNetwork,
    } = await import('@/lib/firebase');

    pauseFirestoreNetwork();
    expect(isFirestoreNetworkPaused()).toBe(true);

    markFirestoreReachable();
    expect(isFirestoreNetworkPaused()).toBe(false);
  });
});
