import type { Location } from "./environment/types";
import { objectLike } from "./domain/shared";

const profileOptions = {
  household: [
    "individual",
    "couple",
    "children",
    "elders",
    "multigenerational",
    "community",
  ],
  lifestyle: [
    "student",
    "office",
    "remote",
    "outdoor",
    "homemaker",
    "retired",
    "commuter",
  ],
  transport: [
    "petrol",
    "diesel",
    "motorcycle",
    "ev",
    "carpool",
    "bus",
    "metro",
    "bicycle",
    "walk",
    "remote",
  ],
  budget: ["zero", "low", "flexible"],
  home: ["apartment", "house"],
  fuel: ["gas", "electric", "solid"],
  ventilation: ["typical", "limited", "cross"],
} as const;
export type ProfileOptionKey = keyof typeof profileOptions;
type ProfileChoices = {
  [Key in ProfileOptionKey]: (typeof profileOptions)[Key][number];
};
export const profileOptionKeys = Object.keys(profileOptions) as ProfileOptionKey[];

export function isProfileOption<Key extends ProfileOptionKey>(
  key: Key,
  value: unknown,
): value is Profile[Key] {
  return (
    typeof value === "string" &&
    profileOptions[key].some((option) => option === value)
  );
}

export type Profile = ProfileChoices & {
  exhaust: boolean;
  purifier: boolean;
  householdSize: number;
  transit: boolean;
  sensitive: boolean;
  workStart: string;
  workEnd: string;
  schoolTime: string;
};
export const defaultProfile: Profile = {
  household: "individual",
  lifestyle: "office",
  transport: "petrol",
  budget: "low",
  home: "apartment",
  fuel: "gas",
  ventilation: "typical",
  exhaust: false,
  purifier: false,
  householdSize: 1,
  transit: true,
  sensitive: false,
  workStart: "09:00",
  workEnd: "18:00",
  schoolTime: "08:00",
};
export type ActionEntry = {
  id: string;
  date: string;
  title: string;
  kind: "travel" | "indoor" | "routine" | "family" | "community";
  co2Kg: number;
  vehicleKm: number;
};
const shortText = (v: unknown, max: number): v is string =>
  typeof v === "string" && v.length <= max;
const bounded = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
export function isProfile(v: unknown): v is Profile {
  if (!objectLike(v)) return false;
  return (
    profileOptionKeys.every((key) => isProfileOption(key, v[key])) &&
    ["exhaust", "purifier", "transit", "sensitive"].every(
      (k) => typeof v[k] === "boolean",
    ) &&
    bounded(v.householdSize, 1, 40) &&
    Number.isInteger(v.householdSize) &&
    ["workStart", "workEnd", "schoolTime"].every(
      (k) => typeof v[k] === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v[k]),
    )
  );
}
export function isLocation(v: unknown): v is Location {
  if (
    !objectLike(v) ||
    !shortText(v.name, 100) ||
    !v.name.trim() ||
    !shortText(v.region, 100) ||
    !shortText(v.country, 100) ||
    !bounded(v.lat, -90, 90) ||
    !bounded(v.lon, -180, 180) ||
    !shortText(v.timezone, 80)
  )
    return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: v.timezone });
    return true;
  } catch {
    return false;
  }
}
export function isAction(v: unknown): v is ActionEntry {
  return (
    objectLike(v) &&
    shortText(v.id, 80) &&
    shortText(v.title, 300) &&
    shortText(v.date, 40) &&
    Number.isFinite(Date.parse(v.date)) &&
    typeof v.kind === "string" &&
    ["travel", "indoor", "routine", "family", "community"].includes(v.kind) &&
    bounded(v.co2Kg, -1e6, 1e6) &&
    bounded(v.vehicleKm, -1e6, 1e6)
  );
}
export function restore<T>(
  raw: string | null,
  validate: (v: unknown) => v is T,
  fallback: T,
): T {
  if (raw === null) return fallback;
  try {
    const candidate: unknown = JSON.parse(raw);
    return validate(candidate) ? candidate : fallback;
  } catch {
    return fallback;
  }
}
