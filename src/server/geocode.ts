import { searchLocations } from "@/environment/service";
import { parseQuery, searchQuerySchema } from "@/environment/validation";
import { errorResponse, jsonResponse, rateLimit } from "./http";
import { readRuntimeConfig, type RuntimeConfig } from "./runtime-config";

export async function handleGeocode(
  request: Request,
  config: RuntimeConfig = readRuntimeConfig(),
): Promise<Response> {
  const limited = rateLimit(request, "geocode", 45, 60_000);
  if (limited) return limited;
  try {
    const { q } = parseQuery(request, searchQuerySchema);
    return jsonResponse({ locations: await searchLocations(q, config) });
  } catch (error) {
    return errorResponse(error);
  }
}
