import type { Language } from "@/domain/shared";
import type { Environment } from "@/environment/types";

export type ForecastPeriod = 24 | 72;
type Hour = Environment["hourly"][number];
const hourMs = 3_600_000;

/** Slot zero is the modeled hour in effect at updatedAt. Keep the source's minute offset. */
export function forecastWindow(
  hourly: readonly Hour[] | undefined,
  updatedAt: string | undefined,
  period: ForecastPeriod,
) {
  const reference = Date.parse(updatedAt ?? "");
  const hours: { time: number; aqi: number | null; pm25: number | null }[] = [];
  if (!hourly || !Number.isFinite(reference)) return hours;

  let start = 0;
  for (const sample of hourly) {
    const time = Date.parse(sample.time);
    const index = Math.ceil((time - reference) / hourMs);
    if (!Number.isFinite(index) || index < 0 || index >= period) continue;
    if (!hours.length) start = time - index * hourMs;
    hours[index] = { time, aqi: sample.aqi, pm25: sample.pm25 };
  }
  for (let i = 0; i < hours.length; i++) {
    hours[i] ??= { time: start + i * hourMs, aqi: null, pm25: null };
  }
  return hours;
}

type ForecastHours = ReturnType<typeof forecastWindow>;

export function forecastTimeFormatters(
  language: Language,
  timeZone: string,
  period: ForecastPeriod,
) {
  const locale = language === "hi" ? "hi-IN" : "en-IN";
  const clock = {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  } as const;
  const axis = new Intl.DateTimeFormat(locale, {
    ...clock,
    weekday: period === 72 ? "short" : undefined,
  });
  const detail = new Intl.DateTimeFormat(locale, {
    ...clock,
    day: "numeric",
    month: "short",
    timeZoneName: "shortOffset",
  });
  return {
    axis: (time: number) => axis.format(time).replace(":00", ""),
    detail: detail.format,
  };
}

export const plotTop = 13;
export const plotBottom = 126;
const plotLeft = 34;
const plotRightMargin = 16;
type Point = { x: number; y: number };
type Segment =
  | { kind: "point"; point: Point }
  | { kind: "curve"; line: string; area: string };

function shape(points: Point[]): Segment {
  const first = points[0];
  if (points.length === 1) return { kind: "point", point: first };
  let line = `M${first.x} ${first.y}`;
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1],
      to = points[i];
    const prev = points[Math.max(0, i - 2)],
      next = points[Math.min(points.length - 1, i + 1)];
    // Bound the Bézier control points so a smoothed peak cannot imply an unobserved AQI.
    const min = Math.min(from.y, to.y),
      max = Math.max(from.y, to.y);
    const within = (y: number) => Math.max(min, Math.min(max, y));
    const c1 = within(from.y + (to.y - prev.y) / 6);
    const c2 = within(to.y - (next.y - from.y) / 6);
    line += ` C${from.x + (to.x - prev.x) / 6} ${c1},${to.x - (next.x - from.x) / 6} ${c2},${to.x} ${to.y}`;
  }
  const last = points[points.length - 1];
  return {
    kind: "curve",
    line,
    area: `${line} L${last.x} ${plotBottom} L${first.x} ${plotBottom} Z`,
  };
}

export function forecastPlot(hours: ForecastHours, width: number) {
  const values = hours.flatMap(({ aqi }) => (aqi === null ? [] : [aqi]));
  if (!values.length) return null;
  const min = Math.min(...values),
    max = Math.max(...values);
  const low = Math.max(0, Math.floor((min - 7) / 25) * 25);
  const high = Math.max(low + 25, Math.ceil((max + 10) / 25) * 25);
  const y = (value: number) =>
    plotBottom - ((value - low) / (high - low)) * (plotBottom - plotTop);
  const right = width - plotRightMargin;
  const lastIndex = hours.length - 1;
  const step = (right - plotLeft) / Math.max(1, lastIndex);
  const samples = hours.map(({ aqi }, i) => ({
    x: plotLeft + i * step,
    y: aqi === null ? null : y(aqi),
  }));
  const segments: Segment[] = [];
  let run: Point[] = [];
  for (const { x, y } of samples) {
    if (y !== null) {
      run.push({ x, y });
    } else if (run.length) {
      segments.push(shape(run));
      run = [];
    }
  }
  if (run.length) segments.push(shape(run));
  const ticks = Array.from({ length: 4 }, (_, i) => {
    const value = Math.round(low + ((high - low) * i) / 3);
    return { value, y: y(value) };
  });
  return { min, max, left: plotLeft, right, samples, segments, ticks };
}

export function forecastTickIndices(
  count: number,
  width: number,
  period: ForecastPeriod,
) {
  if (count < 2) return count === 1 ? [0] : [];
  const spacePerLabel = period === 72 ? 105 : 65;
  const capacity = Math.max(
    2,
    Math.floor((width - plotLeft - plotRightMargin) / spacePerLabel) + 1,
  );
  const ticks = Math.min(count, capacity, 6);
  return Array.from({ length: ticks }, (_, i) =>
    Math.round((i * (count - 1)) / (ticks - 1)),
  );
}

export function nearestForecastHour(
  chartX: number,
  left: number,
  right: number,
  lastIndex: number,
) {
  const index = Math.round(((chartX - left) / (right - left)) * lastIndex);
  return Math.max(0, Math.min(lastIndex, index));
}
