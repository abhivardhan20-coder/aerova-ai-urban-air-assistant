"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { clearBrowserData, useStored } from "@/browser/storage";
import type { Language } from "@/domain/shared";
import { DEFAULT_LOCATION, isDataMode, type DataMode, type Location } from "@/environment/types";
import { useAirQuality } from "@/environment/useAirQuality";
import {
  defaultProfile,
  isAction,
  isLocation,
  isProfile,
  type ActionEntry,
} from "@/preferences";

export { useStored };
export type { ActionEntry, Profile } from "@/preferences";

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
  const air = useAirQuality(location, mode);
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
    const cleared = clearBrowserData();
    air.refresh();
    return cleared;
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
