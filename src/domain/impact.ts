import { dayOffset, isoDay } from "./planner";

export interface ImpactRecord {
  date: string;
  kind: string;
  co2Kg: number;
  vehicleKm: number;
}
export function summarizeImpact<T extends ImpactRecord>(
  entries: T[],
  days: 7 | 30,
  zone: string,
  now: Date,
) {
  const today = isoDay(now, zone);
  const first = dayOffset(today, 1 - days);
  const daily = Array.from({ length: days }, (_, index) => ({
    day: dayOffset(first, index),
    count: 0,
  }));
  const buckets = new Map(daily.map((d) => [d.day, d]));
  const list: T[] = [];
  let co2Kg = 0,
    vehicleKm = 0,
    journeys = 0,
    household = 0,
    routines = 0;
  for (const entry of entries) {
    const time = Date.parse(entry.date);
    if (!Number.isFinite(time) || time > now.getTime()) continue;
    const bucket = buckets.get(isoDay(new Date(time), zone));
    if (!bucket) continue;
    bucket.count++;
    list.push(entry);
    co2Kg += entry.co2Kg;
    vehicleKm += entry.vehicleKm;
    if (entry.kind === "travel") journeys++;
    if (entry.kind === "family" || entry.kind === "indoor") household++;
    if (entry.kind === "routine") routines++;
  }
  list.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  return {
    count: list.length,
    journeys,
    household,
    routines,
    co2Kg,
    vehicleKm,
    daily,
    list,
  };
}

// Prefix potentially executable spreadsheet text, including whitespace-prefixed formulas.
export function csvCell(value: string | number): string {
  const text =
    typeof value === "string" && /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(value)
      ? "'" + value
      : String(value);
  return '"' + text.replaceAll('"', '""') + '"';
}
