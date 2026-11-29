import { expect, test } from "@playwright/test";

test("a stalled city search times out and leaves matching preset cities available", async ({
  page,
}) => {
  const requestPaused = Promise.withResolvers<void>();
  await page.route("**/api/geocode?**", async (route) => {
    await requestPaused.promise;
    await route.abort();
  });
  await page.clock.install();
  try {
    await page.goto("/");
    await page.getByRole("button", { name: /choose location/i }).click();
    const dialog = page.getByRole("dialog", { name: "Choose location" });
    const search = dialog.getByRole("textbox", { name: "Search cities" });
    await search.focus();
    await search.pressSequentially("Mum");
    const status = dialog.getByRole("status");
    await expect(status).toHaveText("Searching…");
    await expect(
      dialog.getByRole("button", { name: /Mumbai.*Maharashtra/ }),
    ).toBeVisible();

    await page.clock.fastForward(9_000);
    await expect(status).toHaveText(
      "Online search is unavailable. You can select a listed city.",
    );
    await dialog.getByRole("button", { name: /Mumbai.*Maharashtra/ }).click();
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole("button", { name: /choose location/i }),
    ).toContainText("Mumbai");
  } finally {
    requestPaused.resolve();
  }
});
