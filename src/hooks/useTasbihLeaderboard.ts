import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  ensureFirestoreReachable,
  getGoogleAuthErrorMessage,
  handleFirestoreError,
  isFirestoreNetworkPaused,
  isGooglePopupDismissed,
  markFirestoreReachable,
  OperationType,
  pauseFirestoreNetwork,
  reportFirestoreError,
  signInWithGooglePopup,
} from '@/lib/firebase';
import { getLocalDateKey } from '@/utils/notificationService';
import { storage } from '@/utils/storage';

const COLLECTION_PATH = 'tasbih_leaderboard';
const LOCAL_NAME_KEY = 'tasbih_leaderboard_display_name';

export const LEADERBOARD_LIMITS = {
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 40,
  TOTAL_COUNT_MAX: 10_000_000,
  TODAY_COUNT_MAX: 500_000,
  STREAK_MAX: 36_500,
  TODAY_DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
} as const;

export type LeaderboardSortMode = 'total' | 'today' | 'streak';

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  totalCount: number;
  todayCount: number;
  todayDate: string;
  streak: number;
  isPublic: boolean;
  updatedAtMs: number;
}

export function sanitizeDisplayName(raw: string | null | undefined, fallback = 'مسبّح'): string {
  const cleaned = (raw ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, LEADERBOARD_LIMITS.DISPLAY_NAME_MAX);
  return cleaned.length >= LEADERBOARD_LIMITS.DISPLAY_NAME_MIN ? cleaned : fallback;
}

function clampInt(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(max, Math.floor(value)));
}

function resolveTodayDate(dateStr?: string): string {
  if (dateStr && LEADERBOARD_LIMITS.TODAY_DATE_PATTERN.test(dateStr)) {
    return dateStr;
  }
  return getLocalDateKey(new Date());
}

interface UseTasbihLeaderboardParams {
  totalCount: number;
  todayCount: number;
  todayDate: string;
  streak: number;
}

export function useTasbihLeaderboard({
  totalCount,
  todayCount,
  todayDate,
  streak,
}: UseTasbihLeaderboardParams) {
  const [user, setUser] = useState<User | null>(() => auth.currentUser);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [hasSnapshotLoaded, setHasSnapshotLoaded] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const lastSyncedSignatureRef = useRef<string>('');
  const latestMetricsRef = useRef({ totalCount, todayCount, todayDate, streak });
  latestMetricsRef.current = { totalCount, todayCount, todayDate, streak };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setEntries([]);
        setHasSnapshotLoaded(false);
        setIsLoading(false);
        setErrorMessage(null);
        lastSyncedSignatureRef.current = '';
      }
    });
    return unsub;
  }, []);

  // Only attach onSnapshot once Firebase Auth is ready and user is authenticated
  useEffect(() => {
    if (!authReady || !user) return;

    setHasSnapshotLoaded(false);
    setIsLoading(true);
    setErrorMessage(null);

    const leaderboardQuery = query(
      collection(db, COLLECTION_PATH),
      where('isPublic', '==', true),
      limit(200)
    );

    let serverConfirmed = false;
    const serverWatchdog = window.setTimeout(() => {
      if (!serverConfirmed) {
        pauseFirestoreNetwork();
        setIsLoading(false);
      }
    }, 5_500);

    const unsub = onSnapshot(
      leaderboardQuery,
      (snapshot) => {
        if (!snapshot.metadata.fromCache) {
          serverConfirmed = true;
          window.clearTimeout(serverWatchdog);
          markFirestoreReachable();
        }
        const list: LeaderboardEntry[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const updatedAt = data.updatedAt as Timestamp | undefined;
          list.push({
            uid: typeof data.uid === 'string' ? data.uid : docSnap.id,
            displayName: sanitizeDisplayName(
              typeof data.displayName === 'string' ? data.displayName : undefined
            ),
            totalCount: clampInt(
              typeof data.totalCount === 'number' ? data.totalCount : 0,
              LEADERBOARD_LIMITS.TOTAL_COUNT_MAX
            ),
            todayCount: clampInt(
              typeof data.todayCount === 'number' ? data.todayCount : 0,
              LEADERBOARD_LIMITS.TODAY_COUNT_MAX
            ),
            todayDate: resolveTodayDate(
              typeof data.todayDate === 'string' ? data.todayDate : undefined
            ),
            streak: clampInt(
              typeof data.streak === 'number' ? data.streak : 0,
              LEADERBOARD_LIMITS.STREAK_MAX
            ),
            isPublic: Boolean(data.isPublic),
            updatedAtMs: updatedAt?.toMillis?.() ?? 0,
          });
        });
        setEntries(list);
        setHasSnapshotLoaded(true);
        setIsLoading(false);
        setErrorMessage(null);
      },
      (err) => {
        window.clearTimeout(serverWatchdog);
        setIsLoading(false);
        setErrorMessage('تعذر تحميل لوحة المتصدرين حالياً');
        reportFirestoreError(err, OperationType.LIST, COLLECTION_PATH);
      }
    );

    return () => {
      window.clearTimeout(serverWatchdog);
      unsub();
    };
  }, [authReady, user]);

  const myEntry = useMemo(() => {
    if (!user) return null;
    return entries.find((e) => e.uid === user.uid) ?? null;
  }, [entries, user]);

  const syncScore = useCallback(
    async (customName?: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) return;

      const metrics = latestMetricsRef.current;
      const safeTotal = clampInt(metrics.totalCount, LEADERBOARD_LIMITS.TOTAL_COUNT_MAX);
      const safeToday = clampInt(metrics.todayCount, LEADERBOARD_LIMITS.TODAY_COUNT_MAX);
      const safeDate = resolveTodayDate(metrics.todayDate);
      const safeStreak = clampInt(metrics.streak, LEADERBOARD_LIMITS.STREAK_MAX);

      const savedLocalName = storage.getItem(LOCAL_NAME_KEY);
      const fallbackName = sanitizeDisplayName(
        currentUser.displayName || currentUser.email?.split('@')[0] || 'مسبّح'
      );
      const desiredName = customName
        ? sanitizeDisplayName(customName, fallbackName)
        : sanitizeDisplayName(myEntry?.displayName || savedLocalName || fallbackName, fallbackName);

      if (customName) {
        storage.setItem(LOCAL_NAME_KEY, desiredName);
      }

      const docPath = `${COLLECTION_PATH}/${currentUser.uid}`;
      const docRef = doc(db, COLLECTION_PATH, currentUser.uid);
      setIsSyncing(true);
      setErrorMessage(null);

      try {
        const reachable = await ensureFirestoreReachable();
        if (!reachable) {
          throw new Error('Firestore backend is currently offline');
        }
        let exists = Boolean(myEntry);
        let remoteTotal = myEntry?.totalCount ?? 0;
        if (!myEntry) {
          try {
            const snap = await getDoc(docRef);
            exists = snap.exists();
            if (exists) {
              const data = snap.data();
              remoteTotal =
                typeof data?.totalCount === 'number'
                  ? clampInt(data.totalCount, LEADERBOARD_LIMITS.TOTAL_COUNT_MAX)
                  : 0;
            }
          } catch (getErr) {
            handleFirestoreError(getErr, OperationType.GET, docPath);
          }
        }

        // Preserve highest cumulative total so switching devices never loses previous progress
        const mergedTotal = Math.max(safeTotal, remoteTotal);

        if (!exists) {
          try {
            await setDoc(docRef, {
              uid: currentUser.uid,
              displayName: desiredName,
              totalCount: mergedTotal,
              todayCount: safeToday,
              todayDate: safeDate,
              streak: safeStreak,
              isPublic: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (createErr) {
            handleFirestoreError(createErr, OperationType.CREATE, docPath);
          }
        } else {
          const payload: {
            totalCount: number;
            todayCount: number;
            todayDate: string;
            streak: number;
            updatedAt: ReturnType<typeof serverTimestamp>;
            displayName?: string;
          } = {
            totalCount: mergedTotal,
            todayCount: safeToday,
            todayDate: safeDate,
            streak: safeStreak,
            updatedAt: serverTimestamp(),
          };
          if (customName || desiredName !== myEntry?.displayName) {
            payload.displayName = desiredName;
          }
          try {
            await updateDoc(docRef, payload);
          } catch (updateErr) {
            handleFirestoreError(updateErr, OperationType.UPDATE, docPath);
          }
        }

        lastSyncedSignatureRef.current = `${currentUser.uid}|${mergedTotal}|${safeToday}|${safeDate}|${safeStreak}|${desiredName}`;
      } finally {
        setIsSyncing(false);
      }
    },
    [myEntry]
  );

  // Debounced background sync while signed in and participating on the leaderboard
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !hasSnapshotLoaded) return;
    if (isFirestoreNetworkPaused()) return;
    const sig = `${user.uid}|${totalCount}|${todayCount}|${todayDate}|${streak}`;
    if (lastSyncedSignatureRef.current.startsWith(sig)) return;

    const timer = window.setTimeout(() => {
      if (isFirestoreNetworkPaused()) return;
      void syncScore().catch(() => {
        // Structured error already logged by handleFirestoreError
      });
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [authReady, user, hasSnapshotLoaded, totalCount, todayCount, todayDate, streak, syncScore]);

  const updateDisplayName = useCallback(
    async (newName: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) return;
      const cleanName = sanitizeDisplayName(newName, '');
      if (!cleanName) {
        throw new Error('يرجى إدخال اسم صالح (1 إلى 40 حرفاً)');
      }
      storage.setItem(LOCAL_NAME_KEY, cleanName);

      if (!myEntry) {
        await syncScore(cleanName);
        return;
      }

      const docPath = `${COLLECTION_PATH}/${currentUser.uid}`;
      const docRef = doc(db, COLLECTION_PATH, currentUser.uid);
      setIsSyncing(true);
      try {
        await updateDoc(docRef, {
          displayName: cleanName,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, docPath);
      } finally {
        setIsSyncing(false);
      }
    },
    [myEntry, syncScore]
  );

  const leaveLeaderboard = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    const docPath = `${COLLECTION_PATH}/${currentUser.uid}`;
    const docRef = doc(db, COLLECTION_PATH, currentUser.uid);
    setIsSyncing(true);
    try {
      const reachable = await ensureFirestoreReachable();
      if (!reachable) {
        throw new Error('Firestore backend is currently offline');
      }
      await deleteDoc(docRef);
      lastSyncedSignatureRef.current = '';
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, docPath);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setIsSigningIn(true);
    setErrorMessage(null);
    try {
      await signInWithGooglePopup();
      return true;
    } catch (err) {
      if (isGooglePopupDismissed(err)) {
        return false;
      }
      setErrorMessage(getGoogleAuthErrorMessage(err, true));
      throw err;
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const switchGoogleAccount = useCallback(async (): Promise<boolean> => {
    return signInWithGoogle();
  }, [signInWithGoogle]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const currentLocalDate = getLocalDateKey(new Date());

  const getSortedEntries = useCallback(
    (mode: LeaderboardSortMode): LeaderboardEntry[] => {
      return [...entries].sort((a, b) => {
        if (mode === 'today') {
          const aToday = a.todayDate === currentLocalDate ? a.todayCount : 0;
          const bToday = b.todayDate === currentLocalDate ? b.todayCount : 0;
          if (bToday !== aToday) return bToday - aToday;
        } else if (mode === 'streak') {
          if (b.streak !== a.streak) return b.streak - a.streak;
        }
        if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
        return a.uid.localeCompare(b.uid);
      });
    },
    [entries, currentLocalDate]
  );

  const myRank = useMemo(() => {
    if (!user || entries.length === 0) return null;
    const sorted = getSortedEntries('total');
    const idx = sorted.findIndex((e) => e.uid === user.uid);
    return idx >= 0 ? idx + 1 : null;
  }, [user, entries, getSortedEntries]);

  const cloudActiveTodayCount = useMemo(() => {
    return entries.filter(
      (e) => e.todayDate === currentLocalDate && e.todayCount > 0
    ).length;
  }, [entries, currentLocalDate]);

  const cloudTotalTasbih = useMemo(() => {
    return entries.reduce((sum, e) => sum + e.totalCount, 0);
  }, [entries]);

  return {
    user,
    authReady,
    entries,
    myEntry,
    myRank,
    cloudActiveTodayCount,
    cloudTotalTasbih,
    isLoading,
    isSyncing,
    isSigningIn,
    errorMessage,
    currentLocalDate,
    getSortedEntries,
    signInWithGoogle,
    switchGoogleAccount,
    signOutUser,
    syncScore,
    updateDisplayName,
    leaveLeaderboard,
  };
}
