import { useEffect, useState } from 'react';

/**
 * State persisted to localStorage on every change, rehydrated on load.
 * `init` supplies the seed value when nothing is stored yet (or storage is corrupt).
 */
export function useLocalStorageState<T>(key: string, init: () => T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as T;
        if (!Array.isArray(parsed) || parsed.length) return parsed;
      }
    } catch {
      // fall through to seed value
    }
    return init();
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // storage full/unavailable — ignore, in-memory state still works this session
    }
  }, [key, value]);

  return [value, setValue] as const;
}
