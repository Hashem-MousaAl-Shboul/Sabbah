import AsyncStorage from '@react-native-async-storage/async-storage';

const memoryCache = new Map<string, string>();
let isHydrated = false;

export async function initStorage(): Promise<void> {
  if (isHydrated) return;
  try {
    const keys = await AsyncStorage.getAllKeys();
    if (keys.length > 0) {
      const pairs = await AsyncStorage.multiGet(keys);
      for (const [k, v] of pairs) {
        if (v !== null) {
          memoryCache.set(k, v);
        }
      }
    }
  } catch {
    // Fallback to in-memory cache if AsyncStorage is unavailable
  } finally {
    isHydrated = true;
  }
}

export const storage = {
  getItem(key: string): string | null {
    return memoryCache.get(key) ?? null;
  },
  setItem(key: string, value: string): void {
    memoryCache.set(key, value);
    void AsyncStorage.setItem(key, value).catch(() => {});
  },
  removeItem(key: string): void {
    memoryCache.delete(key);
    void AsyncStorage.removeItem(key).catch(() => {});
  },
  async clearAll(): Promise<void> {
    memoryCache.clear();
    await AsyncStorage.clear();
  },
};
