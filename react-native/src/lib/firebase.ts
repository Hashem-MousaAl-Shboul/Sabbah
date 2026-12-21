import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import {
  getAuth,
  GoogleAuthProvider,
  initializeAuth,
  signInWithCredential,
  type Auth,
  type Persistence,
  type UserCredential,
} from 'firebase/auth';
import {
  disableNetwork,
  doc,
  enableNetwork,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import firebaseConfig from '../../firebase-applet-config.json';

function createFirebaseApp(): FirebaseApp {
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

const app = createFirebaseApp();

const CONNECTION_PROBE_TIMEOUT_MS = 5_000;
const REACHABILITY_TTL_MS = 30_000;
let networkPausedByProbe = false;
let lastReachableAt = 0;
let inFlightProbe: Promise<boolean> | null = null;

function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

function createAuthInstance(): Auth {
  try {
    const maybeGetPersistence = (
      FirebaseAuth as unknown as {
        getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
      }
    ).getReactNativePersistence;
    if (typeof maybeGetPersistence === 'function') {
      return initializeAuth(app, {
        persistence: maybeGetPersistence(AsyncStorage),
      });
    }
  } catch {
    // Already initialized or RN persistence unavailable -> fall back to getAuth(app)
  }
  return getAuth(app);
}

export const db = createFirestoreInstance();
export const auth = createAuthInstance();

export async function signInWithGoogleIdToken(idToken: string): Promise<UserCredential> {
  const credential = GoogleAuthProvider.credential(idToken);
  return signInWithCredential(auth, credential);
}

export function isGooglePopupDismissed(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    msg.includes('cancel') ||
    msg.includes('dismiss')
  );
}

export function getGoogleAuthErrorMessage(error: unknown, isArabic = true): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error ?? '');

  if (code === 'auth/network-request-failed' || msg.includes('network-request-failed')) {
    return isArabic
      ? 'تعذر الاتصال بخدمة Google بسبب ضعف أو انقطاع الإنترنت'
      : 'Network error while connecting to Google. Check your internet connection.';
  }
  if (msg.includes('MISSING_GOOGLE_CLIENT_ID')) {
    return isArabic
      ? 'يرجى تهيئة معرّف Google OAuth لنظام Android / iOS في إعدادات التطبيق أولاً'
      : 'Please configure your Android/iOS Google OAuth Client IDs first.';
  }
  return isArabic
    ? 'تعذر ربط حساب Google حالياً، يرجى المحاولة مرة أخرى'
    : 'Unable to connect your Google account right now. Please try again.';
}

function isPermissionDeniedError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return (
    code === 'permission-denied' ||
    msg.includes('permission-denied') ||
    msg.includes('Missing or insufficient permissions')
  );
}

export function isFirestoreNetworkPaused(): boolean {
  return networkPausedByProbe;
}

export function markFirestoreReachable(): void {
  lastReachableAt = Date.now();
  networkPausedByProbe = false;
}

export function pauseFirestoreNetwork(): void {
  networkPausedByProbe = true;
  void disableNetwork(db).catch(() => {});
}

export async function ensureFirestoreReachable(forceProbe = false): Promise<boolean> {
  if (
    !forceProbe &&
    !networkPausedByProbe &&
    lastReachableAt > 0 &&
    Date.now() - lastReachableAt < REACHABILITY_TTL_MS
  ) {
    return true;
  }

  if (networkPausedByProbe) {
    networkPausedByProbe = false;
    try {
      await enableNetwork(db);
    } catch {
      pauseFirestoreNetwork();
      return false;
    }
  }

  return testConnection();
}

export async function ensureFirestoreNetworkEnabled(): Promise<void> {
  await ensureFirestoreReachable();
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerIds?: (string | null)[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerIds:
        auth.currentUser?.providerData?.map((provider) => provider.providerId) || [],
    },
    operationType,
    path,
  };
}

export function reportFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return buildFirestoreErrorInfo(error, operationType, path);
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = reportFirestoreError(error, operationType, path);
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  if (inFlightProbe) return inFlightProbe;

  inFlightProbe = (async () => {
    let settled = false;
    let timedOut = false;

    const probePromise = getDocFromServer(doc(db, 'test', 'connection'))
      .then(() => {
        if (!timedOut) {
          settled = true;
          markFirestoreReachable();
          return true;
        }
        return false;
      })
      .catch((error: unknown) => {
        if (timedOut) return false;
        settled = true;
        if (isPermissionDeniedError(error)) {
          markFirestoreReachable();
          return true;
        }
        pauseFirestoreNetwork();
        return false;
      });

    let probeTimeoutId: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<boolean>((resolve) => {
      probeTimeoutId = setTimeout(() => {
        if (settled) {
          resolve(true);
          return;
        }
        timedOut = true;
        settled = true;
        pauseFirestoreNetwork();
        resolve(false);
      }, CONNECTION_PROBE_TIMEOUT_MS);
    });

    try {
      return await Promise.race([probePromise, timeoutPromise]);
    } finally {
      if (probeTimeoutId !== undefined) clearTimeout(probeTimeoutId);
      inFlightProbe = null;
    }
  })();

  return inFlightProbe;
}

export function scheduleInitialConnectionCheck(): void {
  void testConnection();
}

scheduleInitialConnectionCheck();
