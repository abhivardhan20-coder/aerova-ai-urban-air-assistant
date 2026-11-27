import { searchLocations } from "@/environment/service";
import { parseQuery, searchQuerySchema } from "@/environment/validation";
import { errorResponse, jsonResponse, rateLimit } from "@/server/http";

export async function GET(request: Request): Promise<Response> {
  const limited = rateLimit(request, "geocode", 45, 60_000);
  if (limited) return limited;
  try {
    const { q } = parseQuery(request, searchQuerySchema);
    return jsonResponse({ locations: await searchLocations(q) });
  } catch (error) {
    return errorResponse(error);
  }
}
