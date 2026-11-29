import { describe, expect, it } from "vitest";
import {
  forecastPlot,
  forecastTickIndices,
  forecastTimeFormatters,
  forecastWindow,
  nearestForecastHour,
} from "@/dashboard/forecast-model";

const sample = (time: string, aqi: number | null) => ({
  time,
  aqi,
  pm25: aqi === null ? null : 25,
});

describe("hourly forecast", () => {
  it("uses elapsed hours, includes the current modeled hour, and keeps a missing hour", () => {
    const hours = forecastWindow(
      [
        sample("2026-11-29T02:30:00Z", 180),
        sample("2026-11-29T03:30:00Z", 160),
        sample("2026-11-29T05:30:00Z", 140),
        sample("2026-11-30T03:30:00Z", 125),
      ],
      "2026-11-29T04:00:00Z",
      24,
    );
    expect(hours).toEqual([
      { time: Date.parse("2026-11-29T03:30:00Z"), aqi: 160, pm25: 25 },
      { time: Date.parse("2026-11-29T04:30:00Z"), aqi: null, pm25: null },
      { time: Date.parse("2026-11-29T05:30:00Z"), aqi: 140, pm25: 25 },
    ]);
    const plot = forecastPlot(hours, 340);
    expect(plot?.segments.map((segment) => segment.kind)).toEqual([
      "point",
      "point",
    ]);
    expect(plot?.samples[1].y).toBeNull();
    expect(forecastTickIndices(hours.length, 340, 24)).toEqual([0, 1, 2]);
  });

  it("leaves a leading gap when the forecast starts after the modeled hour", () => {
    const hours = forecastWindow(
      [sample("2026-11-29T05:00:00Z", 160)],
      "2026-11-29T04:15:00Z",
      72,
    );
    expect(hours).toEqual([
      { time: Date.parse("2026-11-29T04:00:00Z"), aqi: null, pm25: null },
      { time: Date.parse("2026-11-29T05:00:00Z"), aqi: 160, pm25: 25 },
    ]);
  });

  it("distinguishes repeated local hours using the UTC offset", () => {
    const hours = forecastWindow(
      [sample("2026-11-01T05:00:00Z", 50), sample("2026-11-01T06:00:00Z", 60)],
      "2026-11-01T05:00:00Z",
      72,
    );
    const { axis, detail } = forecastTimeFormatters("en", "America/New_York", 72);
    expect(axis(hours[0].time)).toBe(axis(hours[1].time));
    expect(axis(hours[0].time)).not.toContain(":00");
    expect(detail(hours[0].time)).toContain("GMT-4");
    expect(detail(hours[1].time)).toContain("GMT-5");
  });

  it("keeps the curve level between equal peak readings", () => {
    const hours = forecastWindow(
      [100, 200, 200, 100].map((aqi, i) =>
        sample(`2026-11-29T0${i}:00:00Z`, aqi),
      ),
      "2026-11-29T00:00:00Z",
      24,
    );
    const plot = forecastPlot(hours, 340);
    const curve = plot?.segments[0];
    if (!plot || curve?.kind !== "curve")
      throw new Error("Expected a continuous curve.");
    const [, firstControlY, , secondControlY, , peakY] = curve.line
      .split(" C")[2]
      .split(/[ ,]/)
      .map(Number);
    expect([firstControlY, secondControlY, peakY]).toEqual(
      Array(3).fill(plot.samples[1].y),
    );
  });

  it("keeps one point selectable and clamps pointer selection to the chart range", () => {
    const hours = forecastWindow(
      [sample("2026-11-29T03:30:00Z", 0)],
      "2026-11-29T03:30:00Z",
      24,
    );
    const plot = forecastPlot(hours, 340);
    expect(plot).toMatchObject({
      min: 0,
      max: 0,
      segments: [{ kind: "point" }],
    });
    expect(forecastTickIndices(1, 340, 24)).toEqual([0]);
    expect(nearestForecastHour(-50, 34, 324, 23)).toBe(0);
    expect(nearestForecastHour(179, 34, 324, 23)).toBe(12);
    expect(nearestForecastHour(350, 34, 324, 23)).toBe(23);
    expect(nearestForecastHour(350, 34, 324, 0)).toBe(0);
    expect(forecastPlot([], 340)).toBeNull();
  });
});
