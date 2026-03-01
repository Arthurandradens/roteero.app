"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import { useLocalStorage } from "@/hooks/use-local-storage";

export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

const ONE_HOUR = 60 * 60 * 1000;

interface UseAutoSaveOptions {
  endpoint: string;
  id: string;
  delay?: number;
  localStorageKey?: string;
}

export function useAutoSave({ endpoint, id, delay = 1500, localStorageKey }: UseAutoSaveOptions) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const pendingRef = useRef<Record<string, unknown>>({});
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [localDraft, setLocalDraft, clearLocalDraft] = useLocalStorage<Record<string, unknown> | null>(
    localStorageKey ?? `autosave_${id}`,
    null,
    { expiry: ONE_HOUR }
  );

  const flush = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const data = pendingRef.current;
    if (Object.keys(data).length === 0) return;

    pendingRef.current = {};
    setStatus("saving");

    try {
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...data }),
      });
      if (!res.ok) throw new Error("Save failed");
      setStatus("saved");
      clearLocalDraft();
    } catch {
      pendingRef.current = { ...data, ...pendingRef.current };
      setStatus("error");
    }
  }, [endpoint, id, clearLocalDraft]);

  const queueSave = useCallback(
    (data: Record<string, unknown>) => {
      pendingRef.current = { ...pendingRef.current, ...data };
      setStatus("pending");
      setLocalDraft(pendingRef.current);

      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        flush();
      }, delay);
    },
    [delay, flush, setLocalDraft]
  );

  // Flush on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      const data = pendingRef.current;
      if (Object.keys(data).length > 0) {
        pendingRef.current = {};
        // Fire-and-forget on unmount
        fetch(endpoint, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, ...data }),
        });
      }
    };
  }, [endpoint, id]);

  return { queueSave, flush, status, localDraft, clearLocalDraft };
}

// Flush registry for parent→child coordination
export function createFlushRegistry() {
  const registry = new Set<() => Promise<void>>();

  return {
    register(flush: () => Promise<void>) {
      registry.add(flush);
      return () => { registry.delete(flush); };
    },
    async flushAll() {
      await Promise.all([...registry].map((fn) => fn()));
    },
  };
}

export type FlushRegistry = ReturnType<typeof createFlushRegistry>;
