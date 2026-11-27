import { activityNames } from "@/domain/planner";
import { compareTrips, isTravelMode, modeNames } from "@/domain/travel";
import { type Lang, type SourceId } from "@/knowledge/base";
import {
  budgets,
  groups,
  initialCommunity,
  priorities,
  projectCarpool,
} from "./community";
import type { AssistantRequest } from "./schema";

export interface Scenario {
  data: Record<string, string | boolean>;
  explanation?: string;
  source?: SourceId;
}
function stableCodes(value: unknown, allowed: string[]) {
  if (typeof value !== "string") return [];
  return [
    ...new Set(value.split(",").filter((code) => allowed.includes(code))),
  ];
}
export function scenarioFor(
  focus: AssistantRequest["focus"],
  lang: Lang,
): Scenario {
  if (!focus) return { data: {} };
  const facts = focus.facts ?? {},
    hi = lang === "hi";
  const data: Scenario["data"] = { kind: focus.kind };
  if (focus.kind === "planner") {
    const activities = stableCodes(
      facts.activityKinds,
      Object.keys(activityNames),
    );
    const statuses = stableCodes(facts.planStatuses, [
      "shifted",
      "kept",
      "indoors",
      "precautions",
      "unknown",
      "indoor",
      "elapsed",
      "conflict",
    ]);
    if (activities.length) data.activityTypes = activities.join(", ");
    if (statuses.length) data.plannerDecisions = statuses.join(", ");
    return { data };
  }
  if (focus.kind === "impact") {
    const kinds = stableCodes(facts.kinds, [
      "travel",
      "indoor",
      "routine",
      "family",
      "community",
    ]);
    if (kinds.length) data.recordedTypes = kinds.join(", ");
    if (facts.period === 7 || facts.period === 30)
      data.period = facts.period === 7 ? "past week" : "past month";
    return { data };
  }
  if (focus.kind === "community") {
    for (const [key, choices] of Object.entries({
      group: groups,
      focus: priorities,
      budget: budgets,
    })) {
      if (typeof facts[key] === "string" && Object.hasOwn(choices, facts[key]))
        data[key] = facts[key];
    }
    const { members, drivers, occupancy, distance, days } = facts;
    if (
      typeof members !== "number" ||
      typeof drivers !== "number" ||
      typeof occupancy !== "number" ||
      typeof distance !== "number" ||
      typeof days !== "number"
    )
      return { data };
    const projection = projectCarpool({
      ...initialCommunity,
      members,
      drivers,
      occupancy,
      distance,
      days,
    });
    if (!projection) return { data };
    data.groupSize =
      members <= 30
        ? "small group"
        : members <= 150
          ? "medium group"
          : "large group";
    data.sharedTravel =
      projection.carsAvoided > 0
        ? "can replace existing car trips under entered assumptions"
        : "no separate cars replaced in this scenario";
    return {
      data,
      source: "epa-travel",
      explanation: hi
        ? `दिए गए समूह में सवारी साझा करने से हफ़्ते में अनुमानित ${projection.tripsAvoided} एकतरफ़ा कार यात्राएँ टल सकती हैं।`
        : `For the group scenario you entered, an estimated ${projection.tripsAvoided} one-way car journeys could be avoided each week.`,
    };
  }
  const {
    usualMode,
    alternativeMode,
    oneWayKm,
    usualDays,
    changedDays,
    commuteWeeks,
    usualOccupants,
    alternativeOccupants,
    usualFactor,
    alternativeFactor,
  } = facts;
  if (typeof usualMode === "string" && isTravelMode(usualMode))
    data.usualMode = usualMode;
  if (typeof alternativeMode === "string" && isTravelMode(alternativeMode))
    data.alternativeMode = alternativeMode;
  if (
    typeof usualMode !== "string" ||
    !isTravelMode(usualMode) ||
    typeof alternativeMode !== "string" ||
    !isTravelMode(alternativeMode) ||
    typeof oneWayKm !== "number" ||
    typeof usualDays !== "number" ||
    typeof changedDays !== "number" ||
    typeof commuteWeeks !== "number" ||
    typeof usualOccupants !== "number" ||
    typeof alternativeOccupants !== "number" ||
    (usualFactor !== undefined && typeof usualFactor !== "number") ||
    (alternativeFactor !== undefined && typeof alternativeFactor !== "number")
  )
    return { data };
  const totals = compareTrips({
    distance: oneWayKm,
    days: usualDays,
    changedDays,
    weeks: commuteWeeks,
    baseline: {
      mode: usualMode,
      occupants: usualOccupants,
      factor: usualFactor,
    },
    alternative: {
      mode: alternativeMode,
      occupants: alternativeOccupants,
      factor: alternativeFactor,
    },
  });
  if (!totals) return { data };
  data.emissionsComparison =
    totals.weekly > 0
      ? "lower operating emissions"
      : totals.weekly < 0
        ? "higher operating emissions"
        : "same operating emissions";
  data.factorBasis =
    usualFactor !== undefined || alternativeFactor !== undefined
      ? "includes user-supplied factors"
      : "UK DESNZ 2026 proxies";
  const amount = new Intl.NumberFormat(lang, {
    maximumFractionDigits: 2,
  }).format(Math.abs(totals.weekly));
  const direction =
    totals.weekly > 0
      ? hi
        ? "कमी"
        : "lower"
      : totals.weekly < 0
        ? hi
          ? "वृद्धि"
          : "higher"
        : hi
          ? "बदलाव"
          : "difference";
  return {
    data,
    source: "desnz-travel",
    explanation: hi
      ? `आपकी मान्यताओं में ${modeNames[usualMode][lang]} से ${modeNames[alternativeMode][lang]} करने पर अनुमानित साप्ताहिक परिचालन उत्सर्जन में ${amount} किग्रा CO₂e की ${direction} है।`
      : `For ${modeNames[usualMode][lang]} → ${modeNames[alternativeMode][lang]}, your assumptions give an estimated ${amount} kg CO₂e ${direction} in weekly operational emissions.`,
  };
}
