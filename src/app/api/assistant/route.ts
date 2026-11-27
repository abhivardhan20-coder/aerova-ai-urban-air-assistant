import { answerQuestion } from "@/assistant/engine";
import { configuredProvider } from "@/assistant/providers";
import { requestSchema } from "@/assistant/schema";
import { getEnvironment } from "@/environment/service";
import {
  errorResponse,
  HttpError,
  jsonResponse,
  rateLimit,
  readJsonBody,
} from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request): Promise<Response> {
  try {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin)
      throw new HttpError(403, "Use the assistant from this site.");
    const limited = rateLimit(request, "assistant", 12, 60_000);
    if (limited) return limited;
    const input = requestSchema.safeParse(await readJsonBody(request, 16_384));
    if (!input.success)
      throw new HttpError(
        400,
        "Check the question, profile and selected location.",
      );
    return jsonResponse(
      await answerQuestion(input.data, getEnvironment, configuredProvider()),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
