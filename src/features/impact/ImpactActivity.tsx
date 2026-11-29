import { useMemo } from "react";
import { ChartNoAxesColumnIncreasing, ClipboardList } from "lucide-react";
import { useAerova, type ActionEntry } from "@/app-state";
import { dateText, numberText, ToolHeading, useWords } from "../tools/ToolUI";
import { actionKindLabels, type ImpactReport } from "./impact-report";

function DailyCounts({ daily }: { daily: ImpactReport["daily"] }) {
  const { lang } = useAerova();
  const t = useWords();
  const largest = Math.max(1, ...daily.map((day) => day.count));

  return (
    <>
      <h3 className="tool-subhead">
        {t("Confirmed actions by day", "दिनवार पुष्ट कदम")}
      </h3>
      <div className="tool-calendar" aria-hidden="true">
        {daily.map(({ day, count }) => (
          <span key={day} className="tool-bar" title={`${day} · ${count}`}>
            <span style={{ height: `${(100 * count) / largest}%` }} />
          </span>
        ))}
      </div>
      <details>
        <summary>{t("View daily counts", "दिनवार संख्या देखें")}</summary>
        <table className="tool-table">
          <thead>
            <tr>
              <th scope="col">{t("Day", "दिन")}</th>
              <th scope="col">{t("Actions", "कदम")}</th>
            </tr>
          </thead>
          <tbody>
            {daily.map(({ day, count }) => (
              <tr key={day}>
                <th scope="row">{dateText(day, lang)}</th>
                <td>{count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}

export function ImpactSummary({ report }: { report: ImpactReport | null }) {
  const { lang } = useAerova();
  const t = useWords();

  return (
    <section className="panel">
      <ToolHeading icon={ChartNoAxesColumnIncreasing}>
        {t("Your activity summary", "आपके कदमों का सार")}
      </ToolHeading>
      {report ? (
        <>
          <span className="tool-note">
            {dateText(report.firstDay, lang)} – {dateText(report.lastDay, lang)}{" "}
            · {report.timeZone}
          </span>
          <div className="tool-metrics">
            {[
              [t("Confirmed actions", "पुष्ट कदम"), report.count],
              [t("Completed journeys", "पूरी यात्राएँ"), report.journeys],
              [
                t("Indoor and family actions", "घर और परिवार के कदम"),
                report.household,
              ],
              [
                t("Routine activities followed", "पूरी दिनचर्या गतिविधियाँ"),
                report.routines,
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
              <strong>
                {report.hasTransportEstimate
                  ? numberText(report.co2Kg, lang, 2)
                  : "—"}
              </strong>
              <span>{t("kg net CO₂e avoided", "किग्रा शुद्ध CO₂e बचत")}</span>
            </div>
            <div className="tool-metric">
              <strong>
                {report.hasTransportEstimate
                  ? numberText(report.vehicleKm, lang, 2)
                  : "—"}
              </strong>
              <span>{t("Private vehicle km avoided", "बचाए गए निजी वाहन किमी")}</span>
            </div>
          </div>
          <p className="tool-note">
            {t(
              "Emissions use a comparison with the usual journey. A negative value indicates higher emissions. Private vehicle distance counts only when you confirm that the usual vehicle stayed parked. Outdoor air measurements are separate from these estimates.",
              "उत्सर्जन सामान्य यात्रा से तुलना पर आधारित है। ऋणात्मक मान अधिक उत्सर्जन बताता है। निजी वाहन की दूरी तभी गिनी जाती है जब आप पुष्टि करें कि सामान्य वाहन खड़ा रहा। बाहरी हवा के माप इन अनुमानों से अलग हैं।",
            )}
          </p>
          {report.count > 0 && <DailyCounts daily={report.daily} />}
        </>
      ) : (
        <p className="tool-note">
          {t("Reading saved actions…", "सहेजे कदम पढ़े जा रहे हैं…")}
        </p>
      )}
    </section>
  );
}

export function ActionHistory({
  entries,
  timeZone,
}: {
  entries: ActionEntry[] | undefined;
  timeZone: string;
}) {
  const { lang } = useAerova();
  const t = useWords();
  const timestamp = useMemo(
    () =>
      new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone,
      }),
    [lang, timeZone],
  );

  return (
    <section className="panel">
      <ToolHeading icon={ClipboardList}>
        {t("Action history", "कदमों का इतिहास")}
      </ToolHeading>
      {entries &&
        (entries.length ? (
          <div className="tool-items">
            {entries.map((entry) => (
              <article key={entry.id} className="tool-item">
                <div className="tool-row tool-split">
                  <h3>{entry.title}</h3>
                  <span className="tool-chip">
                    {actionKindLabels[entry.kind][lang]}
                  </span>
                </div>
                <small>
                  {timestamp.format(new Date(entry.date))}
                  {entry.kind === "travel" &&
                    ` · ${numberText(entry.co2Kg, lang, 2)} kg CO₂e · ${numberText(entry.vehicleKm, lang, 2)} km`}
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
  );
}
