"use client";

import { useState } from "react";
import { ArrowLeftRight, Check, TrainFront } from "lucide-react";
import { useAerova } from "@/app-state";
import {
  canDisplacePrivateTrip,
  compareTrips,
  modeNames,
  privateKmAvoided,
  type Trip,
  type TravelScenario,
} from "@/domain/travel";
import { TripFields, type TripFieldsValue } from "./tools/TripFields";
import { TravelEmissions } from "./travel/TravelEmissions";
import { TravelFeasibility, type TravelCostFields } from "./travel/TravelFeasibility";
import {
  AirNote,
  DoneButton,
  numberText,
  ToolHeading,
  ToolPage,
  useDailyChecks,
  useWords,
} from "./tools/ToolUI";

function toTrip(v: TripFieldsValue): Trip {
  return {
    mode: v.mode,
    occupants: Number(v.occupants),
    ...(v.factor.trim() ? { factor: Number(v.factor) } : {}),
  };
}
const emptyCosts: TravelCostFields = {
  before: "",
  after: "",
  budget: "",
  minutes: "",
  limit: "",
};
function tripKey(value: string) {
  let hash = 2166136261;
  for (const letter of value)
    hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
  return "trip-" + (hash >>> 0).toString(36);
}

export default function Travel() {
  const { lang, profile, location, recordAction } = useAerova(),
    t = useWords();
  const [distance, setDistance] = useState("10"),
    [days, setDays] = useState(5),
    [changed, setChanged] = useState(3),
    [weeks, setWeeks] = useState("48");
  const [baseline, setBaseline] = useState<TripFieldsValue | null>(null),
    [alternative, setAlternative] = useState<TripFieldsValue | null>(null);
  const usualMode = profile.transport;
  const base: TripFieldsValue = baseline ?? {
    mode: usualMode,
    occupants: usualMode === "carpool" ? "2" : "1",
    factor: "",
  };
  const alternateMode =
    profile.transit && usualMode !== "metro"
      ? "metro"
      : usualMode === "carpool"
        ? "remote"
        : "carpool";
  const alt: TripFieldsValue = alternative ?? {
    mode: alternateMode,
    occupants: alternateMode === "carpool" ? "2" : "1",
    factor: "",
  };
  const scenario: TravelScenario = {
    distance: Number(distance),
    days,
    changedDays: changed,
    weeks: Number(weeks),
    baseline: toTrip(base),
    alternative: toTrip(alt),
  };
  const result = compareTrips(scenario);
  const [costs, setCosts] = useState(emptyCosts),
    [parked, setParked] = useState(false);
  const { checks, ready, mark } = useDailyChecks("travel.done");
  const signature = tripKey(
    JSON.stringify([scenario.distance, scenario.baseline, scenario.alternative]),
  );
  const n = (v: number, digits = 2) => numberText(v, lang, digits);
  const canCountRoad =
    scenario.baseline.mode !== scenario.alternative.mode &&
    canDisplacePrivateTrip(scenario.baseline.mode, scenario.alternative.mode);
  const currency =
    location.country === "India" ? "₹" : t("local currency", "स्थानीय मुद्रा");
  const costLabels = {
    before: t("Usual return cost", "सामान्य आने-जाने का खर्च"),
    after: t("Alternative return cost", "विकल्प का आने-जाने का खर्च"),
    budget: t("Daily travel budget", "दैनिक यात्रा बजट"),
    minutes: t(
      "Expected return duration (min)",
      "आने-जाने की अनुमानित अवधि (मिनट)",
    ),
    limit: t("Time available (min)", "उपलब्ध समय (मिनट)"),
  };
  return (
    <ToolPage
      title={t("Sustainable Travel", "टिकाऊ यात्रा")}
      intro={t(
        "Compare your usual commute with a change you could actually make. Adjust the distance, shared seats and days you switch.",
        "अपनी सामान्य यात्रा की तुलना एक व्यावहारिक विकल्प से करें। दूरी, सवारियाँ और बदलाव वाले दिन चुनें।",
      )}
    >
      <AirNote />
      <div className="tool-grid">
        <div className="stack">
          <section className="panel">
            <ToolHeading icon={ArrowLeftRight}>
              {t("What-if simulator", "क्या हो यदि सिम्युलेटर")}
            </ToolHeading>
            <div className="form-grid">
              <label className="field">
                {t("One-way distance (km)", "एक तरफ़ की दूरी (किमी)")}
                <input
                  type="number"
                  min="0.1"
                  max="500"
                  step="any"
                  value={distance}
                  onChange={(e) => setDistance(e.target.value)}
                />
              </label>
              <label className="field">
                {t(
                  "Usual commute days / week",
                  "प्रति सप्ताह सामान्य यात्रा दिन",
                )}
                <select
                  value={days}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setDays(next);
                    setChanged((c) => Math.min(c, next));
                  }}
                >
                  {Array.from({ length: 7 }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <TripFields
              title={t("Usual journey", "सामान्य यात्रा")}
              value={base}
              change={(v) => {
                setBaseline(v);
                setParked(false);
              }}
            />
            <TripFields
              title={t("Proposed alternative", "प्रस्तावित विकल्प")}
              value={alt}
              change={(v) => {
                setAlternative(v);
                setParked(false);
              }}
            />
            <label className="field">
              <span className="tool-row tool-split">
                {t("Days switched each week", "सप्ताह में बदलाव वाले दिन")}
                <strong>
                  {changed} / {days}
                </strong>
              </span>
              <input
                type="range"
                min="0"
                max={days}
                step="1"
                value={changed}
                onChange={(e) => setChanged(Number(e.target.value))}
              />
            </label>
            <details>
              <summary>
                {t(
                  "Annual schedule, fares and available time",
                  "साल का कार्यक्रम, किराया और उपलब्ध समय",
                )}
              </summary>
              <div className="stack">
                <label className="field">
                  {t("Commuting weeks / year", "साल में यात्रा वाले सप्ताह")}
                  <input
                    type="number"
                    min="1"
                    max="52"
                    value={weeks}
                    onChange={(e) => setWeeks(e.target.value)}
                  />
                </label>
                <p className="tool-note">
                  {t(
                    "Enter your own door-to-door estimates per person. Blank fields leave costs and time unknown.",
                    "प्रति व्यक्ति घर से गंतव्य और वापसी के अपने अनुमान दें। खाली मान होने पर खर्च और समय अज्ञात रहेंगे।",
                  )}
                </p>
                <div className="form-grid">
                  {(Object.keys(costLabels) as (keyof typeof costs)[]).map(
                    (k) => (
                      <label className="field" key={k}>
                        {costLabels[k]}{" "}
                        {["before", "after", "budget"].includes(k) &&
                          "(" + currency + ")"}
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={costs[k]}
                          onChange={(e) =>
                            setCosts((prev) => ({
                              ...prev,
                              [k]: e.target.value,
                            }))
                          }
                        />
                      </label>
                    ),
                  )}
                </div>
              </div>
            </details>
          </section>
          <TravelFeasibility
            mode={scenario.alternative.mode}
            changedDays={scenario.changedDays}
            costs={costs}
            currency={currency}
          />
        </div>
        <div className="stack">
          <TravelEmissions scenario={scenario} comparison={result} />
          <section className="panel">
            <ToolHeading icon={TrainFront}>
              {t("Record a completed journey", "पूरी हुई यात्रा दर्ज करें")}
            </ToolHeading>
            <p className="tool-note">
              {t(
                "Confirm one return journey you actually completed today. The tracker counts that journey once and excludes future projections.",
                "आज की गई एक आने-जाने की यात्रा की पुष्टि करें। ट्रैकर उस यात्रा को एक बार गिनेगा और भविष्य के अनुमान नहीं जोड़ेगा।",
              )}
            </p>
            {canCountRoad && (
              <label className="tool-choice">
                <input
                  type="checkbox"
                  checked={parked}
                  onChange={(e) => setParked(e.target.checked)}
                />
                {t(
                  "My usual vehicle stayed parked for the entire return journey. A shared ride required no extra driving.",
                  "आने-जाने की पूरी यात्रा में मेरा सामान्य वाहन खड़ा रहा। साझा सवारी में अतिरिक्त ड्राइविंग नहीं हुई।",
                )}
              </label>
            )}
            <DoneButton
              done={checks.includes(signature)}
              disabled={!result || !ready}
              label={t(
                "Confirm completed journey",
                "पूरी यात्रा की पुष्टि करें",
              )}
              onClick={() => {
                if (!result || checks.includes(signature)) return;
                recordAction({
                  kind: "travel",
                  title:
                    modeNames[base.mode][lang] +
                    " → " +
                    modeNames[alt.mode][lang] +
                    " · " +
                    n(scenario.distance * 2) +
                    " km",
                  co2Kg: result.daily,
                  vehicleKm: privateKmAvoided(
                    scenario.distance * 2,
                    base.mode,
                    alt.mode,
                    canCountRoad && parked,
                  ),
                });
                mark(signature);
              }}
            />
            {checks.includes(signature) && (
              <a className="tool-source" href="/impact">
                <Check size={14} />
                {t("View in Impact Tracker", "प्रभाव ट्रैकर में देखें")}
              </a>
            )}
          </section>
        </div>
      </div>
    </ToolPage>
  );
}
