"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { readSessionData, writeSessionData } from "@/browser/storage";
import { objectLike } from "@/domain/shared";
import { fetchLiveAir, liveAirUrl } from "./browser";
import { demoEnvironment } from "./demo";
import {
  canReuseLiveSnapshot,
  LIVE_REFRESH_MS,
  STALE_MODEL_AGE_MS,
  validEnvironment,
  type DataMode,
  type Environment,
  type Location,
} from "./types";

function readSavedAir(key: string): Environment | null {
  try {
    const saved: unknown = JSON.parse(
      readSessionData("last-air") || "null",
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
  writeSessionData("last-air", JSON.stringify({ key, env }));
}

const LIVE_REQUEST_TIMEOUT_MS = 15_000;
const modelFreshFor = (env: Environment) =>
  Date.parse(env.updatedAt) + STALE_MODEL_AGE_MS - Date.now();

export function useAirQuality(location: Location, mode: DataMode) {
  const [result, setResult] = useState<{
    key: string;
    env: Environment | null;
    error: boolean;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const handledRefresh = useRef(0);
  const key = liveAirUrl(location);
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
        const env = await fetchLiveAir(key, request.signal);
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
