import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const viewports = [
  { width: 1920, height: 1080 },
  { width: 1366, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 360, height: 780 },
];
const tools = [
  "assistant",
  "planner",
  "indoor",
  "family",
  "travel",
  "impact",
  "community",
  "settings",
] as const;

async function expectAccessible(page: Page, screen: string) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    screen,
  ).toEqual([]);
}

test("overview fits five viewport sizes and has no automated WCAG violations", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 400)
      errors.push(response.status() + " " + response.url());
  });
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Air quality overview" }),
    ).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(viewport.width);
    await page.screenshot({
      path: info.outputPath("overview-" + viewport.width + ".png"),
      fullPage: true,
    });
  }
  await expectAccessible(page, "Overview in English light mode");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page
    .getByRole("combobox", { name: "Interface language" })
    .selectOption("hi");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  const picker = await page
    .getByRole("combobox", { name: "डेटा मोड" })
    .boundingBox();
  const heading = await page.getByRole("heading", { level: 1 }).boundingBox();
  expect(picker!.y + picker!.height).toBeLessThanOrEqual(heading!.y);
  await page.screenshot({
    path: info.outputPath("overview-hindi-dark.png"),
    fullPage: true,
  });
  await expectAccessible(page, "Overview in Hindi dark mode");
  expect(errors).toEqual([]);
});

test("explores forecast hours with arrow keys and jumps to the endpoints", async ({
  page,
}) => {
  await page.goto("/");
  const slider = page.getByRole("slider", { name: "Explore forecast hours" });
  await slider.focus();
  for (const [key, hour] of [
    ["ArrowUp", "1"],
    ["ArrowRight", "2"],
    ["ArrowDown", "1"],
    ["ArrowLeft", "0"],
    ["ArrowLeft", "0"],
    ["End", "23"],
    ["ArrowUp", "23"],
    ["Home", "0"],
  ]) {
    await page.keyboard.press(key);
    await expect(slider).toHaveAttribute("aria-valuenow", hour);
  }
});

test("exposes the forecast range as an accessible description in both languages", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("slider", { name: "Explore forecast hours" }),
  ).toHaveAccessibleDescription(/Forecast US AQI ranges from \d+ – \d+/);
  await page
    .getByRole("combobox", { name: "Interface language" })
    .selectOption("hi");
  await expect(
    page.getByRole("slider", { name: "पूर्वानुमान में घंटे देखें" }),
  ).toHaveAccessibleDescription(/अनुमानित सूचकांक सीमा \d+ – \d+/);
});

for (const layout of [
  {
    name: "English light desktop",
    lang: "en",
    theme: "light",
    width: 1366,
    height: 900,
  },
  {
    name: "Hindi dark mobile",
    lang: "hi",
    theme: "dark",
    width: 360,
    height: 780,
  },
]) {
  test(`audits every tool in ${layout.name}`, async ({ page }) => {
    await page.setViewportSize({ width: layout.width, height: layout.height });
    await page.addInitScript(
      ({ lang, theme }) => {
        localStorage.setItem("aerova.v1.lang", JSON.stringify(lang));
        localStorage.setItem("aerova.v1.theme", JSON.stringify(theme));
      },
      { lang: layout.lang, theme: layout.theme },
    );
    for (const tool of tools) {
      await page.goto("/" + tool);
      await expect(page.locator("html")).toHaveAttribute("lang", layout.lang);
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme",
        layout.theme,
      );
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectAccessible(page, `/${tool} in ${layout.name}`);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `/${tool} fits the viewport`,
      ).toBeLessThanOrEqual(layout.width);
    }
  });
}

test.describe("touch forecast", () => {
  test.use({ hasTouch: true });

  test("selects a forecast hour with a stationary touch tap", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const slider = page.getByRole("slider", { name: "Explore forecast hours" });
    await expect(slider).toHaveAttribute("aria-valuenow", "0");
    const bounds = await slider.boundingBox();
    if (!bounds) throw new Error("The forecast chart is missing.");
    await slider.tap({
      position: { x: Math.floor(bounds.width * 0.85), y: 40 },
    });
    await expect(slider).not.toHaveAttribute("aria-valuenow", "0");
  });
});

test("the forecast table can be reached and scrolled by keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Forecast data table" }).click();
  await page.getByRole("slider", { name: "Explore forecast hours" }).focus();
  await page.keyboard.press("Tab");
  const region = page.getByRole("region", { name: "Scrollable forecast data" });
  await expect(region).toBeFocused();
  await expect(
    region.getByRole("table", { name: "Forecast data" }),
  ).toBeVisible();
  await region.press("End");
  await expect
    .poll(() => region.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(0);
});

test("supports the skip link and returns keyboard focus after closing location selection", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  const trigger = page.getByRole("button", { name: /choose location/i });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("textbox", { name: "Search cities" }),
  ).toBeFocused();
  await expectAccessible(page, "Location dialog on mobile");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});
