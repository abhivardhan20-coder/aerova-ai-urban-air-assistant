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
} from "./http";
import { readRuntimeConfig, type RuntimeConfig } from "./runtime-config";

export async function handleAssistant(
  request: Request,
  config: RuntimeConfig = readRuntimeConfig(),
): Promise<Response> {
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
    const result = await answerQuestion(
      input.data,
      (location, mode) => getEnvironment(location, mode, config),
      configuredProvider(config),
    );
    return jsonResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}
