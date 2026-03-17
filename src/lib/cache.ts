import AsyncStorage from "@react-native-async-storage/async-storage";

// Cache key constants
export const CACHE_KEYS = {
  CART_ITEMS: "cart_items",
  GROCERY_ITEMS: "grocery_items",
  SHOP_ITEMS: "shop_items",
} as const;

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const entry: CacheEntry<T> = JSON.parse(raw);
    return entry.data;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, data: any): Promise<void> {
  try {
    const entry: CacheEntry<any> = { data, timestamp: Date.now() };
    await AsyncStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // Silently fail — cache is best-effort
  }
}

export async function isCacheValid(
  key: string,
  maxAgeMs: number
): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return false;
    const entry: CacheEntry<any> = JSON.parse(raw);
    return Date.now() - entry.timestamp < maxAgeMs;
  } catch {
    return false;
  }
}
