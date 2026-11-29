import { afterEach, describe, expect, it, vi } from "vitest";
import { aqiCategory, DEFAULT_LOCATION } from "@/environment/types";
import { demoEnvironment } from "@/environment/demo";
import { normalizeAir } from "@/environment/open-meteo";
import { getEnvironment, searchLocations } from "@/environment/service";
import { GET as airQuality } from "@/app/api/air-quality/route";
import { GET as geocode } from "@/app/api/geocode/route";

const currentTime = Date.parse("2026-11-26T02:00:00Z") / 1000;
const requestTime = new Date("2026-11-26T02:30:00Z");
const air = {
  latitude: 28.6,
  longitude: 77.2,
  timezone: "Asia/Kolkata",
  utc_offset_seconds: 19800,
  current_units: {
    time: "unixtime",
    interval: "seconds",
    us_aqi: "USAQI",
    pm2_5: "μg/m³",
    pm10: "μg/m³",
    carbon_monoxide: "mg/m³",
    sulphur_dioxide: "μg/m³",
    nitrogen_dioxide: "μg/m³",
    ozone: "μg/m³",
  },
  current: {
    time: currentTime,
    interval: 3600,
    us_aqi: 168.2,
    pm2_5: 71,
    pm10: null,
    carbon_monoxide: 0.72,
    nitrogen_dioxide: 0,
    sulphur_dioxide: -1,
    ozone: 46,
  },
  hourly_units: { time: "unixtime", us_aqi: "USAQI", pm2_5: "μg/m³" },
  hourly: {
    time: [currentTime, currentTime + 3600, currentTime + 7200],
    us_aqi: [168.2, null, 144],
    pm2_5: [71, 65, null],
  },
};
const weather = {
  timezone: "Asia/Kolkata",
  utc_offset_seconds: 19800,
  current_units: {
    time: "unixtime",
    interval: "seconds",
    temperature_2m: "°C",
    relative_humidity_2m: "%",
    wind_speed_10m: "km/h",
  },
  current: {
    time: currentTime + 1800,
    interval: 900,
    temperature_2m: 17,
    relative_humidity_2m: 62,
    wind_speed_10m: 3.4,
  },
};

function useClock() {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(requestTime);
}

function provider(airData: unknown, weatherData: unknown = weather) {
  const requests: URL[] = [];
  vi.stubGlobal("fetch", async (input: URL | string, options: RequestInit) => {
    const url = new URL(input);
    requests.push(url);
    expect(options.redirect).toBe("manual");
    expect(new Headers(options.headers).get("cache-control")).toBe("no-store");
    expect(options.cache).toBeUndefined();
    expect(options.signal).toBeInstanceOf(AbortSignal);
    const value =
      url.hostname === "air-quality-api.open-meteo.com" ? airData : weatherData;
    return value instanceof Response ? value.clone() : Response.json(value);
  });
  return requests;
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("US AQI categories", () => {
  it.each([
    [null, "Unavailable"],
    [Number.NaN, "Unavailable"],
    [Number.POSITIVE_INFINITY, "Unavailable"],
    [-1, "Unavailable"],
    [0, "Good"],
    [50, "Good"],
    [51, "Moderate"],
    [100, "Moderate"],
    [101, "Unhealthy for Sensitive Groups"],
    [150, "Unhealthy for Sensitive Groups"],
    [151, "Unhealthy"],
    [200, "Unhealthy"],
    [201, "Very Unhealthy"],
    [300, "Very Unhealthy"],
    [301, "Hazardous"],
    [501, "Hazardous"],
  ] as const)("maps %s to %s", (value, category) => {
    expect(aqiCategory(value)).toBe(category);
  });
});

describe("demonstration", () => {
  it("serves an explicit repeatable four-day scenario at 08:00 in Delhi without a network call", async () => {
    vi.stubGlobal("fetch", () => {
      throw new Error("Unexpected provider call");
    });
    const snapshot = await getEnvironment(DEFAULT_LOCATION, "demo");
    expect(snapshot).toMatchObject({
      mode: "demo",
      aqi: 168,
      updatedAt: "2026-11-26T02:30:00.000Z",
      timezone: "Asia/Kolkata",
    });
    expect(snapshot).toEqual(demoEnvironment(DEFAULT_LOCATION));
    expect(snapshot.hourly).toHaveLength(96);
    expect(
      snapshot.hourly.find((hour) => hour.time === snapshot.updatedAt)?.aqi,
    ).toBe(168);
  });

  it("keeps 08:00 local when a non-preset city has a time zone west of UTC", () => {
    const city = {
      ...DEFAULT_LOCATION,
      name: "Brooklyn",
      lat: 40.65,
      lon: -73.95,
      timezone: "America/New_York",
    };
    const sample = demoEnvironment(city);
    expect(sample.updatedAt).toBe("2026-11-26T13:00:00.000Z");
    expect(sample.hourly[0].time).toBe("2026-11-26T05:00:00.000Z");
    expect(sample.mode).toBe("demo");
    expect(demoEnvironment({ ...city, timezone: "UTC" }).updatedAt).toBe(
      "2026-11-26T08:00:00.000Z",
    );
  });
});

describe("Configured forecast backend", () => {
  it("uses one backend request with rounded coordinates and no credentials", async () => {
    useClock();
    vi.stubEnv("AEROVA_FORECAST_ORIGIN", "https://forecast.example");
    vi.stubEnv("OPEN_METEO_API_KEY", "fixture-key");
    const location = {
      ...DEFAULT_LOCATION,
      name: "Private location",
      lat: 27.6044,
      lon: 77.1021,
    };
    const upstream = normalizeAir(air, location.timezone, requestTime.getTime());
    const load = vi.fn(async () => Response.json(upstream));
    vi.stubGlobal("fetch", load);

    expect(await getEnvironment(location, "live")).toEqual(upstream);
    expect(load).toHaveBeenCalledExactlyOnceWith(
      "https://forecast.example/api/air-quality?lat=27.6&lon=77.1&timezone=Asia%2FKolkata&mode=live",
      expect.objectContaining({
        redirect: "manual",
        credentials: "omit",
        headers: { Accept: "application/json" },
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it("surfaces a backend rate limit without querying additional forecast hosts", async () => {
    useClock();
    vi.stubEnv("AEROVA_FORECAST_ORIGIN", "https://forecast.example");
    const load = vi.fn(async () => new Response(null, { status: 429 }));
    vi.stubGlobal("fetch", load);

    await expect(
      getEnvironment({ ...DEFAULT_LOCATION, lat: 27.7 }, "live"),
    ).rejects.toMatchObject({ status: 503 });
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("coalesces direct recovery after a backend service error", async () => {
    useClock();
    const location = {
      ...DEFAULT_LOCATION,
      name: "Private location",
      lat: 27.81,
    };
    const config = { AEROVA_FORECAST_ORIGIN: "https://forecast.example" };
    const load = vi.fn(async (input: string, options: RequestInit) => {
      const url = new URL(input);
      expect(options.credentials).toBe("omit");
      expect(options.redirect).toBe("manual");
      expect(url.searchParams.has("name")).toBe(false);
      if (url.hostname === "forecast.example")
        return new Response(null, { status: 503 });
      return Response.json(
        url.hostname.startsWith("air-quality") ? air : weather,
      );
    });
    vi.stubGlobal("fetch", load);

    const [snapshot, same] = await Promise.all([
      getEnvironment(location, "live", config),
      getEnvironment(location, "live", config),
    ]);
    expect(snapshot).toMatchObject({ mode: "live", aqi: 168, stale: false });
    expect(same).toEqual(snapshot);
    expect(await getEnvironment(location, "live", config)).toEqual(snapshot);
    expect(load.mock.calls.map(([input]) => new URL(input).hostname)).toEqual([
      "forecast.example",
      "air-quality-api.open-meteo.com",
      "api.open-meteo.com",
    ]);
  });

  it("leaves time for both direct attempts when the backend times out", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(requestTime);
    const timeout = vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => {
      const controller = new AbortController();
      setTimeout(() => controller.abort(), ms);
      return controller.signal;
    });
    const { promise: started, resolve: markStarted } =
      Promise.withResolvers<void>();
    let directAirAttempts = 0;
    vi.stubGlobal("fetch", async (input: string, { signal }: RequestInit) => {
      const { hostname } = new URL(input);
      if (hostname === "forecast.example") markStarted();
      if (hostname === "api.open-meteo.com") return Response.json(weather);
      return new Promise<Response>((resolve, reject) => {
        if (
          hostname === "air-quality-api.open-meteo.com" &&
          ++directAirAttempts === 2
        )
          setTimeout(() => resolve(Response.json(air)), 3100);
        signal?.addEventListener("abort", () => reject(signal.reason), {
          once: true,
        });
      });
    });
    try {
      let aqi: number | null | undefined;
      void getEnvironment(
        { ...DEFAULT_LOCATION, lat: 27.82 },
        "live",
        { AEROVA_FORECAST_ORIGIN: "https://forecast.example" },
      ).then(
        (snapshot) => {
          aqi = snapshot.aqi;
        },
        () => {
          aqi = null;
        },
      );
      await started;
      await vi.advanceTimersByTimeAsync(14_000);
      expect(aqi).toBe(168);
      expect(directAirAttempts).toBe(2);
    } finally {
      timeout.mockRestore();
    }
  });

  it("keeps direct recovery caches and requests separate by commercial key", async () => {
    useClock();
    const location = { ...DEFAULT_LOCATION, lat: 27.83 };
    const origin = "https://forecast.example";
    const load = vi.fn(async (input: string) => {
      const url = new URL(input);
      if (url.hostname === "forecast.example") {
        expect(url.searchParams.has("apikey")).toBe(false);
        return Response.json({ mode: "demo" });
      }
      if (url.hostname === "customer-api.open-meteo.com")
        return Response.json(weather);
      expect(url.hostname).toBe("customer-air-quality-api.open-meteo.com");
      return Response.json({
        ...air,
        current: {
          ...air.current,
          us_aqi: url.searchParams.get("apikey") === "fixture-one" ? 101 : 202,
        },
      });
    });
    vi.stubGlobal("fetch", load);

    const config = (key: string) => ({
      AEROVA_FORECAST_ORIGIN: origin,
      OPEN_METEO_API_KEY: key,
    });
    const [one, two] = await Promise.all([
      getEnvironment(location, "live", config("fixture-one")),
      getEnvironment(location, "live", config("fixture-two")),
    ]);
    expect([one.aqi, two.aqi]).toEqual([101, 202]);
    expect(
      await getEnvironment(location, "live", config("fixture-one")),
    ).toEqual(one);
    expect(load).toHaveBeenCalledTimes(6);
  });

  it("returns the newer cached snapshot as stale when direct recovery serves an older forecast", async () => {
    useClock();
    const location = { ...DEFAULT_LOCATION, lat: 27.84 };
    const config = { AEROVA_FORECAST_ORIGIN: "https://forecast.example" };
    const cached = normalizeAir(air, location.timezone, requestTime.getTime());
    vi.stubGlobal("fetch", async () => Response.json(cached));
    await getEnvironment(location, "live", config);
    vi.setSystemTime(new Date(requestTime.getTime() + 16 * 60_000));
    const load = vi.fn(async (input: string) => {
      const { hostname } = new URL(input);
      if (hostname === "forecast.example")
        return new Response(null, { status: 503 });
      if (hostname === "api.open-meteo.com") return Response.json(weather);
      return Response.json({
        ...air,
        current: { ...air.current, time: currentTime - 3600, us_aqi: 75 },
      });
    });
    vi.stubGlobal("fetch", load);

    expect(await getEnvironment(location, "live", config)).toEqual({
      ...cached,
      stale: true,
    });
    expect(load).toHaveBeenCalledTimes(3);
  });
});

describe("Open-Meteo adapter", () => {
  it("requests only the US AQI from fixed hosts, coalesces requests and converts units and UTC times", async () => {
    useClock();
    const requests = provider(air);
    const location = { ...DEFAULT_LOCATION, lat: 28.61192, lon: 77.20888 };
    const [snapshot, same] = await Promise.all([
      getEnvironment(location, "live"),
      getEnvironment(location, "live"),
    ]);
    expect(requests.map((url) => url.host).sort()).toEqual([
      "air-quality-api.open-meteo.com",
      "api.open-meteo.com",
    ]);
    const query = requests.find((url) =>
      url.host.startsWith("air-quality"),
    )!.searchParams;
    expect(query.get("latitude")).toBe("28.61");
    expect(query.get("current")).toContain("us_aqi");
    expect(query.get("current")).not.toContain("european_aqi");
    expect(query.get("timeformat")).toBe("unixtime");
    expect(snapshot).toMatchObject({
      mode: "live",
      stale: false,
      aqi: 168,
      updatedAt: "2026-11-26T02:00:00.000Z",
      fetchedAt: "2026-11-26T02:30:00.000Z",
      timezone: "Asia/Kolkata",
      pollutants: { pm25: 71, pm10: null, co: 720, no2: 0, so2: null, o3: 46 },
      weather: { temp: 17, humidity: 62, wind: 3.4 },
    });
    expect(snapshot.hourly[1]).toEqual({
      time: "2026-11-26T03:00:00.000Z",
      aqi: null,
      pm25: 65,
    });
    expect(await getEnvironment(location, "live")).toEqual(same);
    expect(requests).toHaveLength(2);
  });

  it("keeps valid air when weather, forecasts or AQI units are unavailable", async () => {
    useClock();
    provider(
      {
        ...air,
        hourly: undefined,
        current_units: {
          ...air.current_units,
          us_aqi: "European AQI",
          ozone: "ppb",
        },
      },
      new Response(null, { status: 400 }),
    );
    const snapshot = await getEnvironment(
      { ...DEFAULT_LOCATION, lat: 28.7 },
      "live",
    );
    expect(snapshot.aqi).toBeNull();
    expect(snapshot.pollutants.pm25).toBe(71);
    expect(snapshot.pollutants.o3).toBeNull();
    expect(snapshot.hourly).toEqual([]);
    expect(snapshot.weather).toEqual({
      temp: null,
      humidity: null,
      wind: null,
    });
  });

  it("uses labelled stale air during provider failure and expires it after 24 hours", async () => {
    useClock();
    const location = { ...DEFAULT_LOCATION, lat: 28.8 };
    provider(air);
    const first = await getEnvironment(location, "live");
    vi.setSystemTime(new Date(requestTime.getTime() + 31 * 60_000));
    provider(new Response(null, { status: 400 }));
    expect(await getEnvironment(location, "live")).toMatchObject({
      mode: "live",
      stale: true,
      aqi: 168,
      fetchedAt: first.fetchedAt,
      updatedAt: first.updatedAt,
    });
    vi.setSystemTime(new Date(requestTime.getTime() + 24 * 3_600_000));
    await expect(getEnvironment(location, "live")).rejects.toMatchObject({
      status: 503,
    });
  });

  it("labels a delayed air estimate stale on first fetch and refuses distant future timestamps", async () => {
    useClock();
    provider({
      ...air,
      current: { ...air.current, time: currentTime - 3 * 3600 },
    });
    expect(
      (await getEnvironment({ ...DEFAULT_LOCATION, lat: 29.01 }, "live")).stale,
    ).toBe(true);
    provider({
      ...air,
      current: { ...air.current, time: currentTime + 86400 },
    });
    await expect(
      getEnvironment({ ...DEFAULT_LOCATION, lat: 29.02 }, "live"),
    ).rejects.toMatchObject({ status: 503 });
  });

  it("keeps a known timestamp and valid current values when hourly arrays are incomplete or out of order", async () => {
    useClock();
    provider({
      ...air,
      hourly: {
        time: [currentTime + 3600, currentTime, "bad", currentTime + 3600],
        us_aqi: [165, 168],
        pm2_5: [null, 71, 100],
      },
    });
    const snapshot = await getEnvironment(
      { ...DEFAULT_LOCATION, lat: 29.03 },
      "live",
    );
    expect(snapshot.hourly).toEqual([
      { time: "2026-11-26T02:00:00.000Z", aqi: 168, pm25: 71 },
      { time: "2026-11-26T03:00:00.000Z", aqi: 165, pm25: null },
    ]);
  });

  it("retries one transient error and leaves hard errors or rate limits alone", async () => {
    useClock();
    let airCalls = 0;
    vi.stubGlobal("fetch", async (input: string | URL) => {
      if (new URL(input).host === "api.open-meteo.com")
        return Response.json(weather);
      airCalls += 1;
      return airCalls === 1
        ? new Response(null, { status: 503 })
        : Response.json(air);
    });
    expect(
      (await getEnvironment({ ...DEFAULT_LOCATION, lat: 29.04 }, "live")).aqi,
    ).toBe(168);
    expect(airCalls).toBe(2);
    const requests = provider(new Response(null, { status: 429 }));
    await expect(
      getEnvironment({ ...DEFAULT_LOCATION, lat: 29.05 }, "live"),
    ).rejects.toMatchObject({ status: 503 });
    expect(
      requests.filter((url) => url.host.startsWith("air-quality")),
    ).toHaveLength(1);
  });

  it("recovers a current modeled hour when the provider omits current conditions", () => {
    const snapshot = normalizeAir(
      { ...air, current: undefined, current_units: undefined },
      "UTC",
      requestTime.getTime(),
    );
    expect(snapshot).toMatchObject({
      aqi: 168,
      updatedAt: "2026-11-26T02:00:00.000Z",
      pollutants: { pm25: 71, pm10: null },
    });
    expect(() =>
      normalizeAir(
        { ...air, current: undefined, hourly: undefined },
        "UTC",
        requestTime.getTime(),
      ),
    ).toThrow();
  });

  it("keeps both UTC hours when daylight saving time repeats a local hour", () => {
    const first = Date.parse("2026-11-01T05:00:00Z") / 1000;
    const raw = {
      ...air,
      timezone: "America/New_York",
      current: { ...air.current, time: first },
      hourly: {
        time: [first, first + 3600],
        us_aqi: [70, 73],
        pm2_5: [20, 22],
      },
    };
    const snapshot = normalizeAir(raw, "UTC", first * 1000);
    expect(snapshot.hourly.map((entry) => entry.time)).toEqual([
      "2026-11-01T05:00:00.000Z",
      "2026-11-01T06:00:00.000Z",
    ]);
    expect(snapshot.timezone).toBe("America/New_York");
  });

  it("retains the newer cached validity time when a provider serves an older run on refresh", async () => {
    useClock();
    const location = { ...DEFAULT_LOCATION, lat: 29.06 };
    provider(air);
    const first = await getEnvironment(location, "live");
    vi.setSystemTime(new Date(requestTime.getTime() + 16 * 60_000));
    provider({
      ...air,
      current: { ...air.current, time: currentTime - 3600, us_aqi: 75 },
    });
    expect(await getEnvironment(location, "live")).toMatchObject({
      aqi: 168,
      stale: true,
      updatedAt: first.updatedAt,
      fetchedAt: first.fetchedAt,
    });
  });

  it("refuses a cached snapshot that is well ahead of the server clock", async () => {
    useClock();
    const location = { ...DEFAULT_LOCATION, lat: 29.1 };
    provider(air);
    await getEnvironment(location, "live");
    vi.setSystemTime(new Date(requestTime.getTime() - 4 * 3_600_000));
    provider(new Response(null, { status: 400 }));
    await expect(getEnvironment(location, "live")).rejects.toMatchObject({
      status: 503,
    });
  });

  it("caps network-failure retries and discards invalid JSON without losing the original error boundary", async () => {
    let attempts = 0;
    vi.stubGlobal("fetch", async (input: URL | string) => {
      if (new URL(input).host === "api.open-meteo.com")
        return Response.json(weather);
      attempts++;
      throw new TypeError("failed to reach private upstream detail");
    });
    await expect(
      getEnvironment({ ...DEFAULT_LOCATION, lat: 29.07 }, "live"),
    ).rejects.toMatchObject({ status: 503 });
    expect(attempts).toBe(2);
    const calls = provider(new Response("{", { status: 200 }));
    await expect(
      getEnvironment({ ...DEFAULT_LOCATION, lat: 29.08 }, "live"),
    ).rejects.toMatchObject({ status: 503 });
    expect(
      calls.filter((url) => url.host.startsWith("air-quality")),
    ).toHaveLength(1);
  });

  it("refuses invalid coordinates and time zones before making provider requests", async () => {
    const calls = provider(air);
    await expect(
      getEnvironment({ ...DEFAULT_LOCATION, lon: 182 }, "live"),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      getEnvironment({ ...DEFAULT_LOCATION, timezone: "+03:30" }, "demo"),
    ).rejects.toMatchObject({ status: 400 });
    expect(calls).toHaveLength(0);
  });
});

describe("routes and geographic search", () => {
  it.each([
    "lat=&lon=0",
    "lat=91&lon=0",
    "lat=0&lon=-181",
    "lat=0&lon=0&mode=auto",
    "lat=0&lon=0&timezone=Mars%2FOlympus",
    "lat=0&lon=0&name=%3Cscript%3E",
    "lat=0&lat=1&lon=0",
    "lat=0&lon=0&url=other",
  ])("rejects invalid public query %s", async (query) => {
    expect(
      (
        await airQuality(
          new Request("https://example.test/api/air-quality?" + query),
        )
      ).status,
    ).toBe(400);
  });

  it("returns an unwrapped sample and gives 503 instead of inventing an uncached live reading", async () => {
    const sample = await airQuality(
      new Request(
        "https://example.test/api/air-quality?lat=28.61&lon=77.21&mode=demo&name=New%20Delhi&timezone=Asia%2FKolkata",
      ),
    );
    expect(await sample.json()).toMatchObject({ aqi: 168, mode: "demo" });
    provider({ error: true, reason: "private upstream message" });
    const failure = await airQuality(
      new Request(
        "https://example.test/api/air-quality?lat=36.19&lon=80.2&mode=live",
      ),
    );
    expect(failure.status).toBe(503);
    expect(await failure.text()).not.toContain("private upstream message");
  });

  it("returns valid geocoded cities with rounded coordinates and a validated timezone", async () => {
    vi.stubGlobal("fetch", async (input: string | URL) => {
      const url = new URL(input);
      expect(url.origin).toBe("https://geocoding-api.open-meteo.com");
      expect(url.searchParams.get("name")).toBe("São Paulo");
      return Response.json({
        results: [
          {
            name: "São Paulo",
            country: "Brazil",
            admin1: "São Paulo",
            latitude: -23.5475,
            longitude: -46.6361,
            timezone: "America/Sao_Paulo",
          },
          {
            name: "Out of range",
            latitude: 95,
            longitude: -42,
            timezone: "Asia/Kolkata",
          },
        ],
      });
    });
    const response = await geocode(
      new Request("https://example.test/api/geocode?q=S%C3%A3o+Paulo"),
    );
    expect(await response.json()).toEqual({
      locations: [
        {
          name: "São Paulo",
          region: "São Paulo",
          country: "Brazil",
          lat: -23.55,
          lon: -46.64,
          timezone: "America/Sao_Paulo",
        },
      ],
    });
  });

  it("distinguishes no city matches from malformed provider responses", async () => {
    vi.stubGlobal("fetch", async () =>
      Response.json({ generationtime_ms: 0.2 }),
    );
    expect(await searchLocations("Unlisted village")).toEqual([]);
    vi.stubGlobal("fetch", async () =>
      Response.json({ results: "unexpected" }),
    );
    await expect(searchLocations("Malformed search")).rejects.toMatchObject({
      status: 503,
    });
    expect(
      (await geocode(new Request("https://example.test/api/geocode?q=x")))
        .status,
    ).toBe(400);
  });

  it("retains a cached city match through a short outage and expires it after seven days", async () => {
    useClock();
    vi.stubGlobal("fetch", async () =>
      Response.json({
        results: [
          {
            name: "Pune",
            latitude: 18.52,
            longitude: 73.86,
            timezone: "Asia/Kolkata",
            country_code: "IN",
          },
          {
            name: "Pune",
            latitude: 18.52,
            longitude: 73.86,
            timezone: "Asia/Kolkata",
            country_code: "IN",
          },
        ],
      }),
    );
    const cities = await searchLocations("Pune");
    expect(cities).toEqual([
      {
        name: "Pune",
        lat: 18.52,
        lon: 73.86,
        region: "",
        country: "IN",
        timezone: "Asia/Kolkata",
      },
    ]);
    vi.stubGlobal("fetch", async () => new Response(null, { status: 400 }));
    expect(await searchLocations("PUNE")).toEqual(cities);
    vi.setSystemTime(new Date("2026-11-29T02:30:00Z"));
    expect(await searchLocations("Pune")).toEqual(cities);
    vi.setSystemTime(new Date("2026-12-04T02:30:00Z"));
    await expect(searchLocations("Pune")).rejects.toMatchObject({
      status: 503,
    });
  });

  it("uses only fixed customer domains with a configured commercial key", async () => {
    useClock();
    vi.stubEnv("OPEN_METEO_API_KEY", "unit-test-placeholder");
    const hosts: string[] = [];
    vi.stubGlobal("fetch", async (input: URL | string) => {
      const target = new URL(input);
      hosts.push(target.hostname);
      expect(target.searchParams.get("apikey")).toBe("unit-test-placeholder");
      if (target.hostname.includes("geocoding"))
        return Response.json({ results: [] });
      return Response.json(
        target.hostname.includes("air-quality") ? air : weather,
      );
    });
    const snapshot = await getEnvironment(
      { ...DEFAULT_LOCATION, lat: 29.09 },
      "live",
    );
    expect(snapshot.aqi).toBe(168);
    expect(JSON.stringify(snapshot)).not.toContain("unit-test-placeholder");
    expect(await searchLocations("Unlisted locality")).toEqual([]);
    expect(hosts.sort()).toEqual([
      "customer-air-quality-api.open-meteo.com",
      "customer-api.open-meteo.com",
      "customer-geocoding-api.open-meteo.com",
    ]);
  });
});
