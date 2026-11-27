import { bi, within } from "./shared";

export const activityNames = {
  exercise: bi("Outdoor exercise", "बाहर व्यायाम"),
  school: bi("School commute", "स्कूल जाना"),
  office: bi("Work commute", "काम पर जाना"),
  work: bi("Outdoor work", "खुले में काम"),
  shopping: bi("Shopping", "खरीदारी"),
  cooking: bi("Cooking", "भोजन पकाना"),
  recreation: bi("Outdoor play", "बाहर खेलना"),
  pet: bi("Pet walk", "पालतू को टहलाना"),
  cleaning: bi("Household cleaning", "घर की सफ़ाई"),
};
export type ActivityKind = keyof typeof activityNames;
export type Activity = {
  id: string;
  kind: ActivityKind;
  start: number;
  duration: number;
  flex: number;
};
export type ForecastBand = {
  start: number;
  end: number;
  aqi: number | null;
  pm25: number | null;
};
export type ForecastHour = {
  time: string;
  aqi: number | null;
  pm25: number | null;
};
export interface ScheduleProfile {
  workStart: string;
  workEnd: string;
  schoolTime: string;
  lifestyle: string;
  transit: boolean;
  sensitive: boolean;
}
export type PlanStatus =
  | "shifted"
  | "kept"
  | "indoors"
  | "precautions"
  | "unknown"
  | "indoor"
  | "elapsed"
  | "conflict";
type WindowData = { peak: number | null; proxy: number | null };
export interface PlanItem {
  activity: Activity;
  time: number;
  status: PlanStatus;
  before: WindowData;
  after: WindowData;
}
const empty = (): WindowData => ({ peak: null, proxy: null });

export function isActivityList(v: unknown): v is Activity[] {
  return (
    Array.isArray(v) &&
    v.length <= 12 &&
    v.every(
      (a) =>
        a &&
        typeof a === "object" &&
        typeof a.id === "string" &&
        /^[\w-]{1,60}$/.test(a.id) &&
        Object.hasOwn(activityNames, a.kind) &&
        Number.isInteger(a.start) &&
        within(a.start, 0, 1439) &&
        Number.isInteger(a.duration) &&
        within(a.duration, 5, 240) &&
        a.start + a.duration <= 1440 &&
        Number.isInteger(a.flex) &&
        within(a.flex, 0, 360),
    ) &&
    new Set(v.map((a) => a.id)).size === v.length
  );
}

const formatters = new Map<string, Intl.DateTimeFormat>();
function cityClock(date: Date, zone: string) {
  let format = formatters.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    formatters.set(zone, format);
  }
  const parts = Object.fromEntries(
    format.formatToParts(date).map((p) => [p.type, p.value]),
  );
  return {
    day: [parts.year, parts.month, parts.day].join("-"),
    minute: Number(parts.hour) * 60 + Number(parts.minute),
  };
}
export function isoDay(date: Date, zone: string) {
  return cityClock(date, zone).day;
}
export function localMinute(date: Date, zone: string) {
  return cityClock(date, zone).minute;
}
export function dayOffset(day: string, days: number) {
  return new Date(Date.parse(day + "T00:00:00Z") + days * 86400000)
    .toISOString()
    .slice(0, 10);
}
export function minuteText(minute: number) {
  return (
    String(Math.floor(minute / 60)).padStart(2, "0") +
    ":" +
    String(minute % 60).padStart(2, "0")
  );
}
export function parseTime(value: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return NaN;
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

export function dayForecast(
  hourly: ForecastHour[],
  zone: string,
  day: string,
): ForecastBand[] {
  const target = Date.parse(day + "T00:00:00Z");
  const bands: ForecastBand[] = [];
  for (const hour of hourly) {
    const timestamp = Date.parse(hour.time);
    if (
      !Number.isFinite(timestamp) ||
      Math.abs(timestamp - target) > 3 * 86400000
    )
      continue;
    const from = cityClock(new Date(timestamp), zone);
    const until = cityClock(new Date(timestamp + 3600000), zone);
    const toMinute = (part: ReturnType<typeof cityClock>) =>
      (Date.parse(part.day + "T00:00:00Z") - target) / 60000 + part.minute;
    const start = toMinute(from),
      end = toMinute(until);
    // On a backward clock change, the following UTC interval can share these wall times.
    // An unavailable band also blocks the second instance of the ambiguous local hour.
    if (end - start < 60 && start < 1440 && start + 60 > 0) {
      bands.push({
        start: Math.max(0, start),
        end: Math.min(1440, start + 60),
        aqi: null,
        pm25: null,
      });
    }
    if (end - start !== 60 || end <= 0 || start >= 1440) continue;
    bands.push({
      start: Math.max(0, start),
      end: Math.min(1440, end),
      aqi: within(hour.aqi, 0, 1000) ? hour.aqi : null,
      pm25: within(hour.pm25, 0, 100000) ? hour.pm25 : null,
    });
  }
  return bands.sort((a, b) => a.start - b.start);
}

export function exposureFor(
  bands: ForecastBand[],
  start: number,
  duration: number,
): WindowData {
  if (!within(start, 0, 1439) || !within(duration, 1, 1440 - start))
    return empty();
  const end = start + duration;
  let cursor = start,
    peak: number | null = 0,
    proxy: number | null = 0;
  for (const band of bands) {
    const left = Math.max(band.start, start),
      right = Math.min(band.end, end);
    if (left >= right) continue;
    if (left !== cursor) return empty();
    peak = peak !== null && band.aqi !== null ? Math.max(peak, band.aqi) : null;
    proxy =
      proxy !== null && band.pm25 !== null
        ? proxy + (band.pm25 * (right - left)) / 60
        : null;
    cursor = right;
  }
  return cursor === end ? { peak, proxy } : empty();
}

type Busy = { start: number; end: number };
const overlaps = (start: number, end: number, other: Busy) =>
  start < other.end && end > other.start;
function eligible(
  a: Activity,
  minute: number,
  profile: ScheduleProfile,
  busy: Busy[],
) {
  const end = minute + a.duration;
  if (minute < 0 || end > 1440 || busy.some((b) => overlaps(minute, end, b)))
    return false;
  const workStart = parseTime(profile.workStart),
    workEnd = parseTime(profile.workEnd);
  if (a.kind === "school") return end <= parseTime(profile.schoolTime);
  if (a.kind === "office") return end <= workStart;
  const blocks =
    workStart <= workEnd
      ? [{ start: workStart, end: workEnd }]
      : [
          { start: 0, end: workEnd },
          { start: workStart, end: 1440 },
        ];
  if (a.kind === "work" && profile.lifestyle === "outdoor") {
    return blocks.some((block) => minute >= block.start && end <= block.end);
  }
  const personal = !["work", "cooking", "cleaning"].includes(a.kind);
  if (
    personal &&
    ["office", "student", "outdoor", "commuter"].includes(profile.lifestyle)
  ) {
    return !blocks.some((block) => overlaps(minute, end, block));
  }
  return true;
}

function outdoorStatus(
  kind: ActivityKind,
  aqi: number,
  sensitive: boolean,
  shifted: boolean,
): PlanStatus {
  const level = Math.round(aqi);
  const exertion = kind === "exercise" || kind === "recreation";
  const precaution =
    level >= 151 ||
    ((sensitive ||
      kind === "school" ||
      kind === "work" ||
      kind === "recreation") &&
      level >= 101);
  if (precaution) return exertion ? "indoors" : "precautions";
  return shifted ? "shifted" : "kept";
}

export function chooseRoutine(
  activities: Activity[],
  bands: ForecastBand[],
  profile: ScheduleProfile,
  earliest = 0,
): PlanItem[] {
  const busy: Busy[] = [];
  const results = new Map<string, PlanItem>();
  // Reserve fixed, then least-flexible activities. Fold results back into the original edit order.
  for (const a of [...activities].sort(
    (x, y) => x.flex - y.flex || x.start - y.start,
  )) {
    const indoor = a.kind === "cooking" || a.kind === "cleaning";
    const before = indoor ? empty() : exposureFor(bands, a.start, a.duration);
    const item: PlanItem = {
      activity: a,
      time: a.start,
      status: "conflict",
      before,
      after: empty(),
    };
    results.set(a.id, item);
    if (a.start + a.flex < earliest) {
      item.status = "elapsed";
      continue;
    }
    const start = Math.max(earliest, a.start - a.flex),
      end = Math.min(1440 - a.duration, a.start + a.flex);
    const times = new Set<number>([
      a.start,
      a.start - a.flex,
      a.start + a.flex,
    ]);
    for (let minute = Math.ceil(start / 15) * 15; minute <= end; minute += 15)
      times.add(minute);
    const candidates = [...times]
      .filter(
        (time) =>
          time >= start && time <= end && eligible(a, time, profile, busy),
      )
      .map((time) => ({
        time,
        data: indoor ? empty() : exposureFor(bands, time, a.duration),
      }))
      .sort(
        (x, y) =>
          (x.data.peak ?? Infinity) - (y.data.peak ?? Infinity) ||
          Math.abs(x.time - a.start) - Math.abs(y.time - a.start) ||
          x.time - y.time,
      );
    const best = candidates[0];
    if (!best) continue;
    item.time = best.time;
    item.status = indoor
      ? "indoor"
      : best.data.peak === null
        ? "unknown"
        : outdoorStatus(
            a.kind,
            best.data.peak,
            profile.sensitive,
            best.time !== a.start,
          );
    item.after =
      item.status === "indoors"
        ? { peak: best.data.peak, proxy: null }
        : best.data;
    busy.push({ start: best.time, end: best.time + a.duration });
  }
  return activities.map((a) => results.get(a.id)!);
}
