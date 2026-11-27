import { expect, it } from "vitest";
import { reminderTime, reminderFile } from "../src/domain/reminders";
it("exports an unambiguous calendar alarm in the household timezone", () => {
  const time = reminderTime("2026-11-26", "07:45", "Asia/Kolkata");
  expect(time?.toISOString()).toBe("2026-11-26T02:15:00.000Z");
  const file = reminderFile(
    time!,
    new Date("2026-11-24T00:00:00Z"),
    "hi",
    "test-id",
  );
  expect(file).toContain("DTSTART:20261126T021500Z");
  expect(file).toContain("TRIGGER:-PT10M");
  expect(file).toContain("BEGIN:VALARM");
  expect(
    file
      .split("\r\n")
      .every((line) => new TextEncoder().encode(line).length <= 75),
  ).toBe(true);
});
it("rejects nonexistent dates, missing local times, DST gaps and repeated wall times", () => {
  expect(reminderTime("2026-02-30", "08:00", "UTC")).toBeNull();
  expect(reminderTime("2026-11-26", "24:00", "UTC")).toBeNull();
  expect(reminderTime("2026-03-29", "01:30", "Europe/London")).toBeNull();
  expect(reminderTime("2026-10-25", "01:30", "Europe/London")).toBeNull();
});
