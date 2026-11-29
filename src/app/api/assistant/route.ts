import { handleAssistant } from "@/server/assistant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export function POST(request: Request): Promise<Response> {
  return handleAssistant(request);
}
