import { getEnvironment } from "@/environment/service";
import { nearbyPreset } from "@/environment/types";
import { airQuerySchema, parseQuery } from "@/environment/validation";
import { errorResponse, jsonResponse, rateLimit } from "./http";
import { readRuntimeConfig, type RuntimeConfig } from "./runtime-config";

export async function handleAirQuality(
  request: Request,
  config: RuntimeConfig = readRuntimeConfig(),
): Promise<Response> {
  const limited = rateLimit(request, "air-quality", 90, 60_000);
  if (limited) return limited;
  try {
    const { lat, lon, mode, name, timezone } = parseQuery(request, airQuerySchema);
    const preset = nearbyPreset(lat, lon);
    const snapshot = await getEnvironment(
      {
        lat,
        lon,
        name: name ?? preset?.name ?? "Selected location",
        timezone: timezone ?? preset?.timezone ?? "UTC",
        country: "",
        region: "",
      },
      mode,
      config,
    );
    return jsonResponse(snapshot);
  } catch (error) {
    return errorResponse(error);
  }
}
