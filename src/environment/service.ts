import { BoundedCache, HttpError } from "@/server/http";
import { demoEnvironment } from "./demo";
import {
  fetchLiveEnvironment,
  fetchLocations,
  STALE_MODEL_AGE,
} from "./open-meteo";
import {
  canReuseLiveSnapshot,
  isTimeZone,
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
      now - Date.parse(cached.snapshot.updatedAt) > STALE_MODEL_AGE;
    return { ...cached.snapshot, stale };
  }
  try {
    return await coalesce(airPending, key, async () => {
      const snapshot = await fetchLiveEnvironment(location);
      if (
        cached &&
        cached.snapshot.updatedAt > snapshot.updatedAt &&
        canReuseLiveSnapshot(cached.snapshot)
      ) {
        throw new Error("Older model timestamp");
      }
      airCache.set(key, { snapshot, refreshAt: Date.now() + 15 * minute });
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
