"use client";

import { CalendarDays, CalendarCheck, RefreshCw, Save } from "lucide-react";
import { useMemo, useState } from "react";
import { useAerova, useStored } from "@/app-state";
import { AskAbout } from "@/assistant/AskAbout";
import {
  chooseRoutine,
  dayForecast,
  dayOffset,
  isActivityList,
  isoDay,
  localMinute,
  type Activity,
} from "@/domain/planner";
import { bi, sources } from "@/domain/shared";
import { PlanTimeline } from "./planner/PlanTimeline";
import { defaultRoutine, sameRoutine } from "./planner/routine";
import { PlannerEditor } from "./tools/PlannerEditor";
import {
  AirNote,
  dateText,
  SourceLink,
  ToolHeading,
  ToolPage,
  useNow,
  useWords,
} from "./tools/ToolUI";

const noSaved: Activity[] = [];
const routineNotices = {
  invalid: bi(
    "Set a valid start and duration for at least one activity within the day.",
    "दिन के भीतर कम से कम एक गतिविधि का सही समय और अवधि चुनें।",
  ),
  edited: bi(
    "Generate the plan to apply your edits.",
    "बदलाव लागू करने के लिए योजना बनाएँ।",
  ),
  saved: bi(
    "Routine saved on this device.",
    "दिनचर्या इस डिवाइस पर सहेजी गई।",
  ),
  generated: bi(
    "Plan updated for the selected day.",
    "चुने दिन की योजना अपडेट हुई।",
  ),
  ready: bi(
    "Fixed commitments and the full activity duration are included.",
    "तय काम और गतिविधि की पूरी अवधि को ध्यान में रखा गया है।",
  ),
};

type RoutineEdits = {
  draft: Activity[] | null;
  generated: Activity[] | null;
  notice: "saved" | "generated" | null;
};

export default function Planner() {
  const { env, lang, profile, location, mode } = useAerova();
  const t = useWords();
  const now = useNow();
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
  const defaults = useMemo(() => defaultRoutine(profile), [profile]);
  const [edits, setEdits] = useState<RoutineEdits>({
    draft: null,
    generated: null,
    notice: null,
  });
  const template = saved.length ? saved : defaults;
  const activities = edits.draft ?? template;
  const planInput = edits.generated ?? template;
  const valid = activities.length > 0 && isActivityList(activities);
  const notice = !valid
    ? "invalid"
    : !sameRoutine(activities, planInput)
      ? "edited"
      : edits.notice ?? "ready";

  const bands = useMemo(
    () => (day && env && !env.stale ? dayForecast(env.hourly, zone, day) : []),
    [day, env, zone],
  );
  const sensitive =
    profile.sensitive ||
    ["children", "elders", "multigenerational"].includes(profile.household);
  const earliest = day === today && clock ? localMinute(clock, zone) : 0;
  const { items, timeline } = useMemo(() => {
    const items = chooseRoutine(
      planInput,
      bands,
      { ...profile, sensitive },
      earliest,
    );
    return { items, timeline: [...items].sort((a, b) => a.time - b.time) };
  }, [planInput, bands, profile, sensitive, earliest]);
  const completedThrough =
    now && day === isoDay(now, zone) ? localMinute(now, zone) : null;

  function generatePlan() {
    setEdits((current) => ({
      ...current,
      generated: activities,
      notice: "generated",
    }));
  }

  function saveRoutine() {
    setSaved(activities);
    setEdits({ draft: null, generated: null, notice: "saved" });
  }

  function editRoutine(draft: Activity[]) {
    setEdits((current) => ({ ...current, draft, notice: null }));
  }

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
              onClick={generatePlan}
            >
              <RefreshCw size={15} />
              {t("Generate plan", "योजना बनाएँ")}
            </button>
            <button
              className="button secondary"
              type="button"
              disabled={!valid}
              onClick={saveRoutine}
            >
              <Save size={15} />
              {t("Save routine", "दिनचर्या सहेजें")}
            </button>
          </div>
          <p role="status" className="tool-note">
            {routineNotices[notice][lang]}
          </p>
          {!bands.length && (
            <p className="tool-warning">
              {t(
                "A fresh hourly forecast is unavailable for this day. Check local conditions before outdoor activity.",
                "इस दिन का ताज़ा घंटेवार पूर्वानुमान उपलब्ध नहीं है। बाहर जाने से पहले स्थानीय स्थिति जाँचें।",
              )}
            </p>
          )}
          <PlanTimeline
            items={timeline}
            day={day}
            completedThrough={completedThrough}
          />
          <SourceLink url={sources.activity}>
            {t(
              "US EPA AirNow activity guidance",
              "यूएस ईपीए एयरनाउ गतिविधि मार्गदर्शन",
            )}
          </SourceLink>
        </section>
        <div className="stack">
          <PlannerEditor activities={activities} update={editRoutine} />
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
