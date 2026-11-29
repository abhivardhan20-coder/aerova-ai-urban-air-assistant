"use client";

import {
  useCallback,
  useMemo,
  useSyncExternalStore,
  type Dispatch,
  type SetStateAction,
} from "react";
import { restore } from "@/preferences";

const prefix = "aerova.v1.";
const storageEvent = "aerova-storage";
const pending = new Map<string, string>();

function read(key: string): string | null {
  const unsaved = pending.get(key);
  if (unsaved !== undefined) return unsaved;
  try {
    return localStorage.getItem(prefix + key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(prefix + key, value);
    pending.delete(key);
  } catch {
    pending.set(key, value);
  }
  window.dispatchEvent(new Event(storageEvent));
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(storageEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(storageEvent, onChange);
  };
}

const noServerValue = () => null;
export function useStored<T>(
  key: string,
  initial: T,
  validate: (value: unknown) => value is T,
): [T, Dispatch<SetStateAction<T>>] {
  const snapshot = useCallback(() => read(key), [key]);
  const raw = useSyncExternalStore(subscribe, snapshot, noServerValue);
  const value = useMemo(
    () => restore(raw, validate, initial),
    [raw, validate, initial],
  );
  const set = useCallback(
    (next: SetStateAction<T>) => {
      const resolved =
        typeof next === "function"
          ? (next as (previous: T) => T)(restore(read(key), validate, initial))
          : next;
      if (validate(resolved)) write(key, JSON.stringify(resolved));
    },
    [key, validate, initial],
  );
  return [value, set];
}

export function readSessionData(key: string): string | null {
  try {
    return sessionStorage.getItem(prefix + key);
  } catch {
    return null;
  }
}

export function writeSessionData(key: string, value: string) {
  try {
    sessionStorage.setItem(prefix + key, value);
  } catch {
    // The forecast stays available in memory during the current visit.
  }
}

export function clearBrowserData(): boolean {
  let cleared = true;
  for (const area of ["localStorage", "sessionStorage"] as const) {
    try {
      const storage = window[area];
      for (const key of Object.keys(storage)) {
        if (!key.startsWith(prefix)) continue;
        try {
          storage.removeItem(key);
        } catch {
          // Attempt the remaining records even when one is blocked.
          cleared = false;
        }
      }
    } catch {
      cleared = false;
    }
  }
  pending.clear();
  window.dispatchEvent(new Event(storageEvent));
  return cleared;
}
