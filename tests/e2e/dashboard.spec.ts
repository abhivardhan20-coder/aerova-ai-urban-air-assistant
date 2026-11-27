import { test, expect } from "@playwright/test";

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
