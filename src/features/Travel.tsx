"use client";

import { useState } from "react";
import {
  ArrowLeftRight,
  Calculator,
  Check,
  SlidersHorizontal,
  TrainFront,
} from "lucide-react";
import { useAerova } from "@/app-state";
import { AskAbout } from "@/assistant/AskAbout";
import {
  compareTrips,
  isTravelMode,
  modeNames,
  openAirModes,
  privateKmAvoided,
  privateModes,
  transitModes,
  type Trip,
} from "@/domain/travel";
import { sources } from "@/domain/shared";
import { smogLevel } from "@/domain/family";
import { TripFields, type TripFieldsValue } from "./tools/TripFields";
import {
  AirNote,
  DoneButton,
  numberText,
  SourceLink,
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
const emptyCosts = {
  before: "",
  after: "",
  budget: "",
  minutes: "",
  limit: "",
};
const positiveInput = (s: string) =>
  s.trim() && Number.isFinite(Number(s)) && Number(s) >= 0 ? Number(s) : null;
function tripKey(value: string) {
  let hash = 2166136261;
  for (const letter of value)
    hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
  return "trip-" + (hash >>> 0).toString(36);
}

export default function Travel() {
  const { env, lang, profile, location, recordAction } = useAerova(),
    t = useWords();
  const [distance, setDistance] = useState("10"),
    [days, setDays] = useState(5),
    [changed, setChanged] = useState(3),
    [weeks, setWeeks] = useState("48");
  const [baseline, setBaseline] = useState<TripFieldsValue | null>(null),
    [alternative, setAlternative] = useState<TripFieldsValue | null>(null);
  const usualMode = isTravelMode(profile.transport)
    ? profile.transport
    : "petrol";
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
  const result = compareTrips({
    distance: Number(distance),
    days,
    changedDays: changed,
    weeks: Number(weeks),
    baseline: toTrip(base),
    alternative: toTrip(alt),
  });
  const [costs, setCosts] = useState(emptyCosts),
    [parked, setParked] = useState(false);
  const { checks, ready, mark } = useDailyChecks("travel.done");
  const signature = tripKey(
    JSON.stringify([Number(distance), toTrip(base), toTrip(alt)]),
  );
  const n = (v: number, digits = 2) => numberText(v, lang, digits);
  const aqi = env?.stale ? null : (env?.aqi ?? null);
  const risk = smogLevel(aqi);
  const exposed = openAirModes.includes(alt.mode);
  const isTransit = transitModes.includes(alt.mode);
  const high =
    risk === "extreme" ||
    risk === "very" ||
    risk === "elevated" ||
    (risk === "sensitive" &&
      (profile.sensitive ||
        profile.household === "elders" ||
        profile.household === "children" ||
        profile.household === "multigenerational"));
  const canCountRoad =
    privateModes.includes(base.mode) &&
    base.mode !== alt.mode &&
    (!privateModes.includes(alt.mode) || alt.mode === "carpool");
  const beforeCost = positiveInput(costs.before),
    afterCost = positiveInput(costs.after),
    budget = positiveInput(costs.budget);
  const minutes = positiveInput(costs.minutes),
    limit = positiveInput(costs.limit);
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
          <section className="panel">
            <ToolHeading icon={SlidersHorizontal}>
              {t("Will this journey fit?", "क्या यह यात्रा व्यावहारिक है?")}
            </ToolHeading>
            <p className={exposed && high ? "tool-warning" : "tool-note"}>
              {exposed && risk === "extreme"
                ? t(
                    "At this hazardous level, avoid outdoor physical activity. Postpone an optional exposed trip and seek enclosed transport for essential travel. Follow current local advisories.",
                    "इस ख़तरनाक स्तर पर बाहर शारीरिक गतिविधि से बचें। गैरज़रूरी खुली यात्रा टालें और ज़रूरी यात्रा के लिए बंद साधन खोजें। स्थानीय सलाह देखें।",
                  )
                : exposed && high
                  ? t(
                      "High outdoor pollution makes a long, active trip less suitable. Consider a shorter connection, an enclosed shared ride or rescheduling where possible.",
                      "अधिक प्रदूषण में लंबी सक्रिय यात्रा कम उपयुक्त है। छोटा संपर्क मार्ग, बंद साझा वाहन या समय बदलने पर विचार करें।",
                    )
                  : exposed
                    ? t(
                        "Walking, cycling and motorcycling leave you in outdoor air. Check the forecast, traffic separation, accessibility and time spent near busy roads.",
                        "पैदल, साइकिल और मोटरसाइकिल में बाहरी हवा का संपर्क होता है। पूर्वानुमान, यातायात से दूरी, सुगम पहुँच और सड़क के पास बिताया समय जाँचें।",
                      )
                    : alt.mode === "remote"
                      ? t(
                          "Remote work removes this commute if your role and employer allow it. Additional household energy is outside this estimate.",
                          "यदि काम और नियोक्ता अनुमति दें तो घर से कार्य इस यात्रा को हटाता है। अतिरिक्त घरेलू ऊर्जा इस अनुमान में शामिल नहीं है।",
                        )
                      : isTransit && !profile.transit
                        ? t(
                            "Your profile reports limited public transport. Check service availability and accessible connections before choosing this option.",
                            "आपकी प्रोफ़ाइल में सार्वजनिक परिवहन सीमित है। सेवा और सुगम संपर्क जाँचें।",
                          )
                        : isTransit
                          ? t(
                              "Check actual fares, accessible stations or stops, transfers, and outdoor waiting time. Vehicle ventilation and crowding vary.",
                              "वास्तविक किराया, सुगम स्टेशन या स्टॉप, बदलाव और बाहर प्रतीक्षा का समय जाँचें। वाहन का वेंटिलेशन और भीड़ बदलते हैं।",
                            )
                          : t(
                              "Coordinate pickup times and seat availability. A shared ride can reduce emissions per traveller when it replaces separate trips.",
                              "पिकअप का समय और सीट जाँचें। अगर साझा सवारी अलग-अलग यात्राओं की जगह ले तो प्रति यात्री उत्सर्जन घट सकता है।",
                            )}
            </p>
            {beforeCost !== null && afterCost !== null && (
              <p className="tool-note">
                {t(
                  "Estimated weekly cost change (alternative minus usual)",
                  "अनुमानित साप्ताहिक खर्च बदलाव (विकल्प घटा सामान्य)",
                )}{" "}
                · {currency} {n((afterCost - beforeCost) * changed)}
              </p>
            )}
            {budget !== null && afterCost !== null && (
              <p className={afterCost > budget ? "tool-warning" : "tool-note"}>
                {afterCost > budget
                  ? t(
                      "The alternative exceeds your daily travel budget.",
                      "विकल्प आपके दैनिक बजट से महँगा है।",
                    )
                  : t(
                      "The estimated fare fits your budget.",
                      "अनुमानित किराया आपके बजट में है।",
                    )}
              </p>
            )}
            {minutes !== null && limit !== null && (
              <p className={minutes > limit ? "tool-warning" : "tool-note"}>
                {minutes > limit
                  ? t(
                      "The expected journey exceeds your available time.",
                      "अनुमानित यात्रा आपके उपलब्ध समय से लंबी है।",
                    )
                  : t(
                      "Your estimated journey fits the time available.",
                      "अनुमानित यात्रा आपके उपलब्ध समय में है।",
                    )}
              </p>
            )}
          </section>
        </div>
        <div className="stack">
          <section className="panel">
            <ToolHeading icon={Calculator}>
              {t("Estimated impact", "अनुमानित प्रभाव")}
            </ToolHeading>
            {result ? (
              <>
                <div className="tool-difference" aria-live="polite">
                  <span>
                    {result.monthly < 0
                      ? t("Added in an average month", "औसत महीने में बढ़ोतरी")
                      : t("Avoided in an average month", "औसत महीने में बचत")}
                  </span>
                  <strong>
                    {n(Math.abs(result.monthly))} <small>kg CO₂e</small>
                  </strong>
                  <small>
                    {changed} {t("switched days/week", "बदले दिन/सप्ताह")} ·{" "}
                    {weeks} {t("weeks/year", "सप्ताह/साल")}
                  </small>
                </div>
                <table className="tool-table">
                  <caption className="tool-note">
                    {t(
                      "Operational emissions per traveller (kg CO₂e)",
                      "प्रति यात्री परिचालन उत्सर्जन (kg CO₂e)",
                    )}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">{t("Period", "अवधि")}</th>
                      <th scope="col">{t("Usual", "सामान्य")}</th>
                      <th scope="col">{t("Proposed", "प्रस्तावित")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      [
                        t("One switched day", "एक बदला दिन"),
                        result.baselineDay,
                        result.alternativeDay,
                      ],
                      [
                        t("Week", "सप्ताह"),
                        result.baselineWeek,
                        result.alternativeWeek,
                      ],
                      [
                        t("Average month", "औसत महीना"),
                        (result.baselineWeek * Number(weeks)) / 12,
                        (result.alternativeWeek * Number(weeks)) / 12,
                      ],
                      [
                        t("Year", "वर्ष"),
                        result.baselineWeek * Number(weeks),
                        result.alternativeWeek * Number(weeks),
                      ],
                    ].map(([label, a, b]) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        <td>{n(Number(a))}</td>
                        <td>{n(Number(b))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="tool-note">
                  {t(
                    "The default UK fleet and electricity mix can differ substantially from local conditions. This is your allocated share. System-wide savings depend on which journeys are displaced. Local AQI and personal exposure need separate evidence.",
                    "यूके के संदर्भ वाहन और बिजली मिश्रण स्थानीय स्थिति से काफ़ी अलग हो सकते हैं। यह प्रति यात्री हिस्सा है। कुल बचत इस पर निर्भर करती है कि कौन सी यात्राएँ हटती हैं। स्थानीय AQI और व्यक्तिगत संपर्क के लिए अलग प्रमाण चाहिए।",
                  )}
                </p>
                <details>
                  <summary>
                    {t("Formula and assumptions", "सूत्र और मान्यताएँ")}
                  </summary>
                  <p className="tool-note">
                    {t(
                      "Return distance × operational factor, divided by people only for private vehicles. Bus and rail factors already include average occupancy. The same distance is used for both options, with no detours. EVs include operating electricity. Manufacturing, fuel supply chains, food and extra home energy are excluded. Annual change = switched-day difference × days switched × commuting weeks.",
                      "वापसी सहित दूरी × परिचालन गुणक। केवल निजी वाहनों में सवारियों से भाग देते हैं। बस और रेल गुणक में औसत सवारियाँ शामिल हैं। दोनों विकल्पों में एक ही दूरी और बिना चक्कर की धारणा है। ईवी में चलाने की बिजली शामिल है। निर्माण, ईंधन आपूर्ति, भोजन व अतिरिक्त घरेलू ऊर्जा बाहर हैं। वार्षिक अंतर = एक बदले दिन का अंतर × बदले दिन × यात्रा सप्ताह।",
                    )}
                  </p>
                </details>
                <SourceLink url={sources.travel}>
                  {t(
                    "UK DESNZ 2026 conversion factors",
                    "यूके DESNZ 2026 रूपांतरण गुणक",
                  )}
                </SourceLink>
                <AskAbout
                  kind="travel"
                  prompt={t(
                    "Explain my commute comparison and a practical next step using the computed results.",
                    "गणना के अनुसार मेरी यात्रा की तुलना और एक व्यावहारिक अगला कदम समझाएँ।",
                  )}
                  facts={{
                    oneWayKm: Number(distance),
                    usualMode: base.mode,
                    alternativeMode: alt.mode,
                    usualOccupants: Number(base.occupants),
                    alternativeOccupants: Number(alt.occupants),
                    usualDays: days,
                    changedDays: changed,
                    commuteWeeks: Number(weeks),
                    ...(base.factor.trim()
                      ? { usualFactor: Number(base.factor) }
                      : {}),
                    ...(alt.factor.trim()
                      ? { alternativeFactor: Number(alt.factor) }
                      : {}),
                    dailyKg: Number(result.daily.toFixed(4)),
                    monthlyKg: Number(result.monthly.toFixed(4)),
                    annualKg: Number(result.annual.toFixed(4)),
                  }}
                />
              </>
            ) : (
              <p role="status" className="tool-warning">
                {t(
                  "Check distance (0.1–500 km), occupancy, factor (0–10) and commuting weeks (1–52). Carpool needs at least two people.",
                  "दूरी (0.1–500 किमी), सवारियाँ, गुणक (0–10) और सप्ताह (1–52) जाँचें। कारपूल में कम से कम दो लोग चाहिए।",
                )}
              </p>
            )}
          </section>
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
                    n(Number(distance) * 2) +
                    " km",
                  co2Kg: result.daily,
                  vehicleKm: privateKmAvoided(
                    Number(distance) * 2,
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
