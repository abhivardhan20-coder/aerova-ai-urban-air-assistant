import { expect, test } from "@playwright/test";

test("planner restores valid saved durations and flexibility outside the preset options", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "aerova.v1.routine.template",
      JSON.stringify([
        { id: "walk", kind: "pet", start: 1140, duration: 20, flex: 75 },
      ]),
    );
  });
  await page.goto("/planner");
  await page.locator("summary").filter({ hasText: "Pet walk" }).click();
  const duration = page.getByRole("combobox", { name: "Duration", exact: true });
  const flexibility = page.getByRole("combobox", {
    name: "Time flexibility",
    exact: true,
  });
  await expect(duration).toHaveValue("20");
  await expect(flexibility).toHaveValue("75");

  await duration.selectOption("30");
  await page.getByRole("button", { name: "Save routine" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Routine saved" }),
  ).toBeVisible();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("aerova.v1.routine.template") ?? "null"),
  );
  expect(saved).toEqual([
    { id: "walk", kind: "pet", start: 1140, duration: 30, flex: 75 },
  ]);
});
