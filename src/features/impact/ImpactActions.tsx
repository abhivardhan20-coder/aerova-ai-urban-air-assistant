import { useState } from "react";
import { Goal, ListChecks } from "lucide-react";
import { useAerova, type ActionEntry } from "@/app-state";
import { ToolHeading, useWords } from "../tools/ToolUI";
import { actionKindLabels } from "./impact-report";

const minimumGoal = 1;
const maximumGoal = 200;
const maximumTitleLength = 160;
type ManualKind = Exclude<ActionEntry["kind"], "travel">;
const manualKinds: ManualKind[] = ["indoor", "routine", "family", "community"];

export function WeeklyGoal({ count }: { count: number | null }) {
  const { goal, setGoal } = useAerova();
  const t = useWords();
  const [goalDraft, setGoalDraft] = useState<string | null>(null);
  const [goalSaved, setGoalSaved] = useState(false);
  const value = goalDraft ?? String(goal);
  const nextGoal = Number(value);
  const validGoal =
    Number.isInteger(nextGoal) &&
    nextGoal >= minimumGoal &&
    nextGoal <= maximumGoal;

  return (
    <section className="panel">
      <ToolHeading icon={Goal}>
        {t("Weekly action goal", "साप्ताहिक कदम लक्ष्य")}
      </ToolHeading>
      <div className="tool-difference">
        <span>{t("Confirmed in the last 7 days", "पिछले 7 दिनों में पुष्ट")}</span>
        <strong>
          {count ?? "—"} <small>/ {goal}</small>
        </strong>
      </div>
      <progress
        className="tool-progress"
        value={Math.min(count ?? 0, goal)}
        max={goal}
        aria-label={t("Weekly action goal progress", "साप्ताहिक लक्ष्य प्रगति")}
      />
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          if (!validGoal) return;
          setGoal(nextGoal);
          setGoalDraft(null);
          setGoalSaved(true);
        }}
      >
        <label className="field">
          {t("Target actions per week", "प्रति सप्ताह लक्ष्य")}
          <input
            type="number"
            min={minimumGoal}
            max={maximumGoal}
            step={1}
            value={value}
            onChange={(event) => {
              setGoalDraft(event.target.value);
              setGoalSaved(false);
            }}
          />
        </label>
        <button
          className="button secondary"
          type="submit"
          disabled={!validGoal}
        >
          {t("Save goal", "लक्ष्य सहेजें")}
        </button>
        {goalSaved && (
          <span role="status" className="tool-note">
            {t("Weekly goal saved.", "साप्ताहिक लक्ष्य सहेजा गया।")}
          </span>
        )}
      </form>
    </section>
  );
}

export function ManualLog() {
  const { recordAction, lang } = useAerova();
  const t = useWords();
  const [kind, setKind] = useState<ManualKind>("indoor");
  const [title, setTitle] = useState("");
  const [notice, setNotice] = useState(false);
  const completedTitle = title.trim().slice(0, maximumTitleLength);

  return (
    <section className="panel">
      <ToolHeading icon={ListChecks}>
        {t("Log a completed action", "पूरा किया कदम दर्ज करें")}
      </ToolHeading>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          if (!completedTitle) return;
          recordAction({ kind, title: completedTitle, co2Kg: 0, vehicleKm: 0 });
          setTitle("");
          setNotice(true);
        }}
      >
        <label className="field">
          {t("Type of action", "कदम का प्रकार")}
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value as ManualKind)}
          >
            {manualKinds.map((option) => (
              <option key={option} value={option}>
                {actionKindLabels[option][lang]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {t("What did you do?", "आपने क्या किया?")}
          <input
            required
            maxLength={maximumTitleLength}
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setNotice(false);
            }}
            placeholder={t(
              "e.g. Used a damp mop in the bedroom",
              "जैसे, शयनकक्ष में गीला पोछा लगाया",
            )}
          />
        </label>
        <button type="submit" className="button" disabled={!completedTitle}>
          {t("Confirm completed action", "पूरे कदम की पुष्टि करें")}
        </button>
        {notice && (
          <p role="status" className="tool-note">
            {t("Action added to your history.", "कदम आपके इतिहास में जुड़ गया।")}
          </p>
        )}
      </form>
      <p className="tool-note">
        {t(
          "Household actions count toward your goal. A transport estimate requires a specific baseline and replacement journey.",
          "घर के कदम लक्ष्य में गिने जाते हैं। यात्रा के अनुमान के लिए सामान्य और वैकल्पिक यात्रा चाहिए।",
        )}{" "}
        <a href="/travel">
          {t("Compare and record a journey", "यात्रा की तुलना और पुष्टि करें")}
        </a>
      </p>
    </section>
  );
}
