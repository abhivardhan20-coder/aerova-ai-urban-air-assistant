// Call a real service. Supply AEROVA_TEST_URL and, for model verification, AEROVA_REQUIRE_AI=1.
import assert from "node:assert/strict";

const base = process.env.AEROVA_TEST_URL || "http://127.0.0.1:3106";
const location = {
  name: "New Delhi",
  region: "Delhi",
  country: "India",
  lat: 28.61,
  lon: 77.21,
  timezone: "Asia/Kolkata",
};
const profile = {
  household: "children",
  home: "apartment",
  fuel: "gas",
  exhaust: true,
  budget: "low",
};
const requireAI = process.env.AEROVA_REQUIRE_AI === "1";

async function json(path, request) {
  const response = await fetch(new URL(path, base), {
    ...request,
    signal: AbortSignal.timeout(80_000),
  });
  assert.equal(response.status, 200, path);
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  return response.json();
}
const [cities, live, demo] = await Promise.all([
  json("/api/geocode?q=New%20Delhi"),
  json(
    "/api/air-quality?lat=28.61&lon=77.21&timezone=Asia%2FKolkata&mode=live",
  ),
  json(
    "/api/air-quality?lat=28.61&lon=77.21&timezone=Asia%2FKolkata&mode=demo",
  ),
]);
assert.ok(cities.locations.some((city) => city.timezone === "Asia/Kolkata"));
assert.ok(live.mode === "live" && live.hourly.length > 0);
assert.equal(demo.aqi, 168);
assert.equal(demo.mode, "demo");
const cases = [
  {
    name: "English household demo",
    question:
      "How can I reduce cooking smoke in my apartment on a limited budget?",
    mode: "demo",
    lang: "en",
  },
  {
    name: "Hindi household live",
    question: "कम बजट में खाना पकाते समय घर का धुआँ कैसे कम करें?",
    mode: "live",
    lang: "hi",
  },
  {
    name: "Community planning",
    question:
      "Plan a low-cost engine-off pickup campaign for our apartment society.",
    mode: "demo",
    lang: "en",
    focus: {
      kind: "community",
      facts: {
        group: "apartment",
        budget: "low",
        focus: "idling",
        members: 80,
        drivers: 12,
        occupancy: 2,
        distance: 4,
        days: 3,
      },
    },
  },
];
const checks = [];
for (const { name, ...input } of cases) {
  const started = performance.now();
  const result = await json("/api/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, location, profile }),
  });
  assert.ok(result.answer.sources.length > 0);
  assert.ok(result.answer.actions.length > 0);
  if (input.focus?.kind === "community")
    assert.equal(new Set(result.answer.week?.map((day) => day.task)).size, 7);
  const model = ["gemini", "lmstudio", "ollama"].includes(result.origin);
  checks.push({
    case: name,
    origin: result.origin,
    reason: result.reason,
    quality: result.answer.quality,
    actionIds: result.answer.actions.map((action) => action.id),
    priorityTeam: result.answer.week?.[1]?.team,
    elapsedMs: Math.round(performance.now() - started),
  });
  if (requireAI) assert.ok(model, JSON.stringify(checks.at(-1)));
}
console.log(
  JSON.stringify(
    {
      checkedAt: new Date().toISOString(),
      modelEstimate: {
        aqi: live.aqi,
        time: live.updatedAt,
        stale: live.stale,
        hours: live.hourly.length,
      },
      demoAqi: demo.aqi,
      checks,
    },
    null,
    2,
  ),
);
