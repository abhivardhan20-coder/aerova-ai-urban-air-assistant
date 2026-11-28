import { z } from "zod";
import { HttpError, readLimitedJson } from "@/server/http";
import {
  isTimeZone,
  MAX_CLOCK_SKEW_MS,
  MAX_SNAPSHOT_AGE_MS,
  type Environment,
  type Location,
} from "./types";
import { geocodedCitySchema, roundCoordinate } from "./validation";

const endpoints = {
  air: [
    "https://air-quality-api.open-meteo.com/v1/air-quality",
    "https://customer-air-quality-api.open-meteo.com/v1/air-quality",
  ],
  weather: [
    "https://api.open-meteo.com/v1/forecast",
    "https://customer-api.open-meteo.com/v1/forecast",
  ],
  geocode: [
    "https://geocoding-api.open-meteo.com/v1/search",
    "https://customer-geocoding-api.open-meteo.com/v1/search",
  ],
} as const;
const fields = {
  pm25: "pm2_5",
  pm10: "pm10",
  no2: "nitrogen_dioxide",
  o3: "ozone",
  so2: "sulphur_dioxide",
  co: "carbon_monoxide",
} as const;
const hour = 3_600_000;
export const STALE_MODEL_AGE = 2 * hour;

function unavailable(): HttpError {
  return new HttpError(
    503,
    "Environmental data is temporarily unavailable. Please try again.",
  );
}

/** User-controlled values only reach URLSearchParams. Reject redirects at the fetch boundary. */
async function requestProvider(
  endpoint: keyof typeof endpoints,
  params: Record<string, string>,
): Promise<unknown> {
  const key =
    typeof process !== "undefined"
      ? process.env.OPEN_METEO_API_KEY?.trim()
      : undefined;
  const url = new URL(endpoints[endpoint][key ? 1 : 0]);
  const query = new URLSearchParams(params);
  if (key) query.set("apikey", key);
  // Keep the documented comma separators for the forecast variable lists.
  url.search =
    endpoint === "geocode"
      ? query.toString()
      : query.toString().replace(/((?:^|&)(?:current|hourly)=[^&]*)/g, (field) =>
          field.replaceAll("%2C", ","),
        );
  for (let attempt = 0; attempt < 2; attempt++) {
    let response: Response | undefined;
    try {
      response = await fetch(url, {
        signal: AbortSignal.timeout(3200),
        // Workers support manual redirects. Non-OK statuses are rejected below.
        redirect: "manual",
        headers: { "Cache-Control": "no-store" },
        credentials: "omit",
      });
    } catch (error) {
      // A dropped connection or timeout can be retried once.
      if (attempt === 1) {
        console.warn("Open-Meteo transport failed", {
          endpoint,
          error: error instanceof Error ? error.name : "Unknown",
        });
      }
    }
    if (response?.ok) {
      try {
        return await readLimitedJson(response, 256 * 1024);
      } catch (error) {
        console.warn("Open-Meteo response could not be read", {
          endpoint,
          status: error instanceof HttpError ? error.status : undefined,
        });
        throw unavailable();
      }
    }
    if (response) {
      let upstreamReason: string | undefined;
      if (response.status === 400 && endpoint !== "geocode" && !key) {
        const body = record(await readLimitedJson(response, 4096).catch(() => null));
        if (typeof body.reason === "string") {
          upstreamReason = body.reason
            .replaceAll(params.latitude, "[latitude]")
            .replaceAll(params.longitude, "[longitude]")
            .slice(0, 240);
        }
      }
      void response.body?.cancel().catch(() => undefined);
      if ((response.status < 500 && response.status !== 408) || attempt === 1) {
        console.warn("Open-Meteo returned an HTTP error", {
          endpoint,
          status: response.status,
          upstreamReason,
        });
        break;
      }
    }
    if (attempt === 0)
      await new Promise<void>((resolve) => setTimeout(resolve, 150));
  }
  throw unavailable();
}

const object = z.record(z.string(), z.unknown());
function record(value: unknown): Record<string, unknown> {
  const parsed = object.safeParse(value);
  return parsed.success ? parsed.data : {};
}

function quantity(value: unknown, min = 0, max = Infinity): number | null {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
    ? value
    : null;
}

function concentration(value: unknown, unit: unknown): number | null {
  const amount = quantity(value);
  if (amount === null || typeof unit !== "string") return null;
  const canonical = unit.normalize("NFKC").replaceAll(" ", "").toLowerCase();
  if (canonical === "μg/m3" || canonical === "ug/m3") return amount;
  return canonical === "mg/m3" ? quantity(amount * 1000) : null;
}

function usAqi(value: unknown, unit: unknown): number | null {
  const amount = quantity(value);
  if (
    amount === null ||
    typeof unit !== "string" ||
    unit.replace(/[ .]/g, "").toUpperCase() !== "USAQI"
  )
    return null;
  return Math.round(amount);
}

function unixMillis(value: unknown, unit: unknown): number | null {
  if (
    unit !== "unixtime" ||
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value <= 0 ||
    value > 8_640_000_000_000
  )
    return null;
  return value * 1000;
}

function normalizeHourly(
  raw: unknown,
  rawUnits: unknown,
  now: number,
): Environment["hourly"] {
  const series = record(raw);
  const units = record(rawUnits);
  if (!Array.isArray(series.time)) return [];
  const indices = Array.isArray(series.us_aqi) ? series.us_aqi : [];
  const fineParticles = Array.isArray(series.pm2_5) ? series.pm2_5 : [];
  const byTime = new Map<number, Environment["hourly"][number]>();
  series.time.slice(0, 200).forEach((stamp, i) => {
    const time = unixMillis(stamp, units.time);
    if (time === null || time < now - 30 * hour || time > now + 7 * 24 * hour)
      return;
    const existing = byTime.get(time);
    byTime.set(time, {
      time: new Date(time).toISOString(),
      aqi: existing?.aqi ?? usAqi(indices[i], units.us_aqi),
      pm25: existing?.pm25 ?? concentration(fineParticles[i], units.pm2_5),
    });
  });
  const result = [...byTime.values()].sort((a, b) =>
    a.time.localeCompare(b.time),
  );
  return result.some((item) => item.aqi !== null || item.pm25 !== null)
    ? result
    : [];
}

export function normalizeAir(
  raw: unknown,
  fallbackZone: string,
  now: number,
): Environment {
  const data = record(raw);
  if (data.error) throw unavailable();
  const current = record(data.current);
  const units = record(data.current_units);
  const hourly = normalizeHourly(data.hourly, data.hourly_units, now);
  // If an upstream response omits current conditions, only use a modeled hour already in effect.
  const latest =
    data.current == null
      ? hourly.findLast(
          (entry) =>
            Date.parse(entry.time) <= now &&
            Date.parse(entry.time) > now - hour,
        )
      : undefined;
  const time = latest
    ? Date.parse(latest.time)
    : unixMillis(current.time, units.time);
  if (
    time === null ||
    time > now + MAX_CLOCK_SKEW_MS ||
    now - time >= MAX_SNAPSHOT_AGE_MS
  )
    throw unavailable();
  const pollutant = (field: keyof typeof fields) =>
    concentration(current[fields[field]], units[fields[field]]);
  const pollutants = {
    pm25: latest?.pm25 ?? pollutant("pm25"),
    pm10: pollutant("pm10"),
    no2: pollutant("no2"),
    o3: pollutant("o3"),
    so2: pollutant("so2"),
    co: pollutant("co"),
  };
  const aqi = latest?.aqi ?? usAqi(current.us_aqi, units.us_aqi);
  if (
    aqi === null &&
    Object.values(pollutants).every((value) => value === null) &&
    hourly.length === 0
  )
    throw unavailable();
  return {
    mode: "live",
    source: "Open-Meteo · Copernicus CAMS model estimates",
    stale: now - time > STALE_MODEL_AGE,
    timezone: isTimeZone(data.timezone) ? data.timezone : fallbackZone,
    updatedAt: new Date(time).toISOString(),
    fetchedAt: new Date(now).toISOString(),
    aqi,
    pollutants,
    hourly,
    weather: { temp: null, humidity: null, wind: null },
  };
}

function normalizeWeather(raw: unknown, now: number): Environment["weather"] {
  const data = record(raw);
  const values = record(data.current);
  const units = record(data.current_units);
  const time = unixMillis(values.time, units.time);
  if (
    data.error ||
    time === null ||
    now - time > STALE_MODEL_AGE ||
    time > now + MAX_CLOCK_SKEW_MS
  )
    return { temp: null, humidity: null, wind: null };
  return {
    temp:
      units.temperature_2m === "°C"
        ? quantity(values.temperature_2m, -100, 70)
        : null,
    humidity:
      units.relative_humidity_2m === "%"
        ? quantity(values.relative_humidity_2m, 0, 100)
        : null,
    wind:
      units.wind_speed_10m === "km/h" ? quantity(values.wind_speed_10m) : null,
  };
}

export async function fetchLiveEnvironment(
  location: Location,
): Promise<Environment> {
  const common = {
    latitude: String(roundCoordinate(location.lat)),
    longitude: String(roundCoordinate(location.lon)),
    timezone: "auto",
    timeformat: "unixtime",
  };
  const [air, weather] = await Promise.all([
    requestProvider("air", {
      ...common,
      current: ["us_aqi", ...Object.values(fields)].join(","),
      hourly: "us_aqi,pm2_5",
      forecast_days: "4",
    }),
    requestProvider("weather", {
      ...common,
      current: "temperature_2m,relative_humidity_2m,wind_speed_10m",
      temperature_unit: "celsius",
      wind_speed_unit: "kmh",
      forecast_days: "1",
    }).catch(() => null),
  ]);
  const now = Date.now();
  const snapshot = normalizeAir(air, location.timezone, now);
  return { ...snapshot, weather: normalizeWeather(weather, now) };
}

const searchResult = z.object({
  results: z.array(z.unknown()).max(100).optional(),
  error: z.literal(false).optional(),
  generationtime_ms: z.number().optional(),
});

export async function fetchLocations(query: string): Promise<Location[]> {
  const raw = await requestProvider("geocode", {
    name: query,
    count: "8",
    format: "json",
    language: "en",
  });
  const parsed = searchResult.safeParse(raw);
  if (
    !parsed.success ||
    (!parsed.data.results && parsed.data.generationtime_ms === undefined)
  )
    throw unavailable();
  const locations: Location[] = [];
  const seen = new Set<string>();
  for (const item of parsed.data.results ?? []) {
    const result = geocodedCitySchema.safeParse(item);
    if (!result.success) continue;
    const city = result.data;
    const lat = roundCoordinate(city.latitude);
    const lon = roundCoordinate(city.longitude);
    const key = [city.name, lat, lon].join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    locations.push({
      name: city.name,
      region: city.admin1 ?? "",
      country: city.country ?? city.country_code ?? "",
      lat,
      lon,
      timezone: city.timezone,
    });
    if (locations.length === 8) break;
  }
  if (parsed.data.results?.length && !locations.length) throw unavailable();
  return locations;
}
