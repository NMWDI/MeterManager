import { storageKeys } from "@/utils/StorageKeys";
const MAP_CACHE_PREFIX = storageKeys.mapPrefix;
export const MAP_CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 2;

type StoredMapCache<T> = {
  data: T;
  updatedAt: number;
};

function getMapCacheStorageKey(queryKey: readonly unknown[]) {
  return `${MAP_CACHE_PREFIX}${JSON.stringify(queryKey)}`;
}

export function readMapCache<T>(queryKey: readonly unknown[]) {
  if (typeof window === "undefined") return undefined;

  const storageKey = getMapCacheStorageKey(queryKey);
  const rawValue = window.localStorage.getItem(storageKey);
  if (!rawValue) return undefined;

  try {
    const parsed = JSON.parse(rawValue) as StoredMapCache<T>;
    if (
      !parsed ||
      typeof parsed.updatedAt !== "number" ||
      Date.now() - parsed.updatedAt > MAP_CACHE_TTL_MS
    ) {
      window.localStorage.removeItem(storageKey);
      return undefined;
    }

    return parsed;
  } catch {
    window.localStorage.removeItem(storageKey);
    return undefined;
  }
}

export function writeMapCache<T>(queryKey: readonly unknown[], data: T) {
  if (typeof window === "undefined") return;

  const storageKey = getMapCacheStorageKey(queryKey);
  const value: StoredMapCache<T> = {
    data,
    updatedAt: Date.now(),
  };

  window.localStorage.setItem(storageKey, JSON.stringify(value));
}

function savedMapKeys() {
  const keys: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (key?.startsWith(MAP_CACHE_PREFIX)) {
      keys.push(key);
    }
  }

  return keys;
}

export function clearSavedQueryLocalStorage() {
  if (typeof window === "undefined") return;
  savedMapKeys().forEach((key) => window.localStorage.removeItem(key));
}

export function removeSavedMap(queryKey: readonly unknown[]) {
  window.localStorage.removeItem(getMapCacheStorageKey(queryKey));
}

export function listSavedMaps() {
  return savedMapKeys()
    .flatMap((key) => {
      let queryKey: unknown;
      try {
        queryKey = JSON.parse(key.slice(MAP_CACHE_PREFIX.length));
      } catch {
        return [];
      }
      if (!Array.isArray(queryKey)) return [];
      const [route, search, chloride] = queryKey;
      if (route !== "meters_locations" && route !== "well_locations") return [];
      const saved = readMapCache<unknown>(queryKey);
      if (!saved || !Number.isFinite(new Date(saved.updatedAt).getTime()))
        return [];

      const { data, updatedAt } = saved;
      let count: number;
      if (route === "meters_locations") {
        if (!Array.isArray(data)) return [];
        count = data.length;
      } else {
        const pages = (data as { pages?: unknown } | null)?.pages;
        if (!Array.isArray(pages) || !pages.every(Array.isArray)) return [];
        count = pages.reduce((total, page) => total + page.length, 0);
      }
      return [
        {
          key,
          queryKey,
          route,
          search: typeof search === "string" ? search : "",
          chloride,
          count,
          updatedAt,
        },
      ];
    })
    .sort((a, b) => b.updatedAt - a.updatedAt);
}
