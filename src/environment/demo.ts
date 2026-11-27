import {
  isTimeZone,
  nearbyPreset,
  type Environment,
  type Location,
} from "./types";

// Authored examples only. These values are independent of any observed city ranking.
const sampleMorning: Record<string, number> = {
  "New Delhi": 168,
  Mumbai: 112,
  Bengaluru: 74,
  Kolkata: 146,
  Lucknow: 154,
  Gurugram: 178,
  London: 48,
};
const dayShape = [
  145, 144, 148, 151, 158, 168, 177, 174, 168, 160, 150, 140, 129, 120, 113,
  117, 129, 142, 153, 164, 171, 167, 158, 149,
];
const dayFactors = [1, 0.92, 0.85, 0.96];
const hourMs = 3_600_000;

function caseDayMidnight(timezone: string): number {
  const utcDate = Date.UTC(2026, 10, 26);
  const offset = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    timeZoneName: "longOffset",
  })
    .formatToParts(utcDate)
    .find((part) => part.type === "timeZoneName")?.value;
  const match = /^GMT([+-])(\d{2}):(\d{2})$/.exec(offset ?? "");
  if (!match) return utcDate;
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return utcDate - (match[1] === "-" ? -1 : 1) * minutes * 60_000;
}

export function demoEnvironment(location: Location): Environment {
  const preset = nearbyPreset(location.lat, location.lon);
  const timezone = isTimeZone(location.timezone)
    ? location.timezone
    : (preset?.timezone ?? "UTC");
  const morning = preset ? sampleMorning[preset.name] : 128;
  const midnight = caseDayMidnight(timezone);
  const scale = morning / 168;
  const tenth = (value: number) => Math.round(value * 10) / 10;
  const hourly = dayFactors.flatMap((dayFactor, day) =>
    dayShape.map((value, hour) => ({
      time: new Date(midnight + (day * 24 + hour) * hourMs).toISOString(),
      aqi: Math.round(value * scale * dayFactor),
      pm25: tenth(((79.6 * value) / 168) * scale * dayFactor),
    })),
  );
  const updatedAt = new Date(midnight + 8 * hourMs).toISOString();
  return {
    mode: "demo",
    stale: false,
    source: "AEROVA synthetic demonstration data",
    updatedAt,
    fetchedAt: updatedAt,
    timezone,
    aqi: morning,
    hourly,
    pollutants: {
      pm25: tenth(79.6 * scale),
      pm10: tenth(142.4 * scale),
      no2: tenth(39.8 * scale),
      o3: tenth(53.2 * scale),
      so2: tenth(13.4 * scale),
      co: tenth(680 * scale),
    },
    weather: { temp: 17, humidity: 64, wind: 4.2 },
  };
}
