"use client";

import { useState } from "react";
import {
  Activity,
  ChartNoAxesColumnIncreasing,
  ClipboardList,
  Download,
  Goal,
  ListChecks,
} from "lucide-react";
import { useAerova, type ActionEntry } from "@/app-state";
import { AskAbout } from "@/assistant/AskAbout";
import { csvCell, summarizeImpact } from "@/domain/impact";
import { isoDay } from "@/domain/planner";
import { bi, sources } from "@/domain/shared";
import {
  dateText,
  downloadText,
  numberText,
  SourceLink,
  ToolHeading,
  ToolPage,
  useNow,
  useWords,
} from "./tools/ToolUI";

const kindNames = {
  travel: bi("Travel", "यात्रा"),
  indoor: bi("Indoor air", "घर की हवा"),
  routine: bi("Routine", "दिनचर्या"),
  family: bi("Family", "परिवार"),
  community: bi("Community", "समुदाय"),
};
function ManualLog() {
  const { recordAction, lang } = useAerova(),
    t = useWords();
  const [kind, setKind] =
      useState<Exclude<ActionEntry["kind"], "travel">>("indoor"),
    [title, setTitle] = useState(""),
    [notice, setNotice] = useState(false);
  return (
    <section className="panel">
      <ToolHeading icon={ListChecks}>
        {t("Log a completed action", "पूरा किया कदम दर्ज करें")}
      </ToolHeading>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          recordAction({
            kind,
            title: title.trim().slice(0, 160),
            co2Kg: 0,
            vehicleKm: 0,
          });
          setTitle("");
          setNotice(true);
        }}
      >
        <label className="field">
          {t("Type of action", "कदम का प्रकार")}
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as typeof kind)}
          >
            {(["indoor", "routine", "family", "community"] as const).map(
              (k) => (
                <option key={k} value={k}>
                  {kindNames[k][lang]}
                </option>
              ),
            )}
          </select>
        </label>
        <label className="field">
          {t("What did you do?", "आपने क्या किया?")}
          <input
            required
            maxLength={160}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setNotice(false);
            }}
            placeholder={t(
              "e.g. Used a damp mop in the bedroom",
              "जैसे, शयनकक्ष में गीला पोछा लगाया",
            )}
          />
        </label>
        <button type="submit" className="button" disabled={!title.trim()}>
          {t("Confirm completed action", "पूरे कदम की पुष्टि करें")}
        </button>
        {notice && (
          <p role="status" className="tool-note">
            {t(
              "Action added to your history.",
              "कदम आपके इतिहास में जुड़ गया।",
            )}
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

export default function Impact() {
  const { lang, location, history, goal, setGoal } = useAerova(),
    t = useWords(),
    now = useNow(history);
  const [period, setPeriod] = useState<7 | 30>(7),
    [goalDraft, setGoalDraft] = useState<string | null>(null),
    [goalSaved, setGoalSaved] = useState(false);
  const [exported, setExported] = useState(false);
  const value = goalDraft ?? String(goal);
  const validGoal =
    Number.isInteger(Number(value)) &&
    Number(value) >= 1 &&
    Number(value) <= 200;
  const weekly = now
    ? summarizeImpact(history, 7, location.timezone, now)
    : null;
  const result =
    period === 7
      ? weekly
      : now
        ? summarizeImpact(history, 30, location.timezone, now)
        : null;
  const n = (v: number, digits = 2) => numberText(v, lang, digits);
  const largest = Math.max(1, ...(result?.daily.map((d) => d.count) ?? []));
  const estimate =
    !!result &&
    (result.journeys > 0 || result.co2Kg !== 0 || result.vehicleKm !== 0);
  function exportReport() {
    if (!result || !now) return;
    const rows: (string | number)[][] = [
      [
        t("Aerova impact report", "एरोवा प्रभाव रिपोर्ट"),
        t("Last calendar days", "पिछले कैलेंडर दिन"),
        period,
        location.timezone,
      ],
      [
        t("Reporting dates", "रिपोर्ट की तारीखें"),
        result.daily[0].day,
        result.daily[result.daily.length - 1].day,
      ],
      [t("Confirmed actions", "पुष्ट कदम"), result.count],
      [
        t(
          "Estimated net operational CO2e avoided (kg)",
          "अनुमानित शुद्ध परिचालन CO2e बचत (किग्रा)",
        ),
        estimate ? result.co2Kg : "",
      ],
      [
        t(
          "Estimated displaced private vehicle km",
          "अनुमानित बचाए गए निजी वाहन किमी",
        ),
        estimate ? result.vehicleKm : "",
      ],
      [
        t(
          "Travel reference; user-entered factors may differ",
          "यात्रा संदर्भ; उपयोगकर्ता के गुणक अलग हो सकते हैं",
        ),
        sources.travel,
      ],
      [],
      [
        t("Date (local)", "स्थानीय तारीख"),
        t("Recorded at (UTC)", "पुष्टि का समय (UTC)"),
        t("Action type", "कदम का प्रकार"),
        t("Reported action", "बताया गया कदम"),
        "kg CO2e",
        t("Private vehicle km", "निजी वाहन किमी"),
      ],
      ...result.list.map((e) => [
        isoDay(new Date(e.date), location.timezone),
        e.date,
        kindNames[e.kind][lang],
        e.title,
        e.kind === "travel" || e.co2Kg !== 0 ? e.co2Kg : "",
        e.kind === "travel" || e.vehicleKm !== 0 ? e.vehicleKm : "",
      ]),
    ];
    downloadText(
      "aerova-impact-" + period + "d.csv",
      "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n"),
      "text/csv;charset=utf-8",
    );
    setExported(true);
  }
  return (
    <ToolPage
      title={t("Impact Tracker", "प्रभाव ट्रैकर")}
      intro={t(
        "Review the actions you have confirmed and the transport emissions associated with those choices.",
        "आपने जिन कदमों की पुष्टि की है और उनसे जुड़े यात्रा उत्सर्जन का विवरण देखें।",
      )}
    >
      <div className="tool-row tool-split">
        <div
          className="tool-selectors"
          role="group"
          aria-label={t("Reporting period", "रिपोर्ट अवधि")}
        >
          {([7, 30] as const).map((days) => (
            <button
              className="tool-small-button"
              key={days}
              aria-pressed={days === period}
              onClick={() => {
                setPeriod(days);
                setExported(false);
              }}
            >
              {days === 7
                ? t("Last 7 days", "पिछले 7 दिन")
                : t("Last 30 days", "पिछले 30 दिन")}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="button secondary"
          disabled={!result}
          onClick={exportReport}
        >
          <Download size={15} />
          {t("Export report", "रिपोर्ट डाउनलोड करें")}
        </button>
      </div>
      {exported && (
        <p role="status" className="tool-note">
          {t("CSV report downloaded.", "CSV रिपोर्ट डाउनलोड की गई।")}
        </p>
      )}
      <div className="tool-grid">
        <div className="stack">
          <section className="panel">
            <ToolHeading icon={ChartNoAxesColumnIncreasing}>
              {t("Your activity summary", "आपके कदमों का सार")}
            </ToolHeading>
            {result ? (
              <>
                <span className="tool-note">
                  {dateText(result.daily[0].day, lang)} –{" "}
                  {dateText(result.daily[result.daily.length - 1].day, lang)} ·{" "}
                  {location.timezone}
                </span>
                <div className="tool-metrics">
                  {[
                    [t("Confirmed actions", "पुष्ट कदम"), result.count],
                    [t("Completed journeys", "पूरी यात्राएँ"), result.journeys],
                    [
                      t("Indoor and family actions", "घर और परिवार के कदम"),
                      result.household,
                    ],
                    [
                      t(
                        "Routine activities followed",
                        "पूरी दिनचर्या गतिविधियाँ",
                      ),
                      result.routines,
                    ],
                  ].map(([label, value]) => (
                    <div key={label} className="tool-metric">
                      <strong>{value}</strong>
                      <span>{label}</span>
                    </div>
                  ))}
                </div>
                <h3 className="tool-subhead">
                  {t("Estimated transport outcomes", "अनुमानित यात्रा परिणाम")}
                </h3>
                <div className="tool-metrics">
                  <div className="tool-metric">
                    <strong>{estimate ? n(result.co2Kg) : "—"}</strong>
                    <span>
                      {t("kg net CO₂e avoided", "किग्रा शुद्ध CO₂e बचत")}
                    </span>
                  </div>
                  <div className="tool-metric">
                    <strong>{estimate ? n(result.vehicleKm) : "—"}</strong>
                    <span>
                      {t(
                        "Private vehicle km avoided",
                        "बचाए गए निजी वाहन किमी",
                      )}
                    </span>
                  </div>
                </div>
                <p className="tool-note">
                  {t(
                    "Emissions use a comparison with the usual journey. A negative value indicates higher emissions. Private vehicle distance counts only when you confirm that the usual vehicle stayed parked. Outdoor air measurements are separate from these estimates.",
                    "उत्सर्जन सामान्य यात्रा से तुलना पर आधारित है। ऋणात्मक मान अधिक उत्सर्जन बताता है। निजी वाहन की दूरी तभी गिनी जाती है जब आप पुष्टि करें कि सामान्य वाहन खड़ा रहा। बाहरी हवा के माप इन अनुमानों से अलग हैं।",
                  )}
                </p>
                {result.count > 0 && (
                  <>
                    <h3 className="tool-subhead">
                      {t("Confirmed actions by day", "दिनवार पुष्ट कदम")}
                    </h3>
                    <div className="tool-calendar" aria-hidden="true">
                      {result.daily.map((d) => (
                        <span
                          key={d.day}
                          className="tool-bar"
                          title={d.day + " · " + d.count}
                        >
                          <span
                            style={{ height: (100 * d.count) / largest + "%" }}
                          />
                        </span>
                      ))}
                    </div>
                    <details>
                      <summary>
                        {t("View daily counts", "दिनवार संख्या देखें")}
                      </summary>
                      <table className="tool-table">
                        <thead>
                          <tr>
                            <th scope="col">{t("Day", "दिन")}</th>
                            <th scope="col">{t("Actions", "कदम")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.daily.map((d) => (
                            <tr key={d.day}>
                              <th scope="row">{dateText(d.day, lang)}</th>
                              <td>{d.count}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </details>
                  </>
                )}
              </>
            ) : (
              <p className="tool-note">
                {t("Reading saved actions…", "सहेजे कदम पढ़े जा रहे हैं…")}
              </p>
            )}
          </section>
          <section className="panel">
            <ToolHeading icon={ClipboardList}>
              {t("Action history", "कदमों का इतिहास")}
            </ToolHeading>
            {result &&
              (result.list.length ? (
                <div className="tool-items">
                  {result.list.map((entry) => (
                    <article key={entry.id} className="tool-item">
                      <div className="tool-row tool-split">
                        <h3>{entry.title}</h3>
                        <span className="tool-chip">
                          {kindNames[entry.kind][lang]}
                        </span>
                      </div>
                      <small>
                        {new Intl.DateTimeFormat(
                          lang === "hi" ? "hi-IN" : "en-GB",
                          {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                            timeZone: location.timezone,
                          },
                        ).format(new Date(entry.date))}
                        {entry.kind === "travel" &&
                          " · " +
                            n(entry.co2Kg) +
                            " kg CO₂e · " +
                            n(entry.vehicleKm) +
                            " km"}
                      </small>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="tool-empty">
                  {t(
                    "No actions recorded in this period. Log something you completed today or confirm a journey in Sustainable Travel.",
                    "इस अवधि में कोई कदम दर्ज नहीं है। आज किया कोई काम दर्ज करें या टिकाऊ यात्रा में पूरी यात्रा की पुष्टि करें।",
                  )}
                </p>
              ))}
          </section>
        </div>
        <div className="stack">
          <section className="panel">
            <ToolHeading icon={Goal}>
              {t("Weekly action goal", "साप्ताहिक कदम लक्ष्य")}
            </ToolHeading>
            <div className="tool-difference">
              <span>
                {t("Confirmed in the last 7 days", "पिछले 7 दिनों में पुष्ट")}
              </span>
              <strong>
                {weekly?.count ?? "—"} <small>/ {goal}</small>
              </strong>
            </div>
            <progress
              className="tool-progress"
              value={Math.min(weekly?.count ?? 0, goal)}
              max={goal}
              aria-label={t(
                "Weekly action goal progress",
                "साप्ताहिक लक्ष्य प्रगति",
              )}
            />
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                if (validGoal) {
                  setGoal(Number(value));
                  setGoalDraft(null);
                  setGoalSaved(true);
                }
              }}
            >
              <label className="field">
                {t("Target actions per week", "प्रति सप्ताह लक्ष्य")}
                <input
                  type="number"
                  min="1"
                  max="200"
                  step="1"
                  value={value}
                  onChange={(e) => {
                    setGoalDraft(e.target.value);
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
          <ManualLog />
          {result && (
            <section className="panel">
              <ToolHeading icon={Activity}>
                {t("Reflect on this period", "इस अवधि पर विचार करें")}
              </ToolHeading>
              <AskAbout
                kind="impact"
                prompt={t(
                  "Reflect on my confirmed actions for this period and suggest one feasible improvement.",
                  "इस अवधि में मेरे पुष्ट कदमों पर विचार करें और एक व्यावहारिक सुधार सुझाएँ।",
                )}
                facts={{
                  period,
                  actionCount: result.count,
                  kinds: Array.from(
                    new Set(result.list.map((e) => e.kind)),
                  ).join(","),
                }}
              />
              <SourceLink url={sources.travel}>
                {t("Transport factors and assumptions", "यात्रा उत्सर्जन गुणक")}
              </SourceLink>
            </section>
          )}
        </div>
      </div>
    </ToolPage>
  );
}
