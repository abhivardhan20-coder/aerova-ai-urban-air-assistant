import { afterEach, describe, expect, it, vi } from "vitest";
import { gunzipSync } from "node:zlib";
import type { Environment } from "@/environment/types";
import worker from "../scripts/worker";

vi.mock("aerova:assets", async () => {
  const { gzipSync } = await import("node:zlib");
  return {
    default: {
      "/": ["text/html; charset=utf-8", gzipSync("<main>Aerova</main>").toString("base64")],
      "/404": ["text/html; charset=utf-8", gzipSync("<main>Page unavailable</main>").toString("base64")],
      "/_next/static/aerova.js": [
        "application/javascript; charset=utf-8",
        gzipSync("const fixture = true;").toString("base64"),
      ],
    },
  };
});
vi.mock("aerova:headers", () => ({
  default: {
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'self'; script-src 'self' 'sha256-fixture'",
  },
}));

const base = "https://aerova.example";
const demo = "/api/air-quality?lat=28.61&lon=77.21&mode=demo";
const assistantRequest = () =>
  new Request(`${base}/api/assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: base },
    body: JSON.stringify({
      question: "How can I reduce indoor smoke?",
      mode: "demo",
      location: {
        name: "New Delhi",
        region: "Delhi",
        country: "India",
        lat: 28.61,
        lon: 77.21,
        timezone: "Asia/Kolkata",
      },
    }),
  });

function forecastResponse(aqi: number): Response {
  const now = new Date().toISOString();
  return Response.json({
    mode: "live",
    stale: false,
    source: "Test forecast",
    updatedAt: now,
    fetchedAt: now,
    timezone: "UTC",
    aqi,
    pollutants: { pm25: 15, pm10: 35, no2: null, o3: null, so2: null, co: null },
    weather: { temp: 15, humidity: 50, wind: 10 },
    hourly: [],
  } satisfies Environment);
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Worker runtime settings", () => {
  it("isolates Gemini bindings from the Node defaults and an empty Worker environment", async () => {
    vi.stubEnv("AEROVA_AI_PROVIDER", "gemini");
    vi.stubEnv("GEMINI_API_KEY", "node-test-key");
    vi.stubEnv("GEMINI_MODEL", "node-test-model");
    const providerFetch = vi.fn<typeof fetch>(
      async () => new Response(null, { status: 429 }),
    );
    vi.stubGlobal("fetch", providerFetch);

    await worker.fetch(assistantRequest(), {
      AEROVA_AI_PROVIDER: "gemini",
      GEMINI_API_KEY: "worker-test-key",
      GEMINI_MODEL: "worker-test-model",
    });
    await worker.fetch(assistantRequest());
    const unconfigured = await worker.fetch(assistantRequest(), {});
    await worker.fetch(assistantRequest());

    expect(await unconfigured.json()).toMatchObject({
      origin: "guidance",
      reason: "unconfigured",
    });
    expect(
      providerFetch.mock.calls.map(([input, init]) => [
        new URL(String(input)).pathname.split("/").at(-1),
        new Headers(init?.headers).get("x-goog-api-key"),
      ]),
    ).toEqual([
      ["worker-test-model:generateContent", "worker-test-key"],
      ["node-test-model:generateContent", "node-test-key"],
      ["node-test-model:generateContent", "node-test-key"],
    ]);
  });

  it("keeps concurrent forecast backends and cached snapshots separate at the same location", async () => {
    const started = Promise.withResolvers<void>();
    const delayed = Promise.withResolvers<Response>();
    const forecastFetch = vi.fn<typeof fetch>(async (input) => {
      if (new URL(String(input)).hostname === "forecast-one.example") {
        started.resolve();
        return delayed.promise;
      }
      return forecastResponse(210);
    });
    vi.stubGlobal("fetch", forecastFetch);

    const request = () =>
      new Request(`${base}/api/air-quality?lat=31.06&lon=72.26`);
    const one = { AEROVA_FORECAST_ORIGIN: "https://forecast-one.example" };
    const two = { AEROVA_FORECAST_ORIGIN: "https://forecast-two.example" };
    const first = worker.fetch(request(), one);
    await started.promise;
    const second = worker.fetch(request(), two);
    delayed.resolve(forecastResponse(68));
    const [a, b] = await Promise.all([first, second]);
    const cached = await worker.fetch(request(), one);

    expect(await a.json()).toMatchObject({ aqi: 68 });
    expect(await b.json()).toMatchObject({ aqi: 210 });
    expect(await cached.json()).toMatchObject({ aqi: 68 });
    expect(
      forecastFetch.mock.calls.map(([input]) => new URL(String(input)).hostname),
    ).toEqual(["forecast-one.example", "forecast-two.example"]);
  });

  it("keeps configured and public geocoding requests and cached results separate", async () => {
    vi.stubEnv("OPEN_METEO_API_KEY", "node-test-meteo-key");
    const cityFetch = vi.fn<typeof fetch>(async (input) => {
      const url = new URL(String(input));
      return Response.json({
        results: [
          {
            name: url.searchParams.has("apikey")
              ? "Configured Oxford"
              : "Public Oxford",
            country: "United Kingdom",
            latitude: 51.75,
            longitude: -1.26,
            timezone: "Europe/London",
          },
        ],
      });
    });
    vi.stubGlobal("fetch", cityFetch);

    const request = () => new Request(`${base}/api/geocode?q=Oxford`);
    const configured = await worker.fetch(request(), {
      OPEN_METEO_API_KEY: "worker-test-meteo-key",
    });
    const unconfigured = await worker.fetch(request(), {});

    expect(await configured.json()).toMatchObject({
      locations: [{ name: "Configured Oxford" }],
    });
    expect(await unconfigured.json()).toMatchObject({
      locations: [{ name: "Public Oxford" }],
    });
    expect(
      cityFetch.mock.calls.map(([input]) => {
        const url = new URL(String(input));
        return [url.hostname, url.searchParams.get("apikey")];
      }),
    ).toEqual([
      ["customer-geocoding-api.open-meteo.com", "worker-test-meteo-key"],
      ["geocoding-api.open-meteo.com", null],
    ]);
  });
});

describe("Worker API transport", () => {
  it("gives HEAD the GET status and metadata without a body", async () => {
    const get = await worker.fetch(new Request(`${base}${demo}`), {});
    const head = await worker.fetch(
      new Request(`${base}${demo}`, { method: "HEAD" }),
      {},
    );

    expect(await get.json()).toMatchObject({ mode: "demo" });
    expect(head.status).toBe(200);
    expect(head.body).toBeNull();
    expect(Object.fromEntries(head.headers)).toEqual(
      Object.fromEntries(get.headers),
    );
  });

  it.each([
    [demo, "POST", "GET, HEAD"],
    ["/api/geocode?q=Oxford", "DELETE", "GET, HEAD"],
    ["/api/assistant", "GET", "POST"],
    ["/api/assistant", "HEAD", "POST"],
  ])("returns an uncacheable 405 for %s with %s", async (path, method, allow) => {
    const response = await worker.fetch(
      new Request(`${base}${path}`, { method }),
      {},
    );

    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe(allow);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("content-type")).toContain("application/json");
    if (method === "HEAD") expect(response.body).toBeNull();
    else
      expect(await response.json()).toMatchObject({ error: expect.any(String) });
  });
});

describe("Worker page and asset delivery", () => {
  it("serves equivalent gzip and identity assets with immutable cache headers", async () => {
    const path = base + "/_next/static/aerova.js";
    const gzip = await worker.fetch(
      new Request(path, { headers: { "Accept-Encoding": "br, gzip" } }),
      {},
    );
    const identity = await worker.fetch(
      new Request(path, { headers: { "Accept-Encoding": "gzip;q=0" } }),
      {},
    );
    const head = await worker.fetch(
      new Request(path, { method: "HEAD", headers: { "Accept-Encoding": "gzip" } }),
      {},
    );
    expect(gzip.status).toBe(200);
    expect(gzip.headers.get("content-encoding")).toBe("gzip");
    expect(gzip.headers.get("vary")).toBe("Accept-Encoding");
    expect(gzip.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(identity.headers.has("content-encoding")).toBe(false);
    expect(gunzipSync(Buffer.from(await gzip.arrayBuffer())).toString()).toBe(
      await identity.text(),
    );
    expect(head.status).toBe(200);
    expect(head.body).toBeNull();
    expect(Object.fromEntries(head.headers)).toEqual(Object.fromEntries(gzip.headers));
  });

  it("serves the 404 document and adds a distinct CSP nonce to each hosted HTML response", async () => {
    const home = await worker.fetch(new Request(base), {});
    const missing = await worker.fetch(new Request(base + "/unknown-page"), {});
    expect(home.status).toBe(200);
    expect(await home.text()).toBe("<main>Aerova</main>");
    expect(missing.status).toBe(404);
    expect(await missing.text()).toBe("<main>Page unavailable</main>");
    for (const response of [home, missing]) {
      expect(response.headers.get("content-type")).toContain("text/html");
      expect(response.headers.get("cache-control")).toBe("no-cache");
      expect(response.headers.get("content-security-policy")).toMatch(
        /script-src 'self' 'nonce-[a-f0-9]{32}' 'sha256-fixture'/,
      );
    }
    expect(home.headers.get("content-security-policy")).not.toBe(
      missing.headers.get("content-security-policy"),
    );
  });
});
