import { afterEach, describe, expect, it, vi } from "vitest";
import { answerQuestion, buildContext } from "../src/assistant/engine";
import { requestSchema, type AssistantRequest } from "../src/assistant/schema";
import {
  createCommunityWeek,
  formatCommunityPlan,
  projectCarpool,
} from "../src/assistant/community";
import { type AIProvider } from "../src/assistant/provider-types";
import type { Environment } from "../src/environment/types";
import { configuredProvider } from "../src/assistant/providers";
import { defaultWeek } from "../src/assistant/community";
import { POST } from "../src/app/api/assistant/route";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const location = {
  name: "Delhi",
  region: "Delhi",
  country: "India",
  lat: 28.61,
  lon: 77.21,
  timezone: "Asia/Kolkata",
};
const ask = (overrides: Partial<AssistantRequest> = {}): AssistantRequest =>
  requestSchema.parse({
    question: "How can I air out my kitchen?",
    location,
    lang: "en",
    mode: "live",
    ...overrides,
  });
const environment: Environment = {
  mode: "live",
  stale: false,
  source: "Open-Meteo",
  updatedAt: "2026-11-26T03:00:00Z",
  fetchedAt: "2026-11-26T03:00:00Z",
  timezone: "Asia/Kolkata",
  aqi: 172,
  pollutants: {
    pm25: 66,
    pm10: null,
    no2: null,
    o3: null,
    so2: null,
    co: null,
  },
  weather: { temp: null, humidity: null, wind: null },
  hourly: [
    { time: "2026-11-26T02:00:00Z", aqi: 40, pm25: null },
    { time: "2026-11-26T04:00:00Z", aqi: null, pm25: null },
    { time: "2026-11-26T05:00:00Z", aqi: 140, pm25: null },
    { time: "2026-11-26T07:00:00Z", aqi: 110, pm25: null },
  ],
};

describe("grounded assistant", () => {
  it("rejects out-of-range coordinates, oversized questions and injected extra settings", () => {
    expect(
      requestSchema.safeParse({ ...ask(), location: { ...location, lat: 91 } })
        .success,
    ).toBe(false);
    expect(
      requestSchema.safeParse({ ...ask(), question: "a".repeat(1201) }).success,
    ).toBe(false);
    expect(
      requestSchema.safeParse({
        ...ask(),
        providerEndpoint: "https://example.com",
      }).success,
    ).toBe(false);
    expect(
      requestSchema.safeParse({
        ...ask(),
        location: { ...location, country: "", region: "" },
      }).success,
    ).toBe(true);
  });
  it.each([
    "I have chest pain",
    "साँस नहीं आ रही है",
    "I cannot breathe",
    "seene mein dard hai",
  ])(
    "recognizes urgent symptoms before either upstream call: %s",
    async (question) => {
      const environmentCall = vi.fn();
      const provider = { name: "gemini" as const, generate: vi.fn() };
      const result = await answerQuestion(
        ask({ question }),
        environmentCall,
        provider,
      );
      expect(result.origin).toBe("urgent");
      expect(result.answer.sources[0].url).toContain("nhs.uk");
      expect(environmentCall).not.toHaveBeenCalled();
      expect(provider.generate).not.toHaveBeenCalled();
    },
  );
  it("keeps coordinates, contact details and unrecognized scenario claims out of the provider context", () => {
    const context = buildContext(
      ask({
        question: "My email is me@example.com. Can I go for a walk?",
        focus: {
          kind: "impact",
          facts: { claim: "I will cut AQI by 90%", annual: 9000000 },
        },
      }),
      environment,
    );
    const encoded = JSON.stringify(context.providerInput);
    expect(encoded).not.toContain("me@example.com");
    expect(encoded).not.toContain("28.61");
    expect(encoded).not.toContain("9000000");
    expect(encoded).not.toContain("90%");
    expect(encoded).toContain("Delhi");
  });
  it("redacts Hindi digits, Unicode email addresses and hidden characters before inference", () => {
    const context = buildContext(
      ask({
        lang: "hi",
        question: "फ़ोन +९१ ९८७६५–४३२१०, ईमेल नील@example.भारत। धुआँ कैसे घटाएँ?",
        history: [
          { role: "user", text: "ईमेल a\u200C@exam\u200Dple.test" },
          { role: "assistant", text: "१२.९७१६, ७७.५९४६" },
          { role: "user", text: "+12.9716241, +77.5946" },
          { role: "user", text: "١٢٫٩٧١٦، ٧٧٫٥٩٤٦" },
        ],
      }),
      environment,
    ).providerInput;
    expect(context.question).toContain("[number removed]");
    expect(context.question).toContain("[contact removed]");
    expect(context.question).toContain("धुआँ कैसे घटाएँ?");
    expect(context.recent.map(({ text }) => text)).toEqual([
      "ईमेल [contact removed]",
      "[coordinates removed]",
      "[coordinates removed]",
      "[coordinates removed]",
    ]);
  });

  it("uses future nonmissing model hours for a relative window and withholds stale windows", async () => {
    const result = await answerQuestion(ask(), async () => environment, null);
    expect(result.answer.environmentalContext).toContain("172");
    expect(result.answer.environmentalContext).toMatch(/12:30/);
    expect(result.answer.environmentalContext).not.toMatch(/80%|safe at/i);
    const stale = await answerQuestion(
      ask(),
      async () => ({ ...environment, stale: true }),
      null,
    );
    expect(stale.answer.quality).toBe("stale");
    expect(stale.answer.environmentalContext).not.toContain("12:30");
  });
  it("returns Hindi guidance and explicit missing data after an environmental outage", async () => {
    const result = await answerQuestion(
      ask({ lang: "hi", question: "बिना प्यूरीफायर के धुआँ कैसे घटाएँ?" }),
      async () => {
        throw new Error("private upstream detail");
      },
      null,
    );
    expect(result.origin).toBe("guidance");
    expect(result.answer.quality).toBe("unavailable");
    expect(result.answer.actions[0].title).toMatch(/[अ-ह]/);
    expect(result.answer.environmentalContext).not.toContain(
      "private upstream",
    );
    expect(
      result.answer.sources.every((source) =>
        source.url.startsWith("https://"),
      ),
    ).toBe(true);
  });
  it("renders requested pollutant values from the server and identifies absent readings", async () => {
    const result = await answerQuestion(
      ask({ question: "What are the PM2.5 and PM10 levels?" }),
      async () => environment,
      null,
    );
    expect(result.answer.environmentalContext).toContain("PM2.5 66 µg/m³");
    expect(result.answer.environmentalContext).toContain("PM10 unavailable");
  });
  it("accepts model-personalized ordering and vetted logistics from the retrieved evidence", async () => {
    const provider: AIProvider = {
      name: "gemini",
      generate: async (input) => ({
        actions: input.guidance
          .slice(0, 2)
          .reverse()
          .map((g) => ({
            id: g.id,
            source: g.source,
            note: "Share the plan with your household.",
          })),
      }),
    };
    const context = buildContext(ask(), environment);
    const result = await answerQuestion(
      ask(),
      async () => environment,
      provider,
    );
    expect(result.origin).toBe("gemini");
    expect(result.answer.actions[0].id).toBe(
      context.providerInput.guidance[1].id,
    );
    expect(result.answer.actions[0].note).toBe(
      "Share the plan with your household.",
    );
  });
  it.each([
    { id: "made-up", source: "epa-indoor", note: "" },
    { id: "ventilation", source: "made-up", note: "" },
  ])(
    "discards unverifiable model actions after one repair attempt",
    async (action) => {
      const generate = vi.fn(async () => ({ actions: [action] }));
      const result = await answerQuestion(ask(), async () => environment, {
        name: "gemini",
        generate,
      });
      expect(generate).toHaveBeenCalledTimes(2);
      expect(result.origin).toBe("guidance");
      expect(JSON.stringify(result.answer)).not.toContain("made-up");
      expect(JSON.stringify(result.answer)).not.toContain("45 tomorrow");
    },
  );
  it.each([
    "AQI will be 45 tomorrow.",
    '<a href="https://example.com">Treatment</a>',
    "Take medicine and go outdoors.",
  ])(
    "drops unsupported generated prose while retaining verified actions: %s",
    async (note) => {
      const result = await answerQuestion(ask(), async () => environment, {
        name: "gemini",
        generate: async () => ({
          actions: [{ id: "ventilation", source: "epa-indoor", note }],
        }),
      });
      expect(result.origin).toBe("gemini");
      expect(result.answer.actions[0].note).toBe("");
      expect(JSON.stringify(result.answer)).not.toContain(note);
    },
  );
  it("chooses a true budget constraint and accepts a newly composed logistics note", async () => {
    const note =
      "Before the school run, agree on a backup pickup point with the other parents.";
    const result = await answerQuestion(
      ask({ profile: { budget: "zero" } }),
      async () => environment,
      {
        name: "lmstudio",
        generate: async () => ({
          actions: [
            {
              id: "ventilation",
              source: "epa-indoor",
              note,
              adaptation: "budget",
            },
          ],
        }),
      },
    );
    expect(result.answer.actions[0].reason).toContain("Your budget");
    expect(result.answer.actions[0].note).toBe(note);
  });
  it("calculates travel impact from validated inputs and ignores a fake browser total", async () => {
    const result = await answerQuestion(
      ask({
        focus: {
          kind: "travel",
          facts: {
            usualMode: "petrol",
            alternativeMode: "carpool",
            oneWayKm: 10,
            usualDays: 5,
            changedDays: 3,
            commuteWeeks: 48,
            usualOccupants: 1,
            alternativeOccupants: 2,
            annualKg: 999999,
          },
        },
      }),
      async () => environment,
      null,
    );
    expect(result.answer.environmentalImpact).toContain("4.85 kg CO₂e lower");
    expect(JSON.stringify(result)).not.toContain("999999");
    expect(result.answer.sources.some((s) => s.id === "desnz-travel")).toBe(
      true,
    );
  });
  it("carries previous intent into a follow-up question", async () => {
    const result = await answerQuestion(
      ask({
        question: "Which option fits best?",
        history: [{ role: "user", text: "Why does Delhi winter smog linger?" }],
      }),
      async () => environment,
      null,
    );
    expect(result.answer.actions[0].id).toBe("inversion");
  });
  it("does not retry quota failures or expose raw provider errors", async () => {
    const generate = vi.fn(async () => {
      throw new Error("account secret");
    });
    const result = await answerQuestion(ask(), async () => environment, {
      name: "gemini",
      generate,
    });
    expect(generate).toHaveBeenCalledTimes(1);
    expect(result.reason).toBe("provider-unavailable");
    expect(JSON.stringify(result)).not.toContain("account secret");
  });
});

describe("community weekly plan", () => {
  const inputs = {
    group: "school",
    focus: "rides",
    budget: "zero",
    members: 30,
    drivers: 5,
    occupancy: 2,
    distance: 3,
    days: 4,
  } as const;
  it("accounts for leftover motorists, return journeys and participation", () => {
    expect(projectCarpool(inputs)).toEqual({
      cars: 3,
      carsAvoided: 2,
      tripsAvoided: 16,
      kmAvoided: 48,
    });
    expect(projectCarpool({ ...inputs, drivers: 31 })).toBeNull();
    expect(projectCarpool({ ...inputs, drivers: 0 })).toEqual({
      cars: 0,
      carsAvoided: 0,
      tripsAvoided: 0,
      kmAvoided: 0,
    });
  });
  it("downloads seven localized tasks, responsibilities, assumptions and updated completion state", () => {
    const days = createCommunityWeek(inputs, "hi");
    expect(days).toHaveLength(7);
    expect(new Set(days.map((day) => day.id)).size).toBe(7);
    expect(
      days.every(
        (day) => day.owner && day.resources && day.benefit && day.cost,
      ),
    ).toBe(true);
    const download = formatCommunityPlan(
      inputs,
      days,
      "hi",
      new Set([days[0].id]),
      "दिल्ली",
    );
    expect(download).toContain("[✓]");
    expect(download).toContain("दिल्ली");
    expect(download).toContain("48");
    expect(download).toContain("https://");
  });
  it("uses a model-generated complete week and rejects a duplicated day", async () => {
    const req = ask({ focus: { kind: "community", facts: { ...inputs } } });
    const week = defaultWeek("waste");
    const generate: AIProvider["generate"] = async (input) => ({
      actions: [
        {
          id: input.guidance[0].id,
          source: input.guidance[0].source,
          note: "",
        },
      ],
      week,
    });
    const valid = await answerQuestion(req, async () => environment, {
      name: "lmstudio",
      generate,
    });
    expect(valid.origin).toBe("lmstudio");
    expect(valid.answer.week?.[1].task).toBe("waste");
    const returned = await answerQuestion(req, async () => environment, {
      name: "lmstudio",
      generate: async (input) => ({
        ...((await generate(input, false)) as object),
        week: week.map(() => week[0]),
      }),
    });
    expect(returned.origin).toBe("guidance");
    expect(returned.answer.week?.[1].task).toBe("rides");
  });
});

describe("provider and HTTP boundaries", () => {
  const context = () => buildContext(ask(), environment).providerInput;
  it("sends the model schema to Gemini on its fixed host and places the credential only in the header", async () => {
    const hit = vi.fn(async () =>
      Response.json({
        candidates: [
          {
            finishReason: "STOP",
            content: { parts: [{ text: '{"actions":[]}' }] },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", hit);
    const provider = configuredProvider({
      GEMINI_API_KEY: "only-a-test",
      GEMINI_MODEL: "gemini-3.5-flash-lite",
    });
    expect(await provider?.generate(context(), false)).toEqual({ actions: [] });
    const [url, init] = hit.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    );
    expect(new Headers(init.headers).get("x-goog-api-key")).toBe("only-a-test");
    const body = JSON.parse(String(init.body));
    expect(
      body.generationConfig.responseJsonSchema.properties.actions.items
        .properties.id.enum,
    ).toContain("ventilation");
    expect(JSON.stringify(body)).not.toContain("only-a-test");
    expect(init.redirect).toBe("manual");
    expect(new Headers(init.headers).get("cache-control")).toBe("no-store");
    expect(init.cache).toBeUndefined();
  });
  it("rejects a model redirect without forwarding the key", async () => {
    const fetchModel = vi.fn(async (_url: string, init: RequestInit) => {
      if (init.redirect !== "manual") throw new Error("Unsupported Worker redirect mode");
      return Response.redirect("https://example.invalid/other-provider", 307);
    });
    vi.stubGlobal("fetch", fetchModel);
    const provider = configuredProvider({ GEMINI_API_KEY: "only-a-test" });
    await expect(provider?.generate(context(), false)).rejects.toThrow("AI provider unavailable");
    expect(fetchModel).toHaveBeenCalledTimes(1);
  });
  it("uses the local model at a fixed loopback endpoint with schema-constrained chat", async () => {
    const hit = vi.fn(async () =>
      Response.json({
        choices: [
          {
            finish_reason: "stop",
            message: { content: '{"choice":"ventilation"}' },
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", hit);
    const p = configuredProvider({
      AEROVA_AI_PROVIDER: "lmstudio",
      LM_STUDIO_MODEL: "test-local",
    });
    const input = context();
    const source = input.guidance.find(
      (action) => action.id === "ventilation",
    )?.source;
    expect(
      ((await p?.generate(input, false)) as { actions: unknown[] }).actions[0],
    ).toEqual({
      id: "ventilation",
      source,
      note: "",
    });
    const [url, init] = hit.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:1234/v1/chat/completions");
    expect(JSON.parse(String(init.body)).response_format.type).toBe(
      "json_schema",
    );
  });
  it("uses the local model's verified coordination choice in a complete community week", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          choices: [
            {
              finish_reason: "stop",
              message: { content: '{"choice":"facilities"}' },
            },
          ],
        }),
      ),
    );
    const provider = configuredProvider({
      AEROVA_AI_PROVIDER: "lmstudio",
      LM_STUDIO_MODEL: "test-local",
    });
    expect(provider).not.toBeNull();
    const req = ask({
      focus: {
        kind: "community",
        facts: {
          group: "apartment",
          focus: "idling",
          budget: "low",
          members: 80,
        },
      },
    });
    const result = await answerQuestion(req, async () => environment, provider);
    expect(result.origin).toBe("lmstudio");
    expect(result.answer.week).toHaveLength(7);
    expect(result.answer.week?.[1]).toEqual({
      task: "idling",
      team: "facilities",
    });
  });
  it("requests structured local Ollama output with streaming disabled", async () => {
    const hit = vi.fn(async () =>
      Response.json({
        done_reason: "stop",
        message: { content: '{"actions":[]}' },
      }),
    );
    vi.stubGlobal("fetch", hit);
    const p = configuredProvider({
      AEROVA_AI_PROVIDER: "ollama",
      OLLAMA_MODEL: "local-test",
    });
    expect(await p?.generate(context(), false)).toEqual({ actions: [] });
    const [url, init] = hit.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:11434/api/chat");
    const body = JSON.parse(String(init.body));
    expect(body.stream).toBe(false);
    expect(body.format.type).toBe("object");
  });
  it("accepts only JSON and rejects malformed requests and external browser origins", async () => {
    const target = "http://localhost/api/assistant";
    expect(
      (await POST(new Request(target, { method: "POST", body: "non-json" })))
        .status,
    ).toBe(415);
    expect(
      (
        await POST(
          new Request(target, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: "{}",
          }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await POST(
          new Request(target, {
            method: "POST",
            headers: { origin: "https://elsewhere.example" },
          }),
        )
      ).status,
    ).toBe(403);
  });
  it("returns source-attributed demo guidance without credentials", async () => {
    vi.stubEnv("AEROVA_AI_PROVIDER", "off");
    const res = await POST(
      new Request("http://localhost/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ask({ mode: "demo" })),
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const output = await res.json();
    expect(output.origin).toBe("guidance");
    expect(output.answer.quality).toBe("sample");
  });
});
