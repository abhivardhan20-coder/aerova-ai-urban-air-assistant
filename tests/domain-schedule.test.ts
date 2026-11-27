import { describe, expect, it } from "vitest";
import {
  chooseRoutine,
  dayForecast,
  exposureFor,
  isActivityList,
  isoDay,
  minuteText,
  type Activity,
  type ForecastBand,
} from "../src/domain/planner";
import { familyActions, familyGroup, smogLevel } from "../src/domain/family";

const forecast = (values: (number | null)[], offset = 6): ForecastBand[] =>
  values.map((aqi, i) => ({
    start: (offset + i) * 60,
    end: (offset + i + 1) * 60,
    aqi,
    pm25: aqi === null ? null : aqi / 2,
  }));
const activity = (patch: Partial<Activity> = {}): Activity => ({
  id: "jog",
  kind: "exercise",
  start: 420,
  duration: 60,
  flex: 60,
  ...patch,
});
const household = {
  workStart: "09:00",
  workEnd: "17:00",
  schoolTime: "08:00",
  lifestyle: "office",
  transit: true,
  sensitive: false,
};
describe("forecast-constrained routines", () => {
  it("projects UTC hour bands into the selected city's wall clock and handles half-hour time zones", () => {
    const bands = dayForecast(
      [
        { time: "2026-01-01T18:00:00Z", aqi: 80, pm25: 5 },
        { time: "2026-01-01T19:00:00Z", aqi: 81, pm25: 10 },
      ],
      "Asia/Kolkata",
      "2026-01-02",
    );
    expect(bands).toEqual([
      { start: 0, end: 30, aqi: 80, pm25: 5 },
      { start: 30, end: 90, aqi: 81, pm25: 10 },
    ]);
    expect(exposureFor(bands, 0, 60)).toEqual({ peak: 81, proxy: 7.5 });
    expect(isoDay(new Date("2026-01-01T18:30:00Z"), "Asia/Kolkata")).toBe(
      "2026-01-02",
    );
    expect(minuteText(375)).toBe("06:15");
  });
  it("requires complete intervals, honors genuine zero and rejects an ambiguous or missing interval", () => {
    expect(exposureFor(forecast([80, null]), 360, 90)).toEqual({
      peak: null,
      proxy: null,
    });
    const bands = forecast([0, 50]);
    bands[1].pm25 = null;
    expect(exposureFor(bands, 360, 60)).toEqual({ peak: 0, proxy: 0 });
    expect(exposureFor(bands, 360, 90)).toEqual({ peak: 50, proxy: null });
    expect(exposureFor([...bands, bands[0]], 360, 30)).toEqual({
      peak: null,
      proxy: null,
    });
    expect(exposureFor([], 0, 0)).toEqual({ peak: null, proxy: null });
  });
  it("does not attribute a repeated local hour to either of its two physical intervals", () => {
    const hours = [
      "2026-10-25T00:00:00Z",
      "2026-10-25T01:00:00Z",
      "2026-10-25T02:00:00Z",
    ].map((time, i) => ({ time, aqi: 70 + i * 5, pm25: 10 + i }));
    const bands = dayForecast(hours, "Europe/London", "2026-10-25");
    expect(exposureFor(bands, 60, 30)).toEqual({ peak: null, proxy: null });
    expect(exposureFor(bands, 120, 30)).toEqual({ peak: 80, proxy: 6 });
  });
  it("keeps flexible outdoor work inside the actual shift, including overnight shifts", () => {
    const task = activity({ kind: "work", start: 540, duration: 60, flex: 60 });
    expect(
      chooseRoutine([task], forecast([20, 120, 100], 8), {
        ...household,
        lifestyle: "outdoor",
      })[0].time,
    ).toBe(600);
    const night = {
      ...household,
      lifestyle: "outdoor",
      workStart: "22:00",
      workEnd: "06:00",
    };
    expect(
      chooseRoutine(
        [activity({ kind: "work", start: 360, flex: 60 })],
        forecast([90, 10, 10], 5),
        night,
      )[0].time,
    ).toBe(300);
  });
  it("chooses a lower forecast peak within flexibility, retains fixed travel and calculates both proxies", () => {
    const result = chooseRoutine(
      [activity()],
      forecast([140, 110, 60, 80]),
      household,
    )[0];
    expect(result).toMatchObject({
      time: 480,
      status: "shifted",
      before: { peak: 110, proxy: 55 },
      after: { peak: 60, proxy: 30 },
    });
    const fixed = chooseRoutine(
      [activity({ kind: "school", start: 450, duration: 30, flex: 0 })],
      forecast([200, 200, 20]),
      household,
    )[0];
    expect(fixed).toMatchObject({ time: 450, status: "precautions" });
  });
  it("preserves working hours and fixed events and flags impossible school arrival", () => {
    const occupied = activity({
      id: "shop",
      kind: "shopping",
      start: 480,
      duration: 60,
      flex: 0,
    });
    const flex = activity({ start: 450, duration: 60, flex: 120 });
    const result = chooseRoutine(
      [flex, occupied],
      forecast([70, 90, 20, 5, 10]),
      household,
    );
    expect(result[0].time + 60).toBeLessThanOrEqual(480);
    expect(
      chooseRoutine(
        [activity({ kind: "school", start: 480, duration: 30, flex: 0 })],
        [],
        household,
      )[0].status,
    ).toBe("conflict");
  });
  it("substitutes optional outdoor exertion on bad days without assigning an indoor concentration", () => {
    const advice = chooseRoutine(
      [activity()],
      forecast([190, 190, 190, 190]),
      household,
    )[0];
    expect(advice.status).toBe("indoors");
    expect(advice.after.proxy).toBeNull();
    expect(
      chooseRoutine([activity()], forecast([115, 115, 115]), {
        ...household,
        sensitive: true,
      })[0].status,
    ).toBe("indoors");
    expect(
      chooseRoutine(
        [activity({ kind: "pet" })],
        forecast([250, 240, 245]),
        household,
      )[0].status,
    ).toBe("precautions");
  });
  it("handles stale or absent forecast, elapsed hours and indoor routines explicitly", () => {
    expect(chooseRoutine([activity()], [], household)[0].status).toBe(
      "unknown",
    );
    expect(
      chooseRoutine(
        [activity({ flex: 0 })],
        forecast([10, 20]),
        household,
        500,
      )[0].status,
    ).toBe("elapsed");
    expect(
      chooseRoutine([activity({ kind: "cooking", flex: 0 })], [], household)[0]
        .status,
    ).toBe("indoor");
    expect(isActivityList([activity()])).toBe(true);
    expect(isActivityList([activity({ duration: NaN })])).toBe(false);
    expect(isActivityList([activity(), activity()])).toBe(false);
  });
});
describe("family and winter smog advice", () => {
  it("responds to US AQI categories and distinguishes missing data", () => {
    expect([null, 50, 100, 101, 151, 201, 301].map(smogLevel)).toEqual([
      "unknown",
      "usual",
      "usual",
      "sensitive",
      "elevated",
      "very",
      "extreme",
    ]);
    expect(smogLevel(-1)).toBe("unknown");
  });
  it("adapts the first guidance item to each family audience", () => {
    for (const group of [
      "child",
      "teen",
      "adult",
      "elder",
      "worker",
      "sensitive",
    ] as const) {
      const actions = familyActions(group, 210);
      expect(actions.map((a) => a.id)).toContain(group);
      expect(actions.some((a) => a.id === "outdoors")).toBe(true);
    }
    expect(familyGroup("children", "office", false)).toBe("child");
    expect(familyGroup("elders", "retired", false)).toBe("elder");
    expect(familyGroup("individual", "outdoor", false)).toBe("worker");
    expect(familyGroup("couple", "office", true)).toBe("sensitive");
  });
});
