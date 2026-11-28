"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import {
  DEFAULT_LOCATION,
  canReuseLiveSnapshot,
  isDataMode,
  LIVE_REFRESH_MS,
  STALE_MODEL_AGE_MS,
  validEnvironment,
  type DataMode,
  type Environment,
  type Location,
} from "@/environment/types";
import { demoEnvironment } from "@/environment/demo";
import { objectLike } from "@/domain/shared";
import {
  defaultProfile,
  isAction,
  isLocation,
  isProfile,
  restore,
  type ActionEntry,
  type Profile,
} from "@/preferences";

export type { ActionEntry, Profile };
export type Language = "en" | "hi";
export const PREFIX = "aerova.v1.";
const signal = "aerova-storage";
const memory = new Map<string, string>();
function read(key: string) {
  try {
    return localStorage.getItem(PREFIX + key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(PREFIX + key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
  window.dispatchEvent(new Event(signal));
}
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(signal, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(signal, cb);
  };
}
const noServerValue = () => null;
export function useStored<T>(
  key: string,
  initial: T,
  validate: (v: unknown) => v is T,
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
          ? (next as (prev: T) => T)(restore(read(key), validate, initial))
          : next;
      if (validate(resolved)) write(key, JSON.stringify(resolved));
    },
    [key, validate, initial],
  );
  return [value, set];
}
const langGuard = (v: unknown): v is Language => v === "en" || v === "hi";
const themeGuard = (v: unknown): v is "light" | "dark" =>
  v === "light" || v === "dark";
const locationsGuard = (v: unknown): v is Location[] =>
  Array.isArray(v) && v.length <= 20 && v.every(isLocation);
const historyGuard = (v: unknown): v is ActionEntry[] =>
  Array.isArray(v) && v.length <= 1500 && v.every(isAction);
const goalGuard = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 200;
const noLocations: Location[] = [],
  noHistory: ActionEntry[] = [];

export const locationKey = (l: Location) =>
  l.lat.toFixed(2) + "," + l.lon.toFixed(2);
export function environmentalURL(location: Location, mode: DataMode) {
  const params = new URLSearchParams({
    lat: location.lat.toFixed(2),
    lon: location.lon.toFixed(2),
    name: location.name,
    timezone: location.timezone,
    mode,
  });
  return "/api/air-quality?" + params;
}

function readSavedAir(key: string): Environment | null {
  try {
    const saved: unknown = JSON.parse(
      sessionStorage.getItem(PREFIX + "last-air") || "null",
    );
    if (
      objectLike(saved) &&
      saved.key === key &&
      validEnvironment(saved.env) &&
      saved.env.mode === "live" &&
      canReuseLiveSnapshot(saved.env)
    )
      return saved.env;
  } catch {
    // Storage may be disabled or contain an older format.
  }
  return null;
}

function saveAir(key: string, env: Environment) {
  try {
    sessionStorage.setItem(PREFIX + "last-air", JSON.stringify({ key, env }));
  } catch {
    // Live readings still work when storage is unavailable.
  }
}

const LIVE_REQUEST_TIMEOUT_MS = 15_000;
const modelFreshFor = (env: Environment) =>
  Date.parse(env.updatedAt) + STALE_MODEL_AGE_MS - Date.now();

function useAir(location: Location, mode: DataMode) {
  const [result, setResult] = useState<{
    key: string;
    env: Environment | null;
    error: boolean;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const handledRefresh = useRef(0);
  const key = environmentalURL(location, mode);
  const demo = useMemo(
    () => (mode === "demo" ? demoEnvironment(location) : null),
    [mode, location],
  );
  useEffect(() => {
    if (mode === "demo") return;
    const forceRefresh = attempt !== handledRefresh.current;
    handledRefresh.current = attempt;
    let disposed = false;
    let activeRequest: AbortController | undefined;
    let timer: number | undefined;
    const scheduleRefresh = (wait: number) => {
      timer = window.setTimeout(() => {
        setResult((current) => {
          if (
            !current?.env ||
            current.key !== key ||
            current.env.stale ||
            modelFreshFor(current.env) > 0
          )
            return current;
          return { ...current, env: { ...current.env, stale: true } };
        });
        void update();
      }, wait);
    };
    const update = async () => {
      const request = new AbortController();
      activeRequest = request;
      const timeout = window.setTimeout(
        () => request.abort(),
        LIVE_REQUEST_TIMEOUT_MS,
      );
      let nextRefresh = LIVE_REFRESH_MS;
      try {
        const response = await fetch(key, {
          signal: request.signal,
          cache: "no-store",
        });
        if (!response.ok) throw Error();
        const env: unknown = await response.json();
        if (!validEnvironment(env) || env.mode !== "live") throw Error();
        if (disposed) return;
        const freshFor = modelFreshFor(env);
        const snapshot = freshFor <= 0 ? { ...env, stale: true } : env;
        if (!snapshot.stale) nextRefresh = Math.min(nextRefresh, freshFor);
        saveAir(key, snapshot);
        setResult({ key, env: snapshot, error: false });
      } catch {
        if (disposed) return;
        const saved = readSavedAir(key);
        const stale = saved ? { ...saved, stale: true } : null;
        if (stale) saveAir(key, stale);
        setResult({ key, env: stale, error: true });
      } finally {
        window.clearTimeout(timeout);
        activeRequest = undefined;
        if (!disposed) scheduleRefresh(nextRefresh);
      }
    };
    const saved = forceRefresh ? null : readSavedAir(key);
    if (saved && !saved.stale) {
      const wait = Math.min(
        Date.parse(saved.fetchedAt) + LIVE_REFRESH_MS - Date.now(),
        modelFreshFor(saved),
        LIVE_REFRESH_MS,
      );
      if (wait > 0) {
        queueMicrotask(() => {
          if (!disposed) setResult({ key, env: saved, error: false });
        });
        scheduleRefresh(wait);
      }
    }
    if (timer === undefined) void update();
    return () => {
      disposed = true;
      activeRequest?.abort();
      window.clearTimeout(timer);
    };
  }, [mode, key, attempt]);
  const refresh = () => {
    setResult(null);
    setAttempt((x) => x + 1);
  };
  return {
    env: demo ?? (result?.key === key ? result.env : null),
    loading: mode === "live" && result?.key !== key,
    error: mode === "live" && result?.key === key && result.error,
    refresh,
  };
}
function useAppValue() {
  const [location, setLocation] = useStored(
    "location",
    DEFAULT_LOCATION,
    isLocation,
  );
  const [saved, setSaved] = useStored("locations", noLocations, locationsGuard);
  const [mode, setMode] = useStored<DataMode>("mode", "demo", isDataMode);
  const [lang, setLang] = useStored<Language>("lang", "en", langGuard);
  const [theme, setTheme] = useStored<"light" | "dark">(
    "theme",
    "light",
    themeGuard,
  );
  const [profile, setProfile] = useStored("profile", defaultProfile, isProfile);
  const [history, setHistory] = useStored("actions", noHistory, historyGuard);
  const [goal, setGoal] = useStored("goal", 5, goalGuard);
  const air = useAir(location, mode);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = theme;
  }, [lang, theme]);
  const chooseLocation = (next: Location) => {
    setLocation(next);
    setSaved((current) =>
      [
        next,
        ...current.filter((l) => locationKey(l) !== locationKey(next)),
      ].slice(0, 12),
    );
  };
  const recordAction = (action: Omit<ActionEntry, "date" | "id">) =>
    setHistory((prev) =>
      [
        { ...action, date: new Date().toISOString(), id: crypto.randomUUID() },
        ...prev,
      ].slice(0, 1500),
    );
  const resetData = () => {
    try {
      for (const k of Object.keys(localStorage))
        if (k.startsWith(PREFIX)) localStorage.removeItem(k);
      for (const k of Object.keys(sessionStorage))
        if (k.startsWith(PREFIX)) sessionStorage.removeItem(k);
    } catch {}
    memory.clear();
    window.dispatchEvent(new Event(signal));
    air.refresh();
  };
  return {
    location,
    setLocation: chooseLocation,
    saved,
    setSaved,
    mode,
    setMode,
    lang,
    setLang,
    theme,
    setTheme,
    profile,
    setProfile,
    history,
    recordAction,
    goal,
    setGoal,
    resetData,
    ...air,
  };
}
const State = createContext<ReturnType<typeof useAppValue> | null>(null);
export function AerovaProvider({ children }: { children: ReactNode }) {
  const value = useAppValue();
  return <State.Provider value={value}>{children}</State.Provider>;
}
export function useAerova() {
  const state = useContext(State);
  if (!state) throw Error("AerovaProvider required");
  return state;
}
