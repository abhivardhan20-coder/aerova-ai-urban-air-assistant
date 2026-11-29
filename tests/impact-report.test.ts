import { describe, expect, it } from "vitest";
import {
  createImpactReport,
  impactReportCsv,
} from "../src/features/impact/impact-report";
import type { ActionEntry } from "../src/preferences";

const timeZone = "Asia/Kolkata";
const now = new Date("2026-11-29T20:00:00.000Z");

function action(date: string, details: Partial<ActionEntry> = {}): ActionEntry {
  return {
    id: date,
    date,
    title: "Opened the windows at a lower-exposure time",
    kind: "indoor",
    co2Kg: 0,
    vehicleKm: 0,
    ...details,
  };
}

describe("impact reports", () => {
  it("keeps the weekly goal aligned with local calendar days in both reporting periods", () => {
    const beforeWeek = action("2026-11-23T18:29:59.999Z");
    const firstWeekDay = action("2026-11-23T18:30:00.000Z");
    const today = action("2026-11-29T18:30:00.000Z");
    const future = action("2026-11-29T20:00:00.001Z");
    const entries = [firstWeekDay, future, beforeWeek, today];

    const week = createImpactReport(entries, 7, timeZone, now);
    const month = createImpactReport(entries, 30, timeZone, now);

    expect(week.firstDay).toBe("2026-11-24");
    expect(month.firstDay).toBe("2026-11-01");
    expect(week.lastDay).toBe("2026-11-30");
    expect(month.lastDay).toBe(week.lastDay);
    expect(week.list).toEqual([today, firstWeekDay]);
    expect(month.list).toEqual([today, firstWeekDay, beforeWeek]);
    expect(week.weeklyCount).toBe(2);
    expect(month.weeklyCount).toBe(week.weeklyCount);
  });

  it("exports local calendar dates and Hindi labels and preserves zero estimates", () => {
    const indoor = action("2026-11-29T18:30:00.000Z", { title: " =1+1" });
    const indoorOnly = createImpactReport([indoor], 7, timeZone, now);
    expect(impactReportCsv(indoorOnly, "en")).toContain(
      '"Estimated net operational CO2e avoided (kg)",""',
    );

    const trip = action("2026-11-29T18:31:00.000Z", {
      kind: "travel",
      title: "Metro trip",
    });
    const withTrip = createImpactReport([indoor, trip], 7, timeZone, now);
    const csv = impactReportCsv(withTrip, "hi");
    expect(csv).toMatch(
      /^\uFEFF"एरोवा प्रभाव रिपोर्ट","पिछले कैलेंडर दिन","7","Asia\/Kolkata"\r\n/u,
    );
    expect(csv).toContain('"रिपोर्ट की तारीखें","2026-11-24","2026-11-30"');
    expect(csv).toContain('"अनुमानित शुद्ध परिचालन CO2e बचत (किग्रा)","0"');
    expect(csv).toContain(
      `"2026-11-30","${trip.date}","यात्रा","Metro trip","0","0"`,
    );
    expect(csv).toContain(
      `"2026-11-30","${indoor.date}","घर की हवा","' =1+1","",""`,
    );
  });
});
