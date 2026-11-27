export type DataMode = "live" | "demo";

export interface Location {
  name: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
  timezone: string;
}

/** Every AQI uses the US scale. Every pollutant concentration is in µg/m³. */
export interface Environment {
  mode: DataMode;
  stale: boolean;
  source: string;
  /** UTC ISO 8601 validity time of the modeled air estimate. */
  updatedAt: string;
  /** UTC ISO 8601 time the server retrieved the underlying data. */
  fetchedAt: string;
  timezone: string;
  aqi: number | null;
  pollutants: Record<
    "pm25" | "pm10" | "no2" | "o3" | "so2" | "co",
    number | null
  >;
  /** Degrees Celsius, relative humidity in percent and wind speed in km/h. */
  weather: {
    temp: number | null;
    humidity: number | null;
    wind: number | null;
  };
  hourly: { time: string; aqi: number | null; pm25: number | null }[];
}

export const DEFAULT_LOCATION: Location = {
  name: "New Delhi",
  region: "Delhi",
  country: "India",
  lat: 28.61,
  lon: 77.21,
  timezone: "Asia/Kolkata",
};

export const PRESET_LOCATIONS: Location[] = [
  DEFAULT_LOCATION,
  {
    name: "Mumbai",
    region: "Maharashtra",
    country: "India",
    lat: 19.08,
    lon: 72.88,
    timezone: "Asia/Kolkata",
  },
  {
    name: "Bengaluru",
    region: "Karnataka",
    country: "India",
    lat: 12.97,
    lon: 77.59,
    timezone: "Asia/Kolkata",
  },
  {
    name: "Kolkata",
    region: "West Bengal",
    country: "India",
    lat: 22.57,
    lon: 88.36,
    timezone: "Asia/Kolkata",
  },
  {
    name: "Lucknow",
    region: "Uttar Pradesh",
    country: "India",
    lat: 26.85,
    lon: 80.95,
    timezone: "Asia/Kolkata",
  },
  {
    name: "Gurugram",
    region: "Haryana",
    country: "India",
    lat: 28.46,
    lon: 77.03,
    timezone: "Asia/Kolkata",
  },
  {
    name: "London",
    region: "England",
    country: "United Kingdom",
    lat: 51.51,
    lon: -0.13,
    timezone: "Europe/London",
  },
];

export function nearbyPreset(lat: number, lon: number): Location | undefined {
  return PRESET_LOCATIONS.find(
    (city) =>
      Math.abs(city.lat - lat) < 0.12 && Math.abs(city.lon - lon) < 0.12,
  );
}

export const MAX_SNAPSHOT_AGE_MS = 24 * 3_600_000;
export const MAX_CLOCK_SKEW_MS = 15 * 60_000;

export function canReuseLiveSnapshot(
  snapshot: Pick<Environment, "updatedAt" | "fetchedAt">,
  now = Date.now(),
): boolean {
  return [snapshot.updatedAt, snapshot.fetchedAt].every((stamp) => {
    const age = now - Date.parse(stamp);
    return age >= -MAX_CLOCK_SKEW_MS && age < MAX_SNAPSHOT_AGE_MS;
  });
}

/** US EPA AirNow reporting bands, including the beyond-500 Hazardous range. */
export function aqiCategory(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value < 0)
    return "Unavailable";
  const index = Math.round(value);
  if (index <= 50) return "Good";
  if (index <= 100) return "Moderate";
  if (index <= 150) return "Unhealthy for Sensitive Groups";
  if (index <= 200) return "Unhealthy";
  if (index <= 300) return "Very Unhealthy";
  return "Hazardous";
}

export function isTimeZone(value: unknown): value is string {
  if (
    typeof value !== "string" ||
    value.length > 64 ||
    !/^[a-zA-Z][a-zA-Z0-9_+/.-]*$/.test(value)
  )
    return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
