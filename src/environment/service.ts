import { BoundedCache, HttpError, readLimitedJson } from "@/server/http";
import { readRuntimeConfig, type RuntimeConfig } from "@/server/runtime-config";
import { demoEnvironment } from "./demo";
import { fetchLiveEnvironment, fetchLocations } from "./open-meteo";
import {
  LIVE_REFRESH_MS,
  STALE_MODEL_AGE_MS,
  canReuseLiveSnapshot,
  isTimeZone,
  validEnvironment,
  type DataMode,
  type Environment,
  type Location,
} from "./types";
import {
  latitudeSchema,
  longitudeSchema,
  roundCoordinate,
  searchSchema,
} from "./validation";

const minute = 60_000;
const day = 24 * 60 * minute;
const airCache = new BoundedCache<{ snapshot: Environment; refreshAt: number }>(
  256,
);
const cityCache = new BoundedCache<{
  locations: Location[];
  fetchedAt: number;
}>(256);
const airPending = new Map<string, Promise<Environment>>();
const cityPending = new Map<string, Promise<Location[]>>();

// Hash upstream settings and search text before using them in cache keys.
async function hashKey(parts: (string | number | null)[]): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify(parts)),
  );
  return Array.from(new Uint8Array(digest)).join(".");
}

function coalesce<T>(
  pending: Map<string, Promise<T>>,
  key: string,
  load: () => Promise<T>,
): Promise<T> {
  const existing = pending.get(key);
  if (existing) return existing;
  if (pending.size >= 48)
    throw new HttpError(503, "The service is busy. Please try again shortly.");
  const work = load().finally(() => {
    pending.delete(key);
  });
  pending.set(key, work);
  return work;
}

async function fetchLiveForecast(
  origin: string | null,
  location: Location,
  apiKey: string | null,
): Promise<Environment> {
  if (!origin) return fetchLiveEnvironment(location, apiKey);

  const url = new URL("/api/air-quality", origin);
  if (url.protocol !== "https:" || url.username || url.password)
    throw new Error("Invalid forecast backend origin");
  url.search = new URLSearchParams({
    lat: String(roundCoordinate(location.lat)),
    lon: String(roundCoordinate(location.lon)),
    timezone: location.timezone,
    mode: "live",
  }).toString();
  const response = await fetch(url.href, {
    // Reserve time for two 3.2s direct attempts before the browser's 15s deadline.
    signal: AbortSignal.timeout(7000),
    redirect: "manual",
    credentials: "omit",
    headers: { Accept: "application/json" },
  }).catch(() => null);
  if (response?.ok) {
    const snapshot = await readLimitedJson(response, 256 * 1024).catch(
      () => null,
    );
    if (
      validEnvironment(snapshot) &&
      snapshot.mode === "live" &&
      canReuseLiveSnapshot(snapshot)
    )
      return snapshot;
  } else if (response) {
    void response.body?.cancel().catch(() => undefined);
    if (response.status < 500 && response.status !== 408)
      throw new Error("Forecast backend unavailable");
  }
  return fetchLiveEnvironment(location, apiKey);
}

export async function getEnvironment(
  location: Location,
  mode: DataMode,
  config: RuntimeConfig = readRuntimeConfig(),
): Promise<Environment> {
  if (
    !latitudeSchema.safeParse(location.lat).success ||
    !longitudeSchema.safeParse(location.lon).success ||
    !isTimeZone(location.timezone)
  ) {
    throw new HttpError(400, "Check the location coordinates and timezone.");
  }
  if (mode === "demo") return demoEnvironment(location);
  if (mode !== "live") throw new HttpError(400, "Select live or demo data.");
  const origin = config.AEROVA_FORECAST_ORIGIN?.trim() || null;
  const apiKey = config.OPEN_METEO_API_KEY?.trim() || null;
  const coordinates = [
    roundCoordinate(location.lat),
    roundCoordinate(location.lon),
    location.timezone,
  ];
  const key =
    origin || apiKey
      ? await hashKey([...coordinates, origin, apiKey])
      : coordinates.join("|");
  const cached = airCache.get(key);
  const now = Date.now();
  if (
    cached &&
    now < cached.refreshAt &&
    canReuseLiveSnapshot(cached.snapshot, now)
  ) {
    const stale =
      cached.snapshot.stale ||
      now - Date.parse(cached.snapshot.updatedAt) > STALE_MODEL_AGE_MS;
    return { ...cached.snapshot, stale };
  }
  try {
    return await coalesce(airPending, key, async () => {
      const snapshot = await fetchLiveForecast(origin, location, apiKey);
      if (
        cached &&
        cached.snapshot.updatedAt > snapshot.updatedAt &&
        canReuseLiveSnapshot(cached.snapshot)
      ) {
        throw new Error("Older model timestamp");
      }
      airCache.set(key, { snapshot, refreshAt: Date.now() + LIVE_REFRESH_MS });
      return snapshot;
    });
  } catch {
    if (cached && canReuseLiveSnapshot(cached.snapshot)) {
      const stale = { ...cached.snapshot, stale: true };
      airCache.set(key, { snapshot: stale, refreshAt: Date.now() + minute });
      return stale;
    }
    throw new HttpError(
      503,
      "Live air quality is unavailable for this location. Please try again.",
    );
  }
}

export async function searchLocations(
  query: string,
  config: RuntimeConfig = readRuntimeConfig(),
): Promise<Location[]> {
  const parsed = searchSchema.safeParse(query);
  if (!parsed.success)
    throw new HttpError(
      400,
      "Enter a city or locality using 2 to 80 characters.",
    );
  const apiKey = config.OPEN_METEO_API_KEY?.trim() || null;
  const key = await hashKey([parsed.data.toLowerCase(), apiKey]);
  const cached = cityCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < day) return cached.locations;
  return coalesce(cityPending, key, async () => {
    try {
      const locations = await fetchLocations(parsed.data, apiKey);
      cityCache.set(key, { locations, fetchedAt: Date.now() });
      return locations;
    } catch {
      if (cached && Date.now() - cached.fetchedAt < 7 * day)
        return cached.locations;
      throw new HttpError(
        503,
        "City search is temporarily unavailable. Choose a saved city or try again.",
      );
    }
  });
}
