import { describe, expect, it } from "vitest";
import {
  compareTrips,
  factors,
  tripEmissions,
  privateKmAvoided,
} from "../src/domain/travel";
import {
  assessIndoor,
  cleanAirDelivery,
  isConcernList,
} from "../src/domain/indoor";
import { summarizeImpact, csvCell } from "../src/domain/impact";

const base = { mode: "petrol", occupants: 1 } as const;
const pool = { mode: "carpool", occupants: 2 } as const;
const commute = {
  distance: 10,
  days: 5,
  changedDays: 3,
  weeks: 48,
  baseline: base,
  alternative: pool,
};

describe("commuting scenarios", () => {
  it("uses vehicle-km for cars and shared cars, passenger-km for bus and rail", () => {
    expect(tripEmissions(20, base)).toBeCloseTo(3.2304);
    expect(tripEmissions(20, pool)).toBeCloseTo(1.6152);
    expect(tripEmissions(20, { mode: "bus", occupants: 5 })).toBeCloseTo(
      2.0302,
    );
    expect(tripEmissions(20, { mode: "rail", occupants: 4 })).toBeCloseTo(
      0.6184,
    );
  });
  it("includes power generation for EVs and uses zero operational distance factors for active and remote trips", () => {
    expect(tripEmissions(10, { mode: "ev", occupants: 1 })).toBeCloseTo(0.2951);
    for (const mode of ["bicycle", "walk", "remote"] as const)
      expect(tripEmissions(10, { mode, occupants: 1 })).toBe(0);
    expect(factors.diesel).toBe(0.17265);
    expect(factors.motorcycle).toBe(0.11367);
    expect(factors.metro).toBe(0.02121);
  });
  it("applies documented factor overrides in the correct units", () => {
    expect(tripEmissions(12, { ...pool, factor: 0.3 })).toBeCloseTo(1.8);
    expect(
      tripEmissions(12, { mode: "metro", occupants: 4, factor: 0.055 }),
    ).toBeCloseTo(0.66);
  });
  it("retains unswitched travel days and uses twelve equal average months", () => {
    const result = compareTrips(commute)!;
    expect(result.baselineWeek).toBeCloseTo(16.152);
    expect(result.alternativeWeek).toBeCloseTo(2 * 3.2304 + 3 * 1.6152);
    expect(result.daily).toBeCloseTo(1.6152);
    expect(result.weekly).toBeCloseTo(4.8456);
    expect(result.annual).toBeCloseTo(232.5888);
    expect(result.monthly * 12).toBeCloseTo(result.annual);
    expect(result.baselineYear).toBeCloseTo(775.296);
    expect(result.alternativeYear).toBeCloseTo(542.7072);
    expect(result.baselineMonth - result.alternativeMonth).toBeCloseTo(result.monthly);
  });
  it("preserves increases and allows zero proposed changes", () => {
    expect(
      compareTrips({ ...commute, baseline: pool, alternative: base })!.daily,
    ).toBeLessThan(0);
    expect(compareTrips({ ...commute, changedDays: 0 })!.weekly).toBe(0);
  });
  it("rejects impossible input and never divides a car by zero", () => {
    for (const distance of [-1, Infinity, NaN, 501])
      expect(compareTrips({ ...commute, distance })).toBeNull();
    for (const days of [-1, 0, 2.5, 8])
      expect(compareTrips({ ...commute, days })).toBeNull();
    expect(compareTrips({ ...commute, changedDays: 6 })).toBeNull();
    expect(compareTrips({ ...commute, weeks: 53 })).toBeNull();
    expect(tripEmissions(2, { ...base, occupants: 0 })).toBeNull();
    expect(tripEmissions(2, { ...pool, occupants: 1 })).toBeNull();
    expect(tripEmissions(2, { ...base, factor: NaN })).toBeNull();
  });
  it("records road distance only for a confirmed displaced vehicle", () => {
    expect(privateKmAvoided(20, "petrol", "metro", true)).toBe(20);
    expect(privateKmAvoided(20, "petrol", "carpool", false)).toBe(0);
    expect(privateKmAvoided(20, "petrol", "ev", true)).toBe(0);
    expect(privateKmAvoided(20, "bus", "walk", true)).toBe(0);
  });
});

describe("indoor action priorities", () => {
  it("sizes clean air from volume and requested particle air changes", () => {
    expect(cleanAirDelivery(4, 3, 2.5, 5)).toEqual({ volume: 30, cadr: 150 });
    for (const bad of [0, -1, NaN, Infinity, 101])
      expect(cleanAirDelivery(bad, 3, 2.5, 5)).toBeNull();
    expect(cleanAirDelivery(4, 3, 2.5, 21)).toBeNull();
  });
  const home = {
    fuel: "gas",
    exhaust: false,
    purifier: false,
    ventilation: "limited",
    budget: "zero",
  };
  it("puts reported sources ahead of purchases and respects the selected spending ceiling", () => {
    const result = assessIndoor(
      ["tobacco", "coils", "cooking", "mould"],
      home,
      180,
    );
    expect(result[0].id).toBe("tobacco");
    expect(result.some((r) => r.id === "ventHigh")).toBe(true);
    expect(result.some((r) => r.id === "cookNoHood")).toBe(true);
    expect(result.every((r) => r.budget === "zero")).toBe(true);
  });
  it("adapts filtration, exhaust and damp recommendations to the home", () => {
    const home2 = { ...home, fuel: "solid", exhaust: true, budget: "flexible" };
    const result = assessIndoor(
      ["cooking", "dust", "mould", "products", "incense"],
      home2,
      null,
    );
    for (const key of [
      "solid",
      "cookHood",
      "dust",
      "mould",
      "products",
      "incense",
      "filterNew",
      "ventCheck",
      "hoodCare",
    ]) {
      expect(result.map((r) => r.id)).toContain(key);
    }
    expect(
      assessIndoor([], { ...home2, purifier: true, budget: "low" }, 40).map(
        (r) => r.id,
      ),
    ).toContain("filterCare");
    expect(isConcernList(["cooking", "coils"])).toBe(true);
    expect(isConcernList(["bad"])).toBe(false);
  });
});

describe("confirmed action summaries", () => {
  const entry = (date: string, kind = "travel", co2Kg = 1, vehicleKm = 3) => ({
    date,
    kind,
    co2Kg,
    vehicleKm,
  });
  it("uses rolling local calendar days, excludes future events and sums confirmed actions only", () => {
    const entries = [
      entry("2026-01-01T18:40:00Z"),
      entry("2026-01-01T18:29:00Z"),
      entry("2026-01-06T22:00:00Z", "indoor", 0, 0),
      entry("2026-01-08T10:00:00Z"),
      entry("broken"),
    ];
    const summary = summarizeImpact(
      entries,
      7,
      "Asia/Kolkata",
      new Date("2026-01-07T20:00:00Z"),
    );
    expect(summary).toMatchObject({
      count: 2,
      journeys: 1,
      household: 1,
      co2Kg: 1,
      vehicleKm: 3,
    });
    expect(summary.daily).toHaveLength(7);
    expect(summary.daily.reduce((s, d) => s + d.count, 0)).toBe(2);
  });
  it("escapes commas, quotes and spreadsheet formula prefixes in export cells", () => {
    expect(csvCell('city, "name"')).toBe('"city, ""name"""');
    expect(csvCell(" =1+2")).toBe('"\' =1+2"');
    expect(csvCell(2.5)).toBe('"2.5"');
  });
});
