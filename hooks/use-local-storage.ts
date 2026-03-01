"use client";

import { useState, useEffect, useCallback } from "react";

interface StorageEntry<T> {
  value: T;
  timestamp: number;
}

export function useLocalStorage<T>(
  key: string,
  defaultValue: T,
  options?: { expiry?: number }
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const prefixedKey = `roteero_${key}`;

  const [storedValue, setStoredValue] = useState<T>(defaultValue);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(prefixedKey);
      if (raw === null) return;

      const entry: StorageEntry<T> = JSON.parse(raw);

      if (options?.expiry) {
        const age = Date.now() - entry.timestamp;
        if (age > options.expiry) {
          localStorage.removeItem(prefixedKey);
          return;
        }
      }

      setStoredValue(entry.value);
    } catch {
      localStorage.removeItem(prefixedKey);
    }
  }, [prefixedKey, options?.expiry]);

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      setStoredValue((prev) => {
        const next = value instanceof Function ? value(prev) : value;
        try {
          const entry: StorageEntry<T> = {
            value: next,
            timestamp: Date.now(),
          };
          localStorage.setItem(prefixedKey, JSON.stringify(entry));
        } catch {
          // Storage full or unavailable
        }
        return next;
      });
    },
    [prefixedKey]
  );

  const clearValue = useCallback(() => {
    setStoredValue(defaultValue);
    try {
      localStorage.removeItem(prefixedKey);
    } catch {
      // Silently fail
    }
  }, [prefixedKey, defaultValue]);

  return [storedValue, setValue, clearValue];
}
