import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  signInWithPopup,
  type Auth,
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
  type FirestoreSettings,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { recordError, recordEvent } from '@/utils/observability';

const app = initializeApp(firebaseConfig);

const CONNECTION_PROBE_TIMEOUT_MS = 5_000;
const REACHABILITY_TTL_MS = 30_000;
let networkPausedByProbe = false;
let onlineRecoveryBound = false;
let lastReachableAt = 0;
let inFlightProbe: Promise<boolean> | null = null;

export function isBrowserRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    !(typeof process !== 'undefined' && Boolean(process.versions?.node))
  );
}

export function getFirestoreSettings(browser = isBrowserRuntime()): FirestoreSettings {
  // Force HTTP long-polling with a short 5s poll window in browser runtimes
  // so WebChannel streaming does not stall behind buffering proxies or preview iframes.
  return browser
    ? {
        experimentalForceLongPolling: true,
        experimentalLongPollingOptions: { timeoutSeconds: 5 },
      }
    : {};
}

function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(
      app,
      getFirestoreSettings(),
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

function createAuthInstance(): Auth {
  // Omit popupRedirectResolver during startup so @firebase/auth does not proactively
  // inject cross-origin gapi scripts or hidden auth iframes on mobile/Safari/preview boots;
  // pass browserPopupRedirectResolver lazily only when signInWithGooglePopup() is invoked.
  if (isBrowserRuntime()) {
    try {
      return initializeAuth(app, {
        persistence: [
          indexedDBLocalPersistence,
          browserLocalPersistence,
          browserSessionPersistence,
        ],
      });
    } catch {
      return getAuth(app);
    }
  }
  return getAuth(app);
}

export const db = createFirestoreInstance();
export const auth = createAuthInstance();
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('email');
googleProvider.addScope('profile');
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function isGooglePopupDismissed(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    msg.includes('popup-closed-by-user') ||
    msg.includes('cancelled-popup-request')
  );
}

export function getGoogleAuthErrorMessage(error: unknown, isArabic = true): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error ?? '');

  if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
    return isArabic
      ? 'تم حظر نافذة تسجيل الدخول من المتصفح، يرجى السماح بالنوافذ المنبثقة ثم المحاولة مجدداً'
      : 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
  }
  if (code === 'auth/network-request-failed' || msg.includes('network-request-failed')) {
    return isArabic
      ? 'تعذر الاتصال بخدمة Google بسبب ضعف أو انقطاع الإنترنت'
      : 'Network error while connecting to Google. Check your internet connection.';
  }
  if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
    return isArabic
      ? 'هذا النطاق غير مصرّح له بتسجيل الدخول عبر Google في إعدادات المشروع'
      : 'This domain is not authorized for Google Sign-In.';
  }
  if (
    code === 'auth/operation-not-supported-in-this-environment' ||
    msg.includes('operation-not-supported-in-this-environment')
  ) {
    return isArabic
      ? 'تسجيل الدخول عبر النافذة المنبثقة غير مدعوم في هذا المتصفح، افتح التطبيق في المتصفح الرئيسي'
      : 'Popup sign-in is not supported in this browser environment.';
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
  bindOnlineRecovery();
  void disableNetwork(db).catch(() => {
    // Ignore disableNetwork errors in non-browser or already-paused contexts
  });
}

export async function ensureFirestoreReachable(forceProbe = false): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    pauseFirestoreNetwork();
    return false;
  }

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
  if (typeof window === 'undefined' || import.meta.env?.MODE === 'test') {
    if (!networkPausedByProbe) return;
    networkPausedByProbe = false;
    try {
      await enableNetwork(db);
    } catch {
      // Ignore transient network re-enable errors
    }
    return;
  }
  await ensureFirestoreReachable();
}

export async function signInWithGooglePopup(): Promise<UserCredential> {
  googleProvider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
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
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  recordError('firestore', `firestore_${operationType}_error`, errInfo.error, {
    path: path ?? '',
    emailVerified: Boolean(errInfo.authInfo.emailVerified),
  });
  return errInfo;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = reportFirestoreError(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function bindOnlineRecovery(): void {
  if (onlineRecoveryBound || typeof window === 'undefined') return;
  onlineRecoveryBound = true;
  window.addEventListener(
    'online',
    () => {
      onlineRecoveryBound = false;
      void ensureFirestoreReachable(true);
    },
    { once: true }
  );
}

export async function testConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    pauseFirestoreNetwork();
    return false;
  }

  if (inFlightProbe) {
    return inFlightProbe;
  }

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
        if (timedOut) {
          return false;
        }
        settled = true;
        if (isPermissionDeniedError(error)) {
          // A permission-denied response confirms the Cloud Firestore backend responded
          markFirestoreReachable();
          return true;
        }
        pauseFirestoreNetwork();
        if (error instanceof Error && error.message.includes('the client is offline')) {
          recordError('firestore', 'firestore_offline', error);
        }
        return false;
      });

    let probeTimeoutId: ReturnType<typeof globalThis.setTimeout> | undefined;
    const timeoutPromise = new Promise<boolean>((resolve) => {
      probeTimeoutId = globalThis.setTimeout(() => {
        if (settled) {
          resolve(true);
          return;
        }
        timedOut = true;
        settled = true;
        pauseFirestoreNetwork();
        recordEvent({
          level: 'warn',
          category: 'firestore',
          name: 'firestore_probe_timeout_offline_mode',
        });
        resolve(false);
      }, CONNECTION_PROBE_TIMEOUT_MS);
    });

    try {
      return await Promise.race([probePromise, timeoutPromise]);
    } finally {
      if (probeTimeoutId !== undefined) {
        globalThis.clearTimeout(probeTimeoutId);
      }
      inFlightProbe = null;
    }
  })();

  return inFlightProbe;
}

export function scheduleInitialConnectionCheck(): void {
  if (typeof window === 'undefined') return;
  if (import.meta.env?.MODE === 'test') return;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    pauseFirestoreNetwork();
    return;
  }

  void testConnection();
}

scheduleInitialConnectionCheck();
