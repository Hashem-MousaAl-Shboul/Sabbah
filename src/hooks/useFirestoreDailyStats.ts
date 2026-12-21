import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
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
import type { DailyStats } from '@/hooks/useTasbihStore';

const COLLECTION_PATH = 'tasbih_daily_stats';

export const DAILY_STAT_LIMITS = {
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  COUNT_MAX: 500_000,
  COMPLETED_MAX: 10_000,
} as const;

function clampInt(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(max, Math.floor(value)));
}

function isValidStatDate(date: string): boolean {
  return typeof date === 'string' && date.length === 10 && DAILY_STAT_LIMITS.DATE_PATTERN.test(date);
}

interface UseFirestoreDailyStatsOptions {
  localStats: DailyStats[];
  autoSync?: boolean;
}

export function useFirestoreDailyStats({
  localStats,
  autoSync = true,
}: UseFirestoreDailyStatsOptions) {
  const [user, setUser] = useState<User | null>(() => auth.currentUser);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [remoteStats, setRemoteStats] = useState<DailyStats[]>([]);
  const [hasSnapshotLoaded, setHasSnapshotLoaded] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const remoteMapRef = useRef<Map<string, DailyStats>>(new Map());
  const localStatsRef = useRef<DailyStats[]>(localStats);
  localStatsRef.current = localStats;

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        remoteMapRef.current = new Map();
        setRemoteStats([]);
        setHasSnapshotLoaded(false);
        setIsLoading(false);
        setErrorMessage(null);
      }
    });
    return unsub;
  }, []);

  // Subscribe to user's daily stats documents in Firestore only when authenticated
  useEffect(() => {
    if (!authReady || !user) return;

    setIsLoading(true);
    setErrorMessage(null);

    const statsQuery = query(
      collection(db, COLLECTION_PATH),
      where('uid', '==', user.uid),
      limit(90)
    );

    let serverConfirmed = false;
    const serverWatchdog = window.setTimeout(() => {
      if (!serverConfirmed) {
        pauseFirestoreNetwork();
        setIsLoading(false);
      }
    }, 5_500);

    const unsub = onSnapshot(
      statsQuery,
      (snapshot) => {
        if (!snapshot.metadata.fromCache) {
          serverConfirmed = true;
          window.clearTimeout(serverWatchdog);
          markFirestoreReachable();
        }
        const nextList: DailyStats[] = [];
        const nextMap = new Map<string, DailyStats>();
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (!isValidStatDate(data.date)) return;
          const entry: DailyStats = {
            date: data.date,
            count: clampInt(
              typeof data.count === 'number' ? data.count : 0,
              DAILY_STAT_LIMITS.COUNT_MAX
            ),
            dhikrCompleted: clampInt(
              typeof data.dhikrCompleted === 'number' ? data.dhikrCompleted : 0,
              DAILY_STAT_LIMITS.COMPLETED_MAX
            ),
          };
          nextList.push(entry);
          nextMap.set(entry.date, entry);
        });
        nextList.sort((a, b) => a.date.localeCompare(b.date));
        remoteMapRef.current = nextMap;
        setRemoteStats(nextList);
        setHasSnapshotLoaded(true);
        setIsLoading(false);
        setErrorMessage(null);
      },
      (err) => {
        window.clearTimeout(serverWatchdog);
        setIsLoading(false);
        setErrorMessage('تعذر تحميل بيانات الأيام من Firestore');
        reportFirestoreError(err, OperationType.LIST, COLLECTION_PATH);
      }
    );

    return () => {
      window.clearTimeout(serverWatchdog);
      unsub();
    };
  }, [authReady, user]);

  const syncStatsToFirestore = useCallback(async (statsToSync?: DailyStats[]) => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.emailVerified) return;

    const source = (statsToSync ?? localStatsRef.current).filter((s) =>
      isValidStatDate(s.date)
    );
    if (source.length === 0) return;

    setIsSyncing(true);
    setErrorMessage(null);
    try {
      const reachable = await ensureFirestoreReachable();
      if (!reachable) {
        throw new Error('Firestore backend is currently offline');
      }
      for (const item of source) {
        const safeCount = clampInt(item.count, DAILY_STAT_LIMITS.COUNT_MAX);
        const safeCompleted = clampInt(item.dhikrCompleted, DAILY_STAT_LIMITS.COMPLETED_MAX);
        const existingRemote = remoteMapRef.current.get(item.date);

        const mergedCount = Math.max(safeCount, existingRemote?.count ?? 0);
        const mergedCompleted = Math.max(safeCompleted, existingRemote?.dhikrCompleted ?? 0);

        if (
          existingRemote &&
          existingRemote.count === mergedCount &&
          existingRemote.dhikrCompleted === mergedCompleted
        ) {
          continue;
        }

        const docId = `${currentUser.uid}_${item.date}`;
        const docPath = `${COLLECTION_PATH}/${docId}`;
        const docRef = doc(db, COLLECTION_PATH, docId);

        if (!existingRemote) {
          try {
            await setDoc(docRef, {
              uid: currentUser.uid,
              date: item.date,
              count: mergedCount,
              dhikrCompleted: mergedCompleted,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, docPath);
          }
        } else {
          try {
            await updateDoc(docRef, {
              count: mergedCount,
              dhikrCompleted: mergedCompleted,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, docPath);
          }
        }
      }
    } finally {
      setIsSyncing(false);
    }
  }, []);

  // Automatically sync local daily stats into Firestore once initial snapshot is loaded
  useEffect(() => {
    if (!autoSync || !authReady || !user || !user.emailVerified || !hasSnapshotLoaded) return;
    if (isFirestoreNetworkPaused()) return;

    const needsSync = localStats.some((item) => {
      if (!isValidStatDate(item.date)) return false;
      const safeCount = clampInt(item.count, DAILY_STAT_LIMITS.COUNT_MAX);
      const safeCompleted = clampInt(item.dhikrCompleted, DAILY_STAT_LIMITS.COMPLETED_MAX);
      const remote = remoteStats.find((r) => r.date === item.date);
      if (!remote) return safeCount > 0 || safeCompleted > 0;
      return safeCount > remote.count || safeCompleted > remote.dhikrCompleted;
    });

    if (!needsSync) return;

    const timer = window.setTimeout(() => {
      if (isFirestoreNetworkPaused()) return;
      void syncStatsToFirestore(localStats).catch(() => {
        // Error details already recorded via handleFirestoreError
      });
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [autoSync, authReady, user, hasSnapshotLoaded, localStats, remoteStats, syncStatsToFirestore]);

  const clearRemoteDailyStats = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.emailVerified) return;

    const datesToDelete = Array.from(remoteMapRef.current.keys());
    if (datesToDelete.length === 0) return;

    setIsSyncing(true);
    try {
      const reachable = await ensureFirestoreReachable();
      if (!reachable) {
        throw new Error('Firestore backend is currently offline');
      }
      for (const date of datesToDelete) {
        const docId = `${currentUser.uid}_${date}`;
        const docPath = `${COLLECTION_PATH}/${docId}`;
        try {
          await deleteDoc(doc(db, COLLECTION_PATH, docId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, docPath);
        }
      }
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

  const effectiveStats = useMemo<DailyStats[]>(() => {
    if (!user || !hasSnapshotLoaded) {
      return localStats;
    }
    const merged = new Map<string, DailyStats>();
    for (const r of remoteStats) {
      merged.set(r.date, r);
    }
    for (const l of localStats) {
      if (!isValidStatDate(l.date)) continue;
      const existing = merged.get(l.date);
      if (!existing) {
        merged.set(l.date, l);
      } else {
        merged.set(l.date, {
          date: l.date,
          count: Math.max(existing.count, l.count),
          dhikrCompleted: Math.max(existing.dhikrCompleted, l.dhikrCompleted),
        });
      }
    }
    return Array.from(merged.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [user, hasSnapshotLoaded, remoteStats, localStats]);

  return {
    user,
    authReady,
    remoteStats,
    effectiveStats,
    hasSnapshotLoaded,
    isLoading,
    isSyncing,
    isSigningIn,
    errorMessage,
    signInWithGoogle,
    syncStatsToFirestore,
    clearRemoteDailyStats,
  };
}
