import { isoDay, localMinute, parseTime } from "./planner";
import type { Language } from "./shared";

export function reminderTime(
  day: string,
  time: string,
  zone: string,
): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const minute = parseTime(time);
  const dayStart = Date.parse(day + "T00:00:00Z");
  if (
    !Number.isFinite(dayStart) ||
    !Number.isFinite(minute) ||
    new Date(dayStart).toISOString().slice(0, 10) !== day
  )
    return null;
  const naive = dayStart + minute * 60000;
  const offsets = new Set<number>();
  for (const days of [-1, 0, 1]) {
    const probe = new Date(naive + days * 86400000);
    const wall =
      Date.parse(isoDay(probe, zone) + "T00:00:00Z") +
      localMinute(probe, zone) * 60000;
    offsets.add(wall - probe.getTime());
  }
  const possible = [...offsets]
    .map((off) => new Date(naive - off))
    .filter((d) => isoDay(d, zone) === day && localMinute(d, zone) === minute);
  return possible.length === 1 ? possible[0] : null;
}
const utcStamp = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
function fold(line: string) {
  const encoder = new TextEncoder();
  const lines = [""];
  let bytes = 0;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    if (bytes + size > 75) {
      lines.push(" ");
      bytes = 1;
    }
    lines[lines.length - 1] += ch;
    bytes += size;
  }
  return lines.join("\r\n");
}
export function reminderFile(
  time: Date,
  now: Date,
  lang: Language,
  id: string,
) {
  const title =
    lang === "hi" ? "घर की वायु योजना देखें" : "Check the household air plan";
  const description =
    lang === "hi"
      ? "बाहर जाने से पहले स्थानीय वायु पूर्वानुमान देखें।"
      : "Recheck the local air forecast before going out.";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Aerova AI//Household Reminder//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:" + id + "@aerova.local",
    "DTSTAMP:" + utcStamp(now),
    "DTSTART:" + utcStamp(time),
    "DURATION:PT10M",
    "SUMMARY:" + title,
    "DESCRIPTION:" + description,
    "BEGIN:VALARM",
    "TRIGGER:-PT10M",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + title,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
