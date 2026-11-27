import { useCallback, useEffect, useMemo, useState } from 'react';
import { storage } from '@/utils/storage';
import { getLocalDateKey } from '@/utils/notificationService';

const USERS_STORAGE_KEY = 'tasbih_local_users_v1';
const ACTIVE_USER_STORAGE_KEY = 'tasbih_active_user_id_v1';

export const TASBIH_USER_LIMITS = {
  NAME_MIN: 1,
  NAME_MAX: 40,
  MAX_USERS: 50,
} as const;

export interface TasbihLocalUser {
  id: string;
  name: string;
  totalCount: number;
  todayCount: number;
  todayDate: string;
  createdAt: number;
}

export function sanitizeLocalUserName(raw: string, fallback = ''): string {
  const cleaned = raw
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, TASBIH_USER_LIMITS.NAME_MAX);
  return cleaned.length >= TASBIH_USER_LIMITS.NAME_MIN ? cleaned : fallback;
}

export function computeTotalTasbihParticipants(params: {
  deviceUsersCount: number;
  cloudParticipantsCount: number;
  isSignedIn: boolean;
}): number {
  const device = Math.max(1, Math.floor(params.deviceUsersCount || 1));
  const cloud = Math.max(0, Math.floor(params.cloudParticipantsCount || 0));
  if (params.isSignedIn && cloud > 0) {
    // Cloud leaderboard already counts the signed-in user once; add any extra local users on this device
    return cloud + Math.max(0, device - 1);
  }
  return device;
}

function createDefaultUser(initialTotal = 0, initialToday = 0): TasbihLocalUser {
  return {
    id: 'primary-user',
    name: 'المسبّح الرئيسي',
    totalCount: Math.max(0, Math.floor(initialTotal)),
    todayCount: Math.max(0, Math.floor(initialToday)),
    todayDate: getLocalDateKey(new Date()),
    createdAt: Date.now(),
  };
}

function loadSavedUsers(initialTotal: number, initialToday: number): TasbihLocalUser[] {
  const raw = storage.getItem(USERS_STORAGE_KEY);
  if (!raw) {
    return [createDefaultUser(initialTotal, initialToday)];
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createDefaultUser(initialTotal, initialToday)];
    }
    const todayKey = getLocalDateKey(new Date());
    const valid = parsed
      .filter(
        (u): u is TasbihLocalUser =>
          Boolean(u) &&
          typeof u === 'object' &&
          typeof u.id === 'string' &&
          typeof u.name === 'string'
      )
      .slice(0, TASBIH_USER_LIMITS.MAX_USERS)
      .map((u) => {
        const storedDate =
          typeof u.todayDate === 'string' ? u.todayDate : todayKey;
        const isSameDay = storedDate === todayKey;
        return {
          id: u.id.slice(0, 64),
          name: sanitizeLocalUserName(u.name, 'مسبّح'),
          totalCount:
            typeof u.totalCount === 'number' && Number.isFinite(u.totalCount)
              ? Math.max(0, Math.floor(u.totalCount))
              : 0,
          todayCount:
            isSameDay &&
            typeof u.todayCount === 'number' &&
            Number.isFinite(u.todayCount)
              ? Math.max(0, Math.floor(u.todayCount))
              : 0,
          todayDate: todayKey,
          createdAt:
            typeof u.createdAt === 'number' && Number.isFinite(u.createdAt)
              ? u.createdAt
              : Date.now(),
        };
      });

    return valid.length > 0 ? valid : [createDefaultUser(initialTotal, initialToday)];
  } catch {
    return [createDefaultUser(initialTotal, initialToday)];
  }
}

export function useTasbihUsers(initialTotal = 0, initialToday = 0) {
  const [users, setUsers] = useState<TasbihLocalUser[]>(() =>
    loadSavedUsers(initialTotal, initialToday)
  );
  const [activeUserId, setActiveUserId] = useState<string>(() => {
    const savedId = storage.getItem(ACTIVE_USER_STORAGE_KEY);
    return savedId || 'primary-user';
  });

  useEffect(() => {
    storage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    storage.setItem(ACTIVE_USER_STORAGE_KEY, activeUserId);
  }, [activeUserId]);

  const activeUser = useMemo(() => {
    return users.find((u) => u.id === activeUserId) ?? users[0];
  }, [users, activeUserId]);

  // Keep primary user's counts synced if only 1 local profile exists so historical local progress matches
  useEffect(() => {
    if (users.length !== 1) return;
    const only = users[0];
    if (only.totalCount >= initialTotal && only.todayCount >= initialToday) return;
    const todayKey = getLocalDateKey(new Date());
    setUsers([
      {
        ...only,
        totalCount: Math.max(only.totalCount, initialTotal),
        todayCount: Math.max(only.todayCount, initialToday),
        todayDate: todayKey,
      },
    ]);
  }, [users, initialTotal, initialToday]);

  const addUser = useCallback((rawName: string): TasbihLocalUser => {
    const cleanName = sanitizeLocalUserName(rawName, '');
    if (!cleanName) {
      throw new Error('يرجى إدخال اسم صالح للمستخدم');
    }
    const created: TasbihLocalUser = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      totalCount: 0,
      todayCount: 0,
      todayDate: getLocalDateKey(new Date()),
      createdAt: Date.now(),
    };
    setUsers((prev) => [...prev.slice(0, TASBIH_USER_LIMITS.MAX_USERS - 1), created]);
    setActiveUserId(created.id);
    return created;
  }, []);

  const switchUser = useCallback((userId: string) => {
    setActiveUserId(userId);
  }, []);

  const renameUser = useCallback((userId: string, rawName: string) => {
    const cleanName = sanitizeLocalUserName(rawName, '');
    if (!cleanName) {
      throw new Error('يرجى إدخال اسم صالح');
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, name: cleanName } : u))
    );
  }, []);

  const removeUser = useCallback(
    (userId: string) => {
      setUsers((prev) => {
        if (prev.length <= 1) return prev;
        const next = prev.filter((u) => u.id !== userId);
        if (activeUserId === userId && next.length > 0) {
          setActiveUserId(next[0].id);
        }
        return next;
      });
    },
    [activeUserId]
  );

  const recordTapForActiveUser = useCallback(() => {
    const todayKey = getLocalDateKey(new Date());
    const targetId = activeUser?.id;
    if (!targetId) return;
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== targetId) return u;
        const baseToday = u.todayDate === todayKey ? u.todayCount : 0;
        return {
          ...u,
          totalCount: u.totalCount + 1,
          todayCount: baseToday + 1,
          todayDate: todayKey,
        };
      })
    );
  }, [activeUser?.id]);

  return {
    users,
    activeUser,
    activeUserId: activeUser?.id ?? 'primary-user',
    addUser,
    switchUser,
    renameUser,
    removeUser,
    recordTapForActiveUser,
  };
}
