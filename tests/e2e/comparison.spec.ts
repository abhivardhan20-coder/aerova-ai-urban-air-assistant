import { expect, test } from "@playwright/test";
import { demoEnvironment } from "../../src/environment/demo";
import { DEFAULT_LOCATION } from "../../src/environment/types";

test("an open comparison follows data mode changes from another tab", async ({
  context,
  page,
}) => {
  const now = new Date().toISOString();
  const snapshot = {
    ...demoEnvironment(DEFAULT_LOCATION),
    mode: "live",
    updatedAt: now,
    fetchedAt: now,
  };
  await context.route("**/api/air-quality?**", (route) => {
    const city = new URL(route.request().url()).searchParams.get("name");
    return route.fulfill({
      json: { ...snapshot, aqi: city === "Mumbai" ? 38 : 65 },
    });
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Compare cities" }).click();
  await page.getByRole("button", { name: /Mumbai.*Maharashtra/ }).click();
  const dialog = page.getByRole("dialog", { name: "City comparison" });
  await expect(dialog.getByText("112", { exact: true })).toBeVisible();
  const close = dialog.getByRole("button", { name: "Close" });
  await close.focus();

  const settingsTab = await context.newPage();
  await settingsTab.goto("/");
  const mode = settingsTab.getByRole("combobox", { name: "Data mode" });
  await mode.selectOption("live");
  await expect(
    dialog.getByText("Outdoor model estimates · US AQI"),
  ).toBeVisible();
  await expect(dialog.getByText("65", { exact: true })).toBeVisible();
  await expect(dialog.getByText("38", { exact: true })).toBeVisible();
  await expect(close).toBeFocused();

  await mode.selectOption("demo");
  await expect(dialog.getByText("Demo data · US AQI")).toBeVisible();
  await expect(dialog.getByText("168", { exact: true })).toBeVisible();
  await expect(dialog.getByText("112", { exact: true })).toBeVisible();
});
