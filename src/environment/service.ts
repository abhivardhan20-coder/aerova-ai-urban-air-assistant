import { BoundedCache, HttpError, readLimitedJson } from "@/server/http";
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

async function fetchForecastFromBackend(
  origin: string,
  location: Location,
): Promise<Environment> {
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
    signal: AbortSignal.timeout(10_000),
    redirect: "manual",
    credentials: "omit",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    void response.body?.cancel().catch(() => undefined);
    throw new Error("Forecast backend unavailable");
  }
  const snapshot = await readLimitedJson(response, 256 * 1024);
  if (
    !validEnvironment(snapshot) ||
    snapshot.mode !== "live" ||
    !canReuseLiveSnapshot(snapshot)
  )
    throw new Error("Invalid forecast snapshot");
  return snapshot;
}

export async function getEnvironment(
  location: Location,
  mode: DataMode,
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
  const key = [
    roundCoordinate(location.lat),
    roundCoordinate(location.lon),
    location.timezone,
  ].join("|");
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
      const origin = process.env.AEROVA_FORECAST_ORIGIN?.trim();
      const snapshot = origin
        ? await fetchForecastFromBackend(origin, location)
        : await fetchLiveEnvironment(location);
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

export async function searchLocations(query: string): Promise<Location[]> {
  const parsed = searchSchema.safeParse(query);
  if (!parsed.success)
    throw new HttpError(
      400,
      "Enter a city or locality using 2 to 80 characters.",
    );
  // Avoid retaining raw user-supplied search strings as cache keys.
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(parsed.data.toLowerCase()),
  );
  const key = Array.from(new Uint8Array(digest)).join(".");
  const cached = cityCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < day) return cached.locations;
  return coalesce(cityPending, key, async () => {
    try {
      const locations = await fetchLocations(parsed.data);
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
