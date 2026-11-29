import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("asks a contextual question, reads sources, and clears private chat history", async ({
  page,
}) => {
  await page.goto("/assistant");
  await page.getByRole("button", { name: "Cleaner indoor air" }).click();
  await expect(page.locator(".aero-answer")).toBeVisible({ timeout: 50_000 });
  await expect(page.locator(".aero-context")).toContainText("Demo sample");
  await expect(page.locator(".aero-sources a").first()).toHaveAttribute(
    "href",
    /^https:\/\//,
  );
  await page.getByRole("button", { name: "Clear chat" }).click();
  await expect(
    page.getByRole("heading", { name: "What are you planning today?" }),
  ).toBeVisible();
  await expect(page.locator(".aero-answer")).toHaveCount(0);
});

for (const entry of ["suggested", "typed"] as const) {
  test(`keeps composer focus when sending a ${entry} question by keyboard`, async ({
    page,
  }) => {
    const { promise, resolve } = Promise.withResolvers<void>();
    await page.route("**/api/assistant", async (route) => {
      await promise;
      await route.abort("internetdisconnected");
    });
    await page.goto("/assistant");
    const composer = page.getByRole("textbox", { name: "Your question" });
    const send = page.getByRole("button", { name: "Send question" });
    const submit =
      entry === "suggested"
        ? page.getByRole("button", { name: "Cleaner indoor air" })
        : send;
    if (entry === "typed") {
      await composer.pressSequentially("How can I improve indoor air?");
      await expect(send).toBeEnabled();
    }

    try {
      await submit.press("Enter");
      await expect(
        page.getByText("Checking guidance and local conditions…"),
      ).toBeVisible();
      await expect(composer).toBeFocused();
    } finally {
      resolve();
    }

    await expect(
      page.getByRole("article", { name: "Curated guidance" }),
    ).toBeVisible();
    await expect(composer).toBeFocused();
    await page.keyboard.insertText("What should I do tomorrow?");
    await expect(composer).toHaveValue("What should I do tomorrow?");
    await page.keyboard.press("Tab");
    await expect(send).toBeFocused();
  });
}

test("shows urgent help without sending symptom text to the assistant endpoint", async ({
  page,
}) => {
  let assistantCalls = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/assistant") && r.method() === "POST")
      assistantCalls++;
  });
  await page.goto("/assistant");
  await page.getByLabel("Your question").pressSequentially("I cannot breathe");
  await page.getByRole("button", { name: "Send question" }).click();
  await expect(
    page.getByRole("article", { name: "Urgent help" }).getByRole("alert"),
  ).toContainText("Call your local emergency service");
  expect(assistantCalls).toBe(0);
});
test("updates a community carpool projection and exports checked actions", async ({
  page,
}) => {
  await page.goto("/community");
  for (const [label, value] of [
    ["Participating drivers", "5"],
    ["One-way distance (km)", "3"],
    ["Travel days per week", "4"],
  ]) {
    const input = page.getByLabel(label);
    await input.press("ControlOrMeta+a");
    await input.pressSequentially(value);
  }
  await expect(page.locator(".aero-projection")).toContainText("48");
  const boxes = page.locator(".aero-week input[type=checkbox]");
  await expect(boxes).toHaveCount(7);
  await boxes.first().check();
  await expect(page.locator(".aero-feature .pill")).toContainText("1 / 7");
  const receive = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download checklist" }).click();
  const download = await receive;
  expect(download.suggestedFilename()).toBe("aerova-community-en.txt");
  const path = await download.path();
  expect(path).toBeTruthy();
  expect(await readFile(path!, "utf8")).toContain("[✓] Day 1");
});
