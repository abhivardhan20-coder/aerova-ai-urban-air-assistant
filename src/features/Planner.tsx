"use client";

import { CalendarDays, CalendarCheck, RefreshCw, Save } from "lucide-react";
import { useMemo, useState } from "react";
import { useAerova, useStored } from "@/app-state";
import { AskAbout } from "@/assistant/AskAbout";
import {
  activityNames,
  chooseRoutine,
  dayForecast,
  dayOffset,
  isActivityList,
  isoDay,
  localMinute,
  minuteText,
  parseTime,
  type Activity,
  type PlanItem,
} from "@/domain/planner";
import { bi, sources } from "@/domain/shared";
import { PlannerEditor } from "./tools/PlannerEditor";
import {
  AirNote,
  dateText,
  DoneButton,
  numberText,
  SourceLink,
  ToolHeading,
  ToolPage,
  useDailyChecks,
  useNow,
  useWords,
} from "./tools/ToolUI";

const noSaved: Activity[] = [];
const statusNames = {
  kept: bi("Keep your time", "समय वही रखें"),
  shifted: bi("Adjusted time", "समय बदला गया"),
  indoors: bi("Move indoors", "अंदर करें"),
  precautions: bi("Adapt the outing", "बाहर जाने की योजना बदलें"),
  unknown: bi("Check locally", "स्थानीय जानकारी जाँचें"),
  indoor: bi("Indoor activity", "घरेलू गतिविधि"),
  elapsed: bi("Earlier today", "आज पहले"),
  conflict: bi(
    "Times overlap or miss a deadline",
    "समय टकराते हैं या देर होगी",
  ),
};
function PlanRow({
  item,
  day,
  canConfirm,
}: {
  item: PlanItem;
  day: string;
  canConfirm: boolean;
}) {
  const { lang, profile, recordAction } = useAerova(),
    t = useWords();
  const { checks, ready, mark } = useDailyChecks("routine.done." + day);
  const a = item.activity;
  const explanations = {
    kept: t(
      "This time fits your commitments. No available slot has a lower forecast peak within the flexibility you set.",
      "यह समय आपकी दिनचर्या में उपयुक्त है। आपके तय दायरे में कम पूर्वानुमान वाला और कोई समय नहीं मिला।",
    ),
    shifted: t(
      "This start fits your commitments and has the lowest forecast peak among the available times. Allow for the change in your schedule.",
      "यह समय आपके तय कामों के अनुकूल है और उपलब्ध विकल्पों में इसका अधिकतम पूर्वानुमान सबसे कम है। समय बदलने की तैयारी करें।",
    ),
    indoors: t(
      "Even the best feasible outdoor window is elevated for this activity. Try stretching, dancing or play in a cleaner indoor space. If that space is unavailable, defer strenuous activity and recheck.",
      "उपलब्ध बाहरी समय में भी इस गतिविधि के लिए प्रदूषण अधिक है। अंदर साफ़ जगह पर स्ट्रेचिंग, नृत्य या खेल चुनें। जगह न हो तो कठिन गतिविधि टालें और फिर जाँचें।",
    ),
    precautions:
      item.after.peak !== null && Math.round(item.after.peak) >= 301
        ? t(
            "Avoid outdoor physical activity under these hazardous conditions. Defer the outing and contact the school or workplace about an indoor alternative. For essential transport, seek an enclosed option and follow local advisories.",
            "इस ख़तरनाक स्तर पर बाहरी शारीरिक गतिविधि से बचें। बाहर जाने का काम टालें और स्कूल या कार्यस्थल से अंदर के विकल्प की बात करें। ज़रूरी यात्रा के लिए बंद वाहन चुनें और स्थानीय सलाह देखें।",
          )
        : t(
            "Outdoor conditions call for less exertion. Defer optional trips or shorten time near traffic. For essential travel, arrange a sheltered wait or pickup where feasible.",
            "बाहरी हवा के कारण मेहनत घटाएँ। गैरज़रूरी यात्रा टालें या यातायात के पास कम समय बिताएँ। ज़रूरी यात्रा में संभव हो तो ढकी प्रतीक्षा जगह या पिकअप तय करें।",
          ),
    unknown: t(
      "Hourly coverage is incomplete for a reliable comparison. Check a current local forecast before leaving and keep an indoor alternative available.",
      "भरोसेमंद तुलना के लिए पूरे समय का पूर्वानुमान नहीं है। निकलने से पहले स्थानीय रिपोर्ट देखें और अंदर का विकल्प रखें।",
    ),
    indoor:
      a.kind === "cooking"
        ? t(
            "Use the existing vented hood or appropriate ventilation and avoid charring food. Keep combustion safety vents clear.",
            "उपलब्ध निकास हुड या उचित वेंटिलेशन का उपयोग करें। खाना जलने से बचाएँ और ईंधन उपकरण के सुरक्षा वेंट खुले रखें।",
          )
        : t(
            "Use a damp cloth or mop to avoid stirring settled dust. Choose low-spray cleaning products if available.",
            "धूल उड़ने से बचाने के लिए नम कपड़ा या पोछा लें। उपलब्ध हो तो कम स्प्रे वाले उत्पाद चुनें।",
          ),
    elapsed: t(
      "The allowed start window has already passed. Edit the time or choose a later planning day.",
      "शुरू करने का तय समय बीत गया है। समय बदलें या अगला दिन चुनें।",
    ),
    conflict: t(
      "No start fits the selected day, fixed commitments and arrival times. Edit the activity or its flexibility to make room.",
      "चुने दिन, तय काम और पहुँचने के समय में जगह नहीं मिली। गतिविधि या समय का लचीलापन बदलें।",
    ),
  };
  const travel = a.kind === "office" || a.kind === "school";
  const key = a.id;
  return (
    <article className="tool-timeline">
      <time className="tool-time">{minuteText(item.time)}</time>
      <div className="stack">
        <div className="tool-row tool-split">
          <h3 className="tool-subhead">{activityNames[a.kind][lang]}</h3>
          <span className="tool-chip">{statusNames[item.status][lang]}</span>
        </div>
        <p className="tool-note">{explanations[item.status]}</p>
        <div className="tool-note">
          {t("Usual start", "सामान्य समय")} {minuteText(a.start)} · {a.duration}{" "}
          {t("min", "मिनट")}
          {item.after.peak !== null &&
            " · " +
              t("Outdoor peak", "बाहरी अधिकतम") +
              " " +
              Math.round(item.after.peak) +
              " US AQI"}
        </div>
        {item.status !== "conflict" && item.status !== "elapsed" && (
          <details>
            <summary>
              {t("Exposure, cost and alternatives", "संपर्क, खर्च और विकल्प")}
            </summary>
            <div className="stack">
              <p className="tool-note">
                {travel
                  ? profile.transit
                    ? t(
                        "If service and step-free access fit your route, try transit or an existing carpool. Check fares, waiting time and whether your usual vehicle would stay parked.",
                        "यदि सेवा और सुगम पहुँच अनुकूल हों तो सार्वजनिक परिवहन या मौजूदा कारपूल चुनें। किराया, प्रतीक्षा और क्या आपका वाहन खड़ा रहेगा, जाँचें।",
                      )
                    : t(
                        "With limited transit access, consider coordinating an existing ride or combining errands. Check availability and the shared cost first.",
                        "सार्वजनिक परिवहन सीमित हो तो साझा सवारी या काम मिलाकर करने पर विचार करें। उपलब्धता और साझा खर्च जाँचें।",
                      )
                  : t(
                      "Changing the time costs no fare. Moving indoors may require space or permission. Timing alone gives no quantified transport-emissions saving.",
                      "समय बदलने का किराया नहीं लगता। अंदर जाने के लिए जगह या अनुमति चाहिए हो सकती है। केवल समय बदलने पर यात्रा उत्सर्जन की बचत नहीं जोड़ी जाती।",
                    )}
              </p>
              {a.kind !== "cooking" && a.kind !== "cleaning" && (
                <p className="tool-note">
                  {t(
                    "Outdoor PM2.5 concentration × time",
                    "बाहरी PM2.5 सांद्रता × समय",
                  )}{" "}
                  · {t("usual", "सामान्य")}{" "}
                  {item.before.proxy === null
                    ? "—"
                    : numberText(item.before.proxy, lang)}{" "}
                  · {t("proposed", "प्रस्तावित")}{" "}
                  {item.after.proxy === null
                    ? "—"
                    : numberText(item.after.proxy, lang)}{" "}
                  µg·h/m³.{" "}
                  {t(
                    "Personal dose and indoor air require other information.",
                    "व्यक्तिगत खुराक और इनडोर हवा जानने के लिए अन्य जानकारी चाहिए।",
                  )}
                </p>
              )}
            </div>
          </details>
        )}
        {canConfirm && item.status !== "conflict" && (
          <DoneButton
            label={t("I followed this activity", "मैंने यह गतिविधि की")}
            done={checks.includes(key)}
            disabled={!ready}
            onClick={() => {
              if (checks.includes(key)) return;
              recordAction({
                kind: "routine",
                title:
                  activityNames[a.kind][lang] + " · " + minuteText(item.time),
                co2Kg: 0,
                vehicleKm: 0,
              });
              mark(key);
            }}
          />
        )}
      </div>
    </article>
  );
}

export default function Planner() {
  const { env, lang, profile, location, mode } = useAerova(),
    t = useWords(),
    now = useNow();
  const zone = env?.timezone || location.timezone;
  const clock = mode === "demo" && env ? new Date(env.updatedAt) : now;
  const today = clock ? isoDay(clock, zone) : null;
  const days = useMemo(
    () => (today ? [today, ...[1, 2, 3].map((i) => dayOffset(today, i))] : []),
    [today],
  );
  const [selection, setSelection] = useState<string | null>(null);
  const day = selection && days.includes(selection) ? selection : days[1] || "";
  const [saved, setSaved] = useStored(
    "routine.template",
    noSaved,
    isActivityList,
  );
  const defaults = useMemo<Activity[]>(() => {
    const result: Activity[] = [
      { id: "exercise", kind: "exercise", start: 390, duration: 30, flex: 60 },
    ];
    if (["children", "multigenerational"].includes(profile.household))
      result.push({
        id: "school",
        kind: "school",
        start: Math.max(0, parseTime(profile.schoolTime) - 30),
        duration: 30,
        flex: 0,
      });
    if (profile.lifestyle === "office" || profile.lifestyle === "commuter")
      result.push({
        id: "commute",
        kind: "office",
        start: Math.max(0, parseTime(profile.workStart) - 30),
        duration: 30,
        flex: 0,
      });
    if (profile.lifestyle === "outdoor")
      result.push({
        id: "outwork",
        kind: "work",
        start: parseTime(profile.workStart),
        duration: 60,
        flex: 60,
      });
    result.push({
      id: "cooking",
      kind: "cooking",
      start: 1140,
      duration: 30,
      flex: 0,
    });
    return result;
  }, [
    profile.household,
    profile.lifestyle,
    profile.schoolTime,
    profile.workStart,
  ]);
  const [draft, setDraft] = useState<Activity[] | null>(null),
    [generated, setGenerated] = useState<Activity[] | null>(null);
  const source = saved.length ? saved : defaults;
  const activities = draft ?? source,
    planInput = generated ?? source;
  const [notice, setNotice] = useState<"saved" | "generated" | null>(null);
  const valid = activities.length > 0 && isActivityList(activities);
  const dirty = JSON.stringify(activities) !== JSON.stringify(planInput);
  const bands = useMemo(
    () => (day && env && !env.stale ? dayForecast(env.hourly, zone, day) : []),
    [day, env, zone],
  );
  const sensitive =
    profile.sensitive ||
    ["children", "elders", "multigenerational"].includes(profile.household);
  const items = chooseRoutine(
    planInput,
    bands,
    { ...profile, sensitive },
    day === today && clock ? localMinute(clock, zone) : 0,
  );
  const sorted = [...items].sort((a, b) => a.time - b.time);
  return (
    <ToolPage
      title={t("Daily Planner", "दैनिक योजना")}
      intro={t(
        "Fit outdoor activities, commutes and household tasks around your schedule and the available air forecast.",
        "अपने समय और उपलब्ध वायु पूर्वानुमान के अनुसार बाहरी गतिविधि, यात्रा और घर के काम तय करें।",
      )}
    >
      <AirNote />
      <div className="tool-grid">
        <section className="panel">
          <ToolHeading icon={CalendarDays}>
            {t("Your pollution-aware routine", "प्रदूषण के अनुसार दिनचर्या")}
          </ToolHeading>
          <div className="tool-row tool-split">
            <label className="field">
              {t("Planning day", "योजना का दिन")}
              <select
                value={day}
                onChange={(e) => setSelection(e.target.value)}
              >
                {days.map((d) => (
                  <option value={d} key={d}>
                    {dateText(d, lang)}
                  </option>
                ))}
              </select>
            </label>
            <span className="tool-note">{zone}</span>
          </div>
          <div className="tool-actions">
            <button
              className="button"
              type="button"
              disabled={!valid || !day}
              onClick={() => {
                setGenerated([...activities]);
                setNotice("generated");
              }}
            >
              <RefreshCw size={15} />
              {t("Generate plan", "योजना बनाएँ")}
            </button>
            <button
              className="button secondary"
              type="button"
              disabled={!valid}
              onClick={() => {
                setSaved([...activities]);
                setGenerated([...activities]);
                setNotice("saved");
              }}
            >
              <Save size={15} />
              {t("Save routine", "दिनचर्या सहेजें")}
            </button>
          </div>
          <p role="status" className="tool-note">
            {!valid
              ? t(
                  "Set a valid start and duration for at least one activity within the day.",
                  "दिन के भीतर कम से कम एक गतिविधि का सही समय और अवधि चुनें।",
                )
              : dirty
                ? t(
                    "Generate the plan to apply your edits.",
                    "बदलाव लागू करने के लिए योजना बनाएँ।",
                  )
                : notice === "saved"
                  ? t(
                      "Routine saved on this device.",
                      "दिनचर्या इस डिवाइस पर सहेजी गई।",
                    )
                  : notice === "generated"
                    ? t(
                        "Plan updated for the selected day.",
                        "चुने दिन की योजना अपडेट हुई।",
                      )
                    : t(
                        "Fixed commitments and the full activity duration are included.",
                        "तय काम और गतिविधि की पूरी अवधि को ध्यान में रखा गया है।",
                      )}
          </p>
          {!bands.length && (
            <p className="tool-warning">
              {t(
                "A fresh hourly forecast is unavailable for this day. Check local conditions before outdoor activity.",
                "इस दिन का ताज़ा घंटेवार पूर्वानुमान उपलब्ध नहीं है। बाहर जाने से पहले स्थानीय स्थिति जाँचें।",
              )}
            </p>
          )}
          <div>
            {sorted.map((item) => (
              <PlanRow
                key={item.activity.id}
                item={item}
                day={day}
                canConfirm={
                  !!now &&
                  day === isoDay(now, zone) &&
                  item.time + item.activity.duration <= localMinute(now, zone)
                }
              />
            ))}
          </div>
          <SourceLink url={sources.activity}>
            {t(
              "US EPA AirNow activity guidance",
              "यूएस ईपीए एयरनाउ गतिविधि मार्गदर्शन",
            )}
          </SourceLink>
        </section>
        <div className="stack">
          <PlannerEditor
            activities={activities}
            update={(v) => {
              setDraft(v);
              setNotice(null);
            }}
          />
          <section className="panel">
            <ToolHeading icon={CalendarCheck}>
              {t("Understand this plan", "योजना समझें")}
            </ToolHeading>
            <p className="tool-note">
              {t(
                "The planner compares the highest modeled US AQI across each feasible activity window. Even a relatively lower reading can warrant precautions.",
                "प्लानर हर संभव अवधि के अधिकतम मॉडल US AQI की तुलना करता है। अपेक्षाकृत कम स्तर पर भी सावधानी ज़रूरी हो सकती है।",
              )}
            </p>
            <AskAbout
              kind="planner"
              prompt={t(
                "Explain my proposed routine, its trade-offs and an alternative if the timing is impractical.",
                "मेरी प्रस्तावित दिनचर्या, उसके फायदे-नुकसान और समय उपयुक्त न हो तो विकल्प समझाएँ।",
              )}
              facts={{
                day,
                activityKinds: items.map((i) => i.activity.kind).join(","),
                planStatuses: items.map((i) => i.status).join(","),
                source: mode,
                indoorSwitches: items.filter((i) => i.status === "indoors")
                  .length,
              }}
            />
          </section>
        </div>
      </div>
    </ToolPage>
  );
}
