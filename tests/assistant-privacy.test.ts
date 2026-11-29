import { afterEach, describe, expect, it, vi } from "vitest";
import { answerQuestion } from "@/assistant/engine";
import { configuredProvider } from "@/assistant/providers";
import { requestSchema, type AssistantRequest } from "@/assistant/schema";
import { demoEnvironment } from "@/environment/demo";

const location = {
  name: "Delhi",
  region: "Delhi",
  country: "India",
  lat: 28.61,
  lon: 77.21,
  timezone: "Asia/Kolkata",
};
function request(question: string, history: AssistantRequest["history"] = []) {
  return requestSchema.parse({ question, history, location, mode: "demo" });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("assistant outbound privacy", () => {
  it.each([
    ["gemini", { GEMINI_API_KEY: "test-only" }],
    ["ollama", { OLLAMA_MODEL: "fixture" }],
    ["lmstudio", { LM_STUDIO_MODEL: "fixture" }],
  ] as const)(
    "keeps links and medical history out of the %s request",
    async (name, config) => {
      const outbound = vi.fn<typeof fetch>(
        async () => new Response(null, { status: 503 }),
      );
      vi.stubGlobal("fetch", outbound);
      const provider = configuredProvider({
        AEROVA_AI_PROVIDER: name,
        ...config,
      });
      const input = request(
        "How can we plan pickup? https://example.test/event?host=team@example.test&room=Lotus",
        [
          {
            role: "user",
            text: "धुआँ कैसे घटाएँ? www.example.test/invite/team@example.test/Marigold",
          },
          { role: "user", text: "मेरी द\u200cवा का नाम personal-marker है।" },
        ],
      );
      await answerQuestion(
        input,
        async () => demoEnvironment(location),
        provider,
      );

      expect(outbound).toHaveBeenCalledTimes(1);
      const wire = String(outbound.mock.calls[0][1]?.body);
      expect(wire).toContain("How can we plan pickup? [link removed]");
      expect(wire).toContain("धुआँ कैसे घटाएँ? [link removed]");
      expect(wire).not.toMatch(/example\.test|Lotus|Marigold|personal-marker/);
    },
  );

  it.each([
    ["I have ｃｈｅｓｔ ｐａｉｎ", "urgent"],
    ["मुझे किस द\u200cवा की ज़रूरत है?", "guidance"],
  ])("routes %s before forecast or inference", async (question, origin) => {
    const environment = vi.fn(async () => demoEnvironment(location));
    const generate = vi.fn();
    const result = await answerQuestion(request(question), environment, {
      name: "gemini",
      generate,
    });
    expect(result.origin).toBe(origin);
    if (origin === "guidance") expect(result.reason).toBe("medical");
    expect(environment).not.toHaveBeenCalled();
    expect(generate).not.toHaveBeenCalled();
  });
});
