import { test, expect } from "@playwright/test";
import { demoEnvironment } from "../../src/environment/demo";
import {
  DEFAULT_LOCATION,
  STALE_MODEL_AGE_MS,
  type Environment,
} from "../../src/environment/types";

function liveSnapshot(aqi: number): Environment {
  const now = new Date().toISOString();
  return {
    ...demoEnvironment(DEFAULT_LOCATION),
    mode: "live",
    source: "Open-Meteo test snapshot",
    aqi,
    updatedAt: now,
    fetchedAt: now,
  };
}

test("Delhi demonstration labels its data, displays six pollutants and switches forecast views", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Air quality overview" }),
  ).toBeVisible();
  await expect(page.getByText("168", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Data mode" })).toHaveValue(
    "demo",
  );
  await expect(page.getByText(/Demo estimate/)).toBeVisible();
  for (const pollutant of [
    "Fine particles",
    "Coarse particles",
    "Nitrogen dioxide",
    "Ozone",
    "Sulphur dioxide",
    "Carbon monoxide",
  ]) {
    await expect(page.getByText(pollutant, { exact: true })).toBeVisible();
  }
  await page.getByRole("button", { name: "3 days", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "3 days", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Forecast data table" }).click();
  await expect(
    page.getByRole("table", { name: "Forecast data" }),
  ).toBeVisible();
});

test("location selection, live failure and manual demo recovery", async ({
  page,
}) => {
  await page.route("**/api/air-quality?**", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: '{"error":"Unavailable"}',
    }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: /choose location/i }).click();
  await page.getByRole("button", { name: /Mumbai.*Maharashtra/ }).click();
  await expect(
    page.getByRole("button", { name: /choose location/i }),
  ).toContainText("Mumbai");
  await page.getByRole("combobox", { name: "Data mode" }).selectOption("live");
  await expect(
    page.getByRole("alert").filter({ hasText: "Live data is unavailable" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "View demo data" }).click();
  await expect(page.getByRole("combobox", { name: "Data mode" })).toHaveValue(
    "demo",
  );
  await expect(page.getByText(/Demo estimate/)).toBeVisible();
});

test("the forecast marks a missing hour in the chart and data table", async ({
  page,
}) => {
  const snapshot = liveSnapshot(160);
  const hourMs = 3_600_000;
  const start = Math.floor(Date.now() / hourMs) * hourMs;
  snapshot.updatedAt = new Date(start).toISOString();
  snapshot.hourly = [
    { time: snapshot.updatedAt, aqi: 160, pm25: 49 },
    { time: new Date(start + 2 * hourMs).toISOString(), aqi: 150, pm25: 43 },
  ];
  await page.route("**/api/air-quality?**", (route) =>
    route.fulfill({ json: snapshot }),
  );
  await page.goto("/");
  await page.getByRole("combobox", { name: "Data mode" }).selectOption("live");
  const slider = page.getByRole("slider", { name: "Explore forecast hours" });
  await expect(slider).toHaveAttribute("aria-valuemax", "2");
  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", /US AQI unavailable/);
  await page.getByRole("button", { name: "Forecast data table" }).click();
  const rows = page.getByRole("table", { name: "Forecast data" }).getByRole("row");
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(2).getByRole("cell")).toHaveText([/GMT\+5:30/, "—", "—"]);
});

test("a delayed device location cannot replace the city selected by hand", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition(callback: PositionCallback) {
          document.addEventListener(
            "deliver-position",
            () => {
              callback({
                coords: { latitude: 28.61, longitude: 77.21 },
              } as GeolocationPosition);
            },
            { once: true },
          );
        },
      },
    });
  });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: /choose location/i });
  await trigger.click();
  await expect(page.getByRole("button", { name: /New Delhi.*India/ }))
    .toHaveAttribute("aria-current", "location");
  await page.getByRole("button", { name: "Use my approximate location" }).click();
  await page.getByRole("button", { name: /Mumbai.*Maharashtra/ }).click();
  await expect(trigger).toContainText("Mumbai");
  await page.evaluate(() => document.dispatchEvent(new Event("deliver-position")));
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem("aerova.v1.location") ?? "null")?.name,
      ),
    )
    .toBe("Mumbai");
});

test("reuses the latest live estimate across pages and still refreshes on request", async ({
  page,
}) => {
  let requests = 0;
  await page.route("**/api/air-quality?**", (route) => {
    requests++;
    return route.fulfill({ json: liveSnapshot(41 + requests) });
  });
  await page.goto("/");
  await page.getByRole("combobox", { name: "Data mode" }).selectOption("live");
  await expect(page.getByText("42", { exact: true })).toBeVisible();
  await page
    .getByRole("link", { name: "Daily Planner", exact: true })
    .first()
    .click();
  await expect(page.getByText(/Model estimate · 42 US AQI/)).toBeVisible();
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(page.getByText("42", { exact: true })).toBeVisible();
  expect(requests).toBe(1);

  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect(page.getByText("43", { exact: true })).toBeVisible();
  expect(requests).toBe(2);
});

test("times out a stalled forecast and keeps the fallback stale across pages", async ({
  page,
}) => {
  await page.clock.install();
  let requests = 0;
  await page.route("**/api/air-quality?**", (route) => {
    requests++;
    if (requests === 1) return route.fulfill({ json: liveSnapshot(42) });
    if (requests === 2) return;
    return route.fulfill({ status: 503, json: { error: "Unavailable" } });
  });
  await page.goto("/");
  await page.getByRole("combobox", { name: "Data mode" }).selectOption("live");
  await expect(page.getByText("42", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect.poll(() => requests).toBe(2);
  await page.clock.fastForward(16_000);
  await expect(
    page.getByRole("alert").filter({ hasText: "Showing the last cached model" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Daily Planner", exact: true })
    .first()
    .click();
  await expect(
    page.getByText(/Older model estimate · 42 US AQI/),
  ).toBeVisible();
  expect(requests).toBe(3);
});

test("refreshes a live estimate at its model freshness deadline", async ({
  page,
}) => {
  let requests = 0;
  await page.route("**/api/air-quality?**", (route) => {
    const snapshot = liveSnapshot(42 + requests++);
    return route.fulfill({
      json:
        requests === 1
          ? {
              ...snapshot,
              updatedAt: new Date(
                Date.now() - STALE_MODEL_AGE_MS + 4_000,
              ).toISOString(),
            }
          : snapshot,
    });
  });
  await page.goto("/");
  await page.getByRole("combobox", { name: "Data mode" }).selectOption("live");
  await expect(page.getByText("42", { exact: true })).toBeVisible();
  await expect(page.getByText("43", { exact: true })).toBeVisible({
    timeout: 8_000,
  });
  expect(requests).toBe(2);
});

test("shows hazardous-smog precautions in English and Hindi", async ({
  page,
}) => {
  let aqi = 301;
  await page.route("**/api/air-quality?**", (route) =>
    route.fulfill({ json: liveSnapshot(aqi) }),
  );
  await page.goto("/");
  await page.getByRole("combobox", { name: "Data mode" }).selectOption("live");
  await expect(
    page.getByText("Hazardous air today.", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/Avoid outdoor physical activity/)).toBeVisible();
  await page
    .getByRole("combobox", { name: "Interface language" })
    .selectOption("hi");
  await expect(
    page.getByText("आज हवा ख़तरनाक है।", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/बाहर शारीरिक गतिविधि से बचें/)).toBeVisible();
  aqi = 201;
  await page.getByRole("button", { name: "ताज़ा करें", exact: true }).click();
  await expect(
    page.getByText("आज हवा बहुत अस्वास्थ्यकर है।", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/बाहर लंबे समय तक मेहनत से बचें/)).toBeVisible();
});

test("personalization persists, language and theme switch, and reset clears local data", async ({
  page,
}) => {
  await page.goto("/settings");
  await page.getByLabel("Household type").selectOption("multigenerational");
  await page.getByRole("button", { name: "Save household profile" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Household profile saved" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Household type")).toHaveValue(
    "multigenerational",
  );
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page
    .getByRole("combobox", { name: "Interface language" })
    .selectOption("hi");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await page
    .getByRole("combobox", { name: "इंटरफ़ेस की भाषा" })
    .selectOption("en");
  await page.getByRole("button", { name: "Erase local data" }).click();
  await page.getByRole("button", { name: "Confirm erase" }).click();
  await expect(page.getByLabel("Household type")).toHaveValue("individual");
});

test("updates the theme for the current page when browser storage is full", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const themeKey = "aerova.v1.theme";
    localStorage.setItem(themeKey, JSON.stringify("light"));
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === localStorage && key === themeKey)
        throw new DOMException("Storage is full", "QuotaExceededError");
      setItem.call(this, key, value);
    };
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("reports a blocked data erase and still clears the session forecast", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("aerova.v1.theme", JSON.stringify("light"));
    localStorage.setItem("aerova.v1.goal", JSON.stringify(12));
    localStorage.setItem("unrelated-key", "keep this value");
    sessionStorage.setItem("aerova.v1.last-air", "forecast fixture");
    const blockedKey = Object.keys(localStorage).find((key) =>
      key.startsWith("aerova.v1."),
    );
    const removeItem = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function (key) {
      if (this === localStorage && key === blockedKey)
        throw new DOMException("Storage is blocked", "SecurityError");
      removeItem.call(this, key);
    };
  });
  await page.goto("/settings");
  await page.getByRole("button", { name: "Erase local data" }).click();
  await page.getByRole("button", { name: "Confirm erase" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "The browser blocked clearing some data." }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => sessionStorage.getItem("aerova.v1.last-air")),
  ).toBeNull();
  const remaining = await page.evaluate(() => ({
    aerovaKeys: Object.keys(localStorage).filter((key) =>
      key.startsWith("aerova.v1."),
    ),
    unrelated: localStorage.getItem("unrelated-key"),
  }));
  expect(remaining.aerovaKeys).toHaveLength(1);
  expect(remaining.unrelated).toBe("keep this value");
});

test("mobile navigation and narrow layout", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Indoor Air", exact: true })
    .click();
  await expect(page).toHaveURL(/\/indoor\/?$/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
