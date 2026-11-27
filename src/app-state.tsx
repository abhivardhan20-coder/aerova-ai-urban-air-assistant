"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import {
  DEFAULT_LOCATION,
  canReuseLiveSnapshot,
  type DataMode,
  type Environment,
  type Location,
} from "@/environment/types";
import { demoEnvironment } from "@/environment/demo";
import {
  defaultProfile,
  isAction,
  isLocation,
  isProfile,
  objectLike,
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
const modeGuard = (v: unknown): v is DataMode => v === "demo" || v === "live";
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
export function validEnvironment(v: unknown): v is Environment {
  const measurement = (n: unknown) =>
    n === null || (typeof n === "number" && Number.isFinite(n));
  if (
    !objectLike(v) ||
    !modeGuard(v.mode) ||
    typeof v.stale !== "boolean" ||
    typeof v.source !== "string" ||
    ![v.updatedAt, v.fetchedAt].every(
      (t) => typeof t === "string" && Number.isFinite(Date.parse(t)),
    ) ||
    typeof v.timezone !== "string" ||
    !measurement(v.aqi) ||
    !objectLike(v.pollutants) ||
    !objectLike(v.weather) ||
    !Array.isArray(v.hourly) ||
    v.hourly.length > 300
  )
    return false;
  const pollutants = v.pollutants,
    weather = v.weather;
  try {
    new Intl.DateTimeFormat("en", { timeZone: v.timezone });
  } catch {
    return false;
  }
  return (
    ["pm25", "pm10", "no2", "o3", "so2", "co"].every((k) =>
      measurement(pollutants[k]),
    ) &&
    ["temp", "humidity", "wind"].every((k) => measurement(weather[k])) &&
    v.hourly.every(
      (h) =>
        objectLike(h) &&
        typeof h.time === "string" &&
        Number.isFinite(Date.parse(h.time)) &&
        measurement(h.aqi) &&
        measurement(h.pm25),
    )
  );
}
function useAir(location: Location, mode: DataMode) {
  const [result, setResult] = useState<{
    key: string;
    env: Environment | null;
    error: boolean;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const key = environmentalURL(location, mode);
  const demo = useMemo(
    () => (mode === "demo" ? demoEnvironment(location) : null),
    [mode, location],
  );
  useEffect(() => {
    if (mode === "demo") return;
    const controller = new AbortController();
    const update = async () => {
      try {
        const response = await fetch(key, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw Error();
        const env: unknown = await response.json();
        if (!validEnvironment(env) || env.mode !== "live") throw Error();
        if (!controller.signal.aborted) {
          try {
            sessionStorage.setItem(
              PREFIX + "last-air",
              JSON.stringify({ key, env }),
            );
          } catch {}
          setResult({ key, env, error: false });
        }
      } catch {
        if (controller.signal.aborted) return;
        let env: Environment | null = null;
        try {
          const saved = JSON.parse(
            sessionStorage.getItem(PREFIX + "last-air") || "null",
          );
          if (
            saved?.key === key &&
            validEnvironment(saved.env) &&
            saved.env.mode === "live" &&
            canReuseLiveSnapshot(saved.env)
          )
            env = { ...saved.env, stale: true };
        } catch {}
        setResult({ key, env, error: true });
      }
    };
    void update();
    const timer = window.setInterval(update, 15 * 60 * 1000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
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
  const [mode, setMode] = useStored<DataMode>("mode", "demo", modeGuard);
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
