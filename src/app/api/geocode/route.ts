import { handleGeocode } from "@/server/geocode";

export function GET(request: Request): Promise<Response> {
  return handleGeocode(request);
}
