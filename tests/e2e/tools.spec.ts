import { expect, test, type Page } from "@playwright/test";

async function downloadedText(page: Page, click: () => Promise<void>) {
  const downloadReady = page.waitForEvent("download");
  await click();
  const download = await downloadReady;
  const stream = await download.createReadStream();
  if (!stream) throw new Error("Download contents unavailable");
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf-8");
}

test("planner edits, regenerates and restores a saved routine", async ({
  page,
}) => {
  await page.goto("/planner");
  await expect(
    page.getByRole("heading", { name: "Daily Planner", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Add an activity").selectOption("pet");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(
    page.getByText("Generate the plan to apply your edits."),
  ).toBeVisible();
  await page.locator("summary").filter({ hasText: "Pet walk" }).click();
  const editor = page
    .locator("details")
    .filter({ has: page.locator("summary").filter({ hasText: "Pet walk" }) });
  await editor.getByLabel("Usual start").fill("18:30");
  await editor.getByLabel("Time flexibility").selectOption("0");
  await page.getByRole("button", { name: "Generate plan" }).click();
  await expect(
    page.getByRole("heading", { name: "Pet walk", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .locator("article")
      .filter({
        has: page.getByRole("heading", { name: "Pet walk", exact: true }),
      }),
  ).toContainText("18:30");
  await page.getByRole("button", { name: "Save routine" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Routine saved" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Pet walk", exact: true }),
  ).toBeVisible();
});

test("indoor source priorities, CADR and a user-confirmed action persist", async ({
  page,
}) => {
  await page.goto("/indoor");
  await page.getByLabel("Tobacco smoke").check();
  await page.getByLabel("Spending limit").selectOption("flexible");
  await expect(
    page.getByRole("heading", { name: "Size a particle cleaner for one room" }),
  ).toBeVisible();
  await page.getByLabel("Spending limit").selectOption("zero");
  await expect(
    page.getByRole("heading", { name: "Size a particle cleaner for one room" }),
  ).toHaveCount(0);
  await page.getByLabel("Ceiling height (m)").fill("2.5");
  await expect(page.locator(".tool-difference")).toContainText("150");
  await expect(page.locator(".tool-difference")).toContainText("30 m³");
  const action = page
    .locator("article")
    .filter({
      has: page.getByRole("heading", { name: "Keep smoke outside the home" }),
    });
  await action.getByRole("button", { name: "I did this today" }).click();
  await page.reload();
  await expect(action.getByRole("button", { name: "Recorded" })).toBeDisabled();
  await page.goto("/impact");
  await expect(
    page.getByRole("heading", { name: "Keep smoke outside the home" }),
  ).toBeVisible();
});

test("travel simulates a shared car, checks feasibility and logs exactly one actual return", async ({
  page,
}) => {
  await page.goto("/travel");
  const proposed = page.getByRole("group", { name: "Proposed alternative" });
  await proposed.getByLabel("Transport mode").selectOption("carpool");
  await proposed.getByLabel("People in vehicle, including driver").fill("2");
  await expect(page.locator(".tool-difference")).toContainText("19.38");
  await expect(page.getByRole("table")).toContainText("3.23");
  await page.getByRole("slider").focus();
  await page.keyboard.press("End");
  await expect(page.locator(".tool-difference")).toContainText("32.3");
  await page
    .locator("summary")
    .filter({ hasText: "Annual schedule, fares" })
    .click();
  await page.getByLabel("Alternative return cost").fill("100");
  await page.getByLabel("Daily travel budget").fill("50");
  await expect(
    page.getByText("The alternative exceeds your daily travel budget."),
  ).toBeVisible();
  await page
    .getByLabel("My usual vehicle stayed parked", { exact: false })
    .check();
  await page.getByRole("button", { name: "Confirm completed journey" }).click();
  await expect(
    page.getByRole("button", { name: "Recorded", exact: true }),
  ).toBeDisabled();
  await page.getByRole("link", { name: "View in Impact Tracker" }).click();
  await expect(
    page.getByRole("heading", { name: "Petrol car → Petrol carpool · 20 km" }),
  ).toBeVisible();
  await expect(
    page.locator(".tool-metric").filter({ hasText: "kg net CO₂e avoided" }),
  ).toContainText("1.62");
  await expect(
    page
      .locator(".tool-metric")
      .filter({ hasText: "Private vehicle km avoided" }),
  ).toContainText("20");
  await expect(
    page.locator(".tool-metric").filter({ hasText: "Completed journeys" }),
  ).toContainText("1");
});

test("family plan downloads in Hindi and calendar reminder contains an actual alarm", async ({
  page,
}) => {
  await page.goto("/family");
  await page.getByLabel("Teenagers").check();
  await expect(page.getByRole("heading", { name: "Teenagers" })).toBeVisible();
  await page
    .getByRole("combobox", { name: "Interface language" })
    .selectOption("hi");
  await expect(
    page.getByRole("heading", { name: "परिवार की देखभाल", exact: true }),
  ).toBeVisible();
  const plan = await downloadedText(page, () =>
    page.getByRole("button", { name: "परिवार की योजना डाउनलोड करें" }).click(),
  );
  expect(plan).toContain("नमूना स्थिति");
  expect(plan).toContain("कोच");
  const alarm = await downloadedText(page, () =>
    page.getByRole("button", { name: "रिमाइंडर डाउनलोड करें" }).click(),
  );
  expect(alarm).toContain("BEGIN:VCALENDAR");
  expect(alarm).toMatch(/DTSTART:\d{8}T\d{6}Z/);
  expect(alarm).toContain("TRIGGER:-PT10M");
});

test("impact weekly goal, thirty-day report and formula-safe export reflect only confirmed actions", async ({
  page,
}) => {
  await page.goto("/impact");
  await expect(
    page.getByText(/No actions recorded in this period/),
  ).toBeVisible();
  await page.getByLabel("Target actions per week").fill("8");
  await page.getByRole("button", { name: "Save goal" }).click();
  await page.getByLabel("What did you do?").fill("=Wet mopped the bedroom");
  await page.getByRole("button", { name: "Confirm completed action" }).click();
  await expect(
    page.getByRole("heading", { name: "=Wet mopped the bedroom", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Last 30 days" }).click();
  await expect(
    page.getByRole("button", { name: "Last 30 days" }),
  ).toHaveAttribute("aria-pressed", "true");
  const csv = await downloadedText(page, () =>
    page.getByRole("button", { name: "Export report" }).click(),
  );
  expect(csv).toContain('"Confirmed actions","1"');
  expect(csv).toContain('"\'=Wet mopped the bedroom"');
  await page.reload();
  await expect(page.getByLabel("Target actions per week")).toHaveValue("8");
  await expect(page.locator("progress")).toHaveAttribute("value", "1");
});

test("missing live forecast produces general rather than numerical planning advice", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("aerova.v1.mode", JSON.stringify("live")),
  );
  await page.route("**/api/air-quality?**", (r) =>
    r.fulfill({
      status: 503,
      contentType: "application/json",
      body: '{"error":"Unavailable"}',
    }),
  );
  await page.goto("/planner");
  await expect(
    page.getByText(/A fresh hourly forecast is unavailable/),
  ).toBeVisible();
  await expect(
    page.getByText("Check locally", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByText(/Outdoor peak \d/)).toHaveCount(0);
});

test("all household routes fit a narrow Hindi dark-theme screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/family");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page
    .getByRole("combobox", { name: "Interface language" })
    .selectOption("hi");
  for (const [path, title] of [
    ["planner", "दैनिक योजना"],
    ["indoor", "घर की हवा"],
    ["family", "परिवार की देखभाल"],
    ["travel", "टिकाऊ यात्रा"],
    ["impact", "प्रभाव ट्रैकर"],
  ]) {
    await page.goto("/" + path);
    await expect(
      page.getByRole("heading", { name: title, exact: true, level: 1 }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      path,
    ).toBe(true);
  }
});
