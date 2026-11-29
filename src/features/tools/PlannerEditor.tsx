"use client";

import { ListPlus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useAerova } from "@/app-state";
import {
  activityNames,
  minuteText,
  parseTime,
  type Activity,
  type ActivityKind,
} from "@/domain/planner";
import { commuteStart, defaultActivityDuration } from "../planner/routine";
import { ToolHeading, useWords } from "./ToolUI";

type Props = { activities: Activity[]; update: (next: Activity[]) => void };
const lengths = [15, 30, 45, 60, 90, 120, 180, 240];
const flexibility = [0, 30, 60, 120, 180];

function optionsWithValue(options: number[], current: number) {
  if (options.includes(current)) return options;
  return [...options, current].sort((a, b) => a - b);
}

export function PlannerEditor({ activities, update }: Props) {
  const { lang, profile } = useAerova(),
    t = useWords();
  const [added, setAdded] = useState<ActivityKind>("shopping");
  const change = (id: string, data: Partial<Activity>) =>
    update(activities.map((a) => (a.id === id ? { ...a, ...data } : a)));
  return (
    <section className="panel">
      <ToolHeading icon={ListPlus}>
        {t("Edit your routine", "दिनचर्या बदलें")}
      </ToolHeading>
      <p className="tool-note">
        {t(
          "Set each usual start and how far it can move. School arrival",
          "हर गतिविधि का सामान्य समय और लचीलापन चुनें। स्कूल पहुँचने का समय",
        )}{" "}
        {profile.schoolTime} · {t("Work", "काम")} {profile.workStart}–
        {profile.workEnd}.{" "}
        <a href="/settings">
          {t("Edit household schedule", "घरेलू समय बदलें")}
        </a>
      </p>
      {activities.map((a) => (
        <details key={a.id}>
          <summary>
            {activityNames[a.kind][lang]} ·{" "}
            {Number.isFinite(a.start) ? minuteText(a.start) : "—"}
          </summary>
          <div className="stack">
            <div className="form-grid">
              <label className="field">
                {t("Usual start", "सामान्य शुरुआत")}
                <input
                  type="time"
                  value={Number.isFinite(a.start) ? minuteText(a.start) : ""}
                  onChange={(e) =>
                    change(a.id, { start: parseTime(e.target.value) })
                  }
                />
              </label>
              <label className="field">
                {t("Duration", "अवधि")}
                <select
                  value={a.duration}
                  onChange={(e) =>
                    change(a.id, { duration: Number(e.target.value) })
                  }
                >
                  {optionsWithValue(lengths, a.duration).map((n) => (
                    <option key={n} value={n}>
                      {n} {t("min", "मिनट")}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                {t("Time flexibility", "समय का लचीलापन")}
                <select
                  value={a.flex}
                  onChange={(e) =>
                    change(a.id, { flex: Number(e.target.value) })
                  }
                >
                  {optionsWithValue(flexibility, a.flex).map((n) => (
                    <option key={n} value={n}>
                      {n
                        ? "± " + n + " " + t("min", "मिनट")
                        : t("Fixed time", "निश्चित समय")}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button
              type="button"
              className="tool-small-button tool-flex"
              onClick={() => update(activities.filter((v) => v.id !== a.id))}
            >
              <Trash2 size={14} />
              {t("Remove activity", "गतिविधि हटाएँ")}
            </button>
          </div>
        </details>
      ))}
      <div className="tool-row">
        <label className="field">
          {t("Add an activity", "गतिविधि जोड़ें")}
          <select
            value={added}
            onChange={(e) => setAdded(e.target.value as ActivityKind)}
          >
            {(Object.keys(activityNames) as ActivityKind[]).map((k) => (
              <option key={k} value={k}>
                {activityNames[k][lang]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="button secondary"
          disabled={activities.length >= 12}
          onClick={() => {
            const start =
              added === "school"
                ? commuteStart(profile.schoolTime)
                : added === "office"
                  ? commuteStart(profile.workStart)
                  : 1080;
            update([
              ...activities,
              {
                id: crypto.randomUUID(),
                kind: added,
                start,
                duration: defaultActivityDuration,
                flex: added === "school" || added === "office" ? 0 : 60,
              },
            ]);
          }}
        >
          <Plus size={15} />
          {t("Add", "जोड़ें")}
        </button>
      </div>
    </section>
  );
}
