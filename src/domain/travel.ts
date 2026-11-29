import { bi, within } from "./shared";

export const modeNames = {
  petrol: bi("Petrol car", "पेट्रोल कार"),
  diesel: bi("Diesel car", "डीज़ल कार"),
  motorcycle: bi("Motorcycle", "मोटरसाइकिल"),
  ev: bi("Electric car", "इलेक्ट्रिक कार"),
  carpool: bi("Petrol carpool", "साझा पेट्रोल कार"),
  bus: bi("Bus", "बस"),
  metro: bi("Metro / light rail", "मेट्रो / लाइट रेल"),
  rail: bi("Passenger train", "यात्री ट्रेन"),
  bicycle: bi("Bicycle", "साइकिल"),
  walk: bi("Walking", "पैदल"),
  remote: bi("Work from home", "घर से काम"),
};
export type TravelMode = keyof typeof modeNames;
export const travelModes = Object.keys(modeNames) as TravelMode[];

// UK DESNZ 2026, revised flat file, Business travel–land. See docs/ENVIRONMENTAL_METHODOLOGY.md.
export const factors: Record<TravelMode, number> = {
  petrol: 0.16152,
  diesel: 0.17265,
  ev: 0.02951,
  motorcycle: 0.11367,
  carpool: 0.16152,
  bus: 0.10151,
  metro: 0.02121,
  rail: 0.03092,
  walk: 0,
  bicycle: 0,
  remote: 0,
};
export const privateModes: readonly TravelMode[] = [
  "petrol",
  "diesel",
  "motorcycle",
  "ev",
  "carpool",
];
export const transitModes: readonly TravelMode[] = ["metro", "rail", "bus"];
export const openAirModes: readonly TravelMode[] = [
  "walk",
  "bicycle",
  "motorcycle",
];
export const isTravelMode = (v: string): v is TravelMode =>
  Object.hasOwn(modeNames, v);

export interface Trip {
  mode: TravelMode;
  occupants: number;
  factor?: number;
}
export interface TravelScenario {
  distance: number;
  days: number;
  changedDays: number;
  weeks: number;
  baseline: Trip;
  alternative: Trip;
}
const MONTHS_PER_YEAR = 12;

// distanceKm is actual distance travelled; the scenario UI accepts one-way distance and doubles it once.
export function tripEmissions(distanceKm: number, trip: Trip): number | null {
  if (!within(distanceKm, 0, 1000) || !isTravelMode(trip.mode)) return null;
  const vehicle = privateModes.includes(trip.mode);
  const maximumOccupancy = trip.mode === "motorcycle" ? 2 : 8;
  if (
    vehicle &&
    (!Number.isInteger(trip.occupants) ||
      !within(
        trip.occupants,
        trip.mode === "carpool" ? 2 : 1,
        maximumOccupancy,
      ))
  )
    return null;
  const factor = trip.factor ?? factors[trip.mode];
  if (
    !within(factor, 0, 10) ||
    (!vehicle && !transitModes.includes(trip.mode) && factor !== 0)
  )
    return null;
  return (distanceKm * factor) / (vehicle ? trip.occupants : 1);
}

export function compareTrips({
  distance,
  days,
  changedDays,
  weeks,
  baseline,
  alternative,
}: TravelScenario) {
  if (
    !within(distance, 0.1, 500) ||
    !Number.isInteger(days) ||
    !within(days, 1, 7) ||
    !Number.isInteger(changedDays) ||
    !within(changedDays, 0, days) ||
    !Number.isInteger(weeks) ||
    !within(weeks, 1, 52)
  )
    return null;
  const baselineDay = tripEmissions(distance * 2, baseline);
  const alternativeDay = tripEmissions(distance * 2, alternative);
  if (baselineDay === null || alternativeDay === null) return null;
  const daily = baselineDay - alternativeDay;
  const weekly = daily * changedDays;
  const annual = weekly * weeks;
  const baselineWeek = baselineDay * days;
  const alternativeWeek =
    baselineDay * (days - changedDays) + alternativeDay * changedDays;
  const baselineYear = baselineWeek * weeks;
  const alternativeYear = alternativeWeek * weeks;
  return {
    baselineDay,
    alternativeDay,
    daily,
    weekly,
    monthly: annual / MONTHS_PER_YEAR,
    annual,
    baselineWeek,
    alternativeWeek,
    baselineMonth: baselineYear / MONTHS_PER_YEAR,
    alternativeMonth: alternativeYear / MONTHS_PER_YEAR,
    baselineYear,
    alternativeYear,
  };
}

export type TravelComparison = NonNullable<ReturnType<typeof compareTrips>>;

export function canDisplacePrivateTrip(
  baseline: TravelMode,
  alternative: TravelMode,
): boolean {
  return (
    privateModes.includes(baseline) &&
    (!privateModes.includes(alternative) || alternative === "carpool")
  );
}

export function privateKmAvoided(
  distanceKm: number,
  baseline: TravelMode,
  alternative: TravelMode,
  usualVehicleStayedParked: boolean,
) {
  if (
    !within(distanceKm, 0, 1000) ||
    !usualVehicleStayedParked ||
    !canDisplacePrivateTrip(baseline, alternative)
  )
    return 0;
  return distanceKm;
}
