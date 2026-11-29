import { handleAirQuality } from "@/server/air-quality";

export function GET(request: Request): Promise<Response> {
  return handleAirQuality(request);
}
