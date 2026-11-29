import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BoundedCache,
  errorResponse,
  HttpError,
  rateLimit,
  readJsonBody,
  readLimitedJson,
} from "@/server/http";

const url = "https://example.test/api/test";

function vercelRequest(address: string): Request {
  return new Request(url, {
    headers: { "x-vercel-forwarded-for": address },
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("HTTP boundaries", () => {
  it("accepts JSON with a charset and counts decoded request bytes before parsing", async () => {
    const init = {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ q: "हवा" }),
    };
    expect(await readJsonBody(new Request(url, init), 64)).toEqual({
      q: "हवा",
    });
    await expect(
      readJsonBody(new Request(url, init), 12),
    ).rejects.toMatchObject({ status: 413 });
    await expect(
      readJsonBody(
        new Request(url, {
          ...init,
          headers: {
            "content-type": "application/json",
            "content-length": "90",
          },
        }),
        64,
      ),
    ).rejects.toMatchObject({ status: 413 });
  });

  it("rejects unsupported media, malformed JSON and empty bodies", async () => {
    await expect(
      readJsonBody(new Request(url, { method: "POST", body: "content" })),
    ).rejects.toMatchObject({ status: 415 });
    await expect(
      readJsonBody(
        new Request(url, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: "{",
        }),
      ),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      readJsonBody(
        new Request(url, {
          method: "POST",
          headers: { "content-type": "application/json" },
        }),
      ),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("cancels an announced oversized upstream body before reading its first chunk", async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      cancel() {
        cancelled = true;
      },
    });
    const response = new Response(body, {
      headers: { "content-length": "99999" },
    });
    await expect(readLimitedJson(response, 512)).rejects.toMatchObject({
      status: 413,
    });
    expect(cancelled).toBe(true);
  });

  it("rejects invalid declared lengths and malformed UTF-8", async () => {
    const headers = {
      "content-type": "application/json",
      "content-length": "1e3",
    };
    await expect(
      readJsonBody(new Request(url, { method: "POST", headers, body: "{}" })),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      readLimitedJson(new Response(new Uint8Array([0x22, 0xff, 0x22])), 32),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("returns safe errors and prevents intermediary caching", async () => {
    const unavailable = errorResponse(
      new Error("upstream credential or stack"),
    );
    expect(unavailable.status).toBe(503);
    expect(unavailable.headers.get("cache-control")).toContain("no-store");
    expect(await unavailable.text()).not.toContain("credential");
    expect(
      await errorResponse(new HttpError(400, "Check your input.")).json(),
    ).toEqual({ error: "Check your input." });
  });

  it("limits a scope across spoofed forwarding headers off Vercel, then opens the next window", () => {
    vi.stubEnv("VERCEL", "");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-26T12:00:00Z"));
    const first = new Request(url, {
      headers: { "x-forwarded-for": "192.0.2.1" },
    });
    const second = new Request(url, {
      headers: {
        "x-forwarded-for": "192.0.2.2",
        "x-vercel-forwarded-for": "192.0.2.3",
      },
    });
    expect(rateLimit(first, "http-test-rate", 1, 60_000)).toBeNull();
    const blocked = rateLimit(second, "http-test-rate", 1, 60_000);
    expect(blocked?.status).toBe(429);
    expect(blocked?.headers.get("retry-after")).toBe("60");
    expect(rateLimit(second, "http-other-rate", 1, 60_000)).toBeNull();
    vi.setSystemTime(new Date("2026-11-26T12:01:00Z"));
    expect(rateLimit(second, "http-test-rate", 1, 60_000)).toBeNull();
  });

  it("uses the platform-provided client IP on Vercel", () => {
    vi.stubEnv("VERCEL", "1");
    const first = vercelRequest("192.0.2.1");
    const second = vercelRequest("192.0.2.2");
    expect(rateLimit(first, "http-vercel-test", 1, 60_000)).toBeNull();
    expect(rateLimit(second, "http-vercel-test", 1, 60_000)).toBeNull();
    expect(rateLimit(first, "http-vercel-test", 1, 60_000)?.status).toBe(429);
  });

  it("uses the platform-provided client IP in a Cloudflare worker", () => {
    vi.stubEnv("VERCEL", "");
    vi.stubGlobal("navigator", { userAgent: "Cloudflare-Workers" });
    const first = new Request(url, {
      headers: { "cf-connecting-ip": "192.0.2.1" },
    });
    const second = new Request(url, {
      headers: { "cf-connecting-ip": "192.0.2.2" },
    });
    expect(rateLimit(first, "http-cloudflare-test", 1, 60_000)).toBeNull();
    expect(rateLimit(second, "http-cloudflare-test", 1, 60_000)).toBeNull();
    expect(rateLimit(first, "http-cloudflare-test", 1, 60_000)?.status).toBe(429);
  });

  it("shares a quota for missing and invalid platform client addresses", () => {
    vi.stubEnv("VERCEL", "1");
    const scope = "http-invalid-address";
    expect(rateLimit(new Request(url), scope, 1, 60_000)).toBeNull();
    const invalid = ["192.0.2.256", "abcd", ":::1", "192.0.2.1, 192.0.2.2"];
    for (const address of invalid) {
      expect(rateLimit(vercelRequest(address), scope, 1, 60_000)?.status).toBe(
        429,
      );
    }
    expect(rateLimit(vercelRequest("192.0.2.1"), scope, 1, 60_000)).toBeNull();
  });

  it("counts equivalent IPv6 spellings against one quota", () => {
    vi.stubEnv("VERCEL", "1");
    const scope = "http-ipv6";
    expect(rateLimit(vercelRequest("2001:db8::1"), scope, 1, 60_000)).toBeNull();
    expect(
      rateLimit(vercelRequest("2001:0DB8:0:0:0:0:0:1"), scope, 1, 60_000)
        ?.status,
    ).toBe(429);
    expect(rateLimit(vercelRequest("2001:db8::2"), scope, 1, 60_000)).toBeNull();
  });

  it("preserves active quotas at capacity and reuses expired slots", () => {
    vi.stubEnv("VERCEL", "1");
    vi.useFakeTimers({ toFake: ["Date"] });
    const start = Date.parse("2026-11-26T12:00:00Z");
    vi.setSystemTime(start);
    const scope = "http-at-capacity";
    const first = vercelRequest("192.0.2.1");
    expect(rateLimit(first, scope, 1, 60_000)).toBeNull();

    vi.setSystemTime(start + 1000);
    for (let index = 0; index < 2047; index++) {
      const address = `10.0.${Math.floor(index / 256)}.${index % 256}`;
      expect(rateLimit(vercelRequest(address), scope, 1, 60_000)).toBeNull();
    }

    const overflow = vercelRequest("192.0.2.2");
    const fresh = vercelRequest("192.0.2.3");
    expect(rateLimit(overflow, scope, 1, 60_000)).toBeNull();
    const blocked = rateLimit(fresh, scope, 1, 60_000);
    expect(blocked?.status).toBe(429);
    expect(blocked?.headers.get("retry-after")).toBe("60");
    expect(rateLimit(first, scope, 1, 60_000)?.status).toBe(429);
    expect(rateLimit(fresh, "http-capacity-other-route", 1, 60_000)).toBeNull();

    vi.setSystemTime(start + 60_000);
    expect(rateLimit(fresh, scope, 1, 60_000)).toBeNull();
    expect(rateLimit(vercelRequest("10.0.0.1"), scope, 1, 60_000)?.status).toBe(
      429,
    );
    const stillBlocked = rateLimit(overflow, scope, 1, 60_000);
    expect(stillBlocked?.status).toBe(429);
    expect(stillBlocked?.headers.get("retry-after")).toBe("1");
  });

  it("bounds retained cache entries and keeps recently used locations", () => {
    const cache = new BoundedCache<number>(2);
    cache.set("first", 1);
    cache.set("second", 2);
    expect(cache.get("first")).toBe(1);
    cache.set("third", 3);
    expect(cache.get("second")).toBeUndefined();
    expect(cache.get("first")).toBe(1);
  });
});
