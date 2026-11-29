import { validEnvironment, type Environment, type Location } from "./types";

export function liveAirUrl(location: Location): string {
  const query = new URLSearchParams({
    lat: location.lat.toFixed(2),
    lon: location.lon.toFixed(2),
    name: location.name,
    timezone: location.timezone,
    mode: "live",
  });
  return "/api/air-quality?" + query;
}

export async function fetchLiveAir(
  url: string,
  signal: AbortSignal,
): Promise<Environment> {
  const response = await fetch(url, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("The live forecast is unavailable.");
  const snapshot: unknown = await response.json();
  if (!validEnvironment(snapshot) || snapshot.mode !== "live")
    throw new Error("The live forecast response is invalid.");
  return snapshot;
}
