"use client";

import { useMemo, useState } from "react";
import { Activity, Download } from "lucide-react";
import { useAerova } from "@/app-state";
import { AskAbout } from "@/assistant/AskAbout";
import { sources } from "@/domain/shared";
import { ManualLog, WeeklyGoal } from "./impact/ImpactActions";
import { ActionHistory, ImpactSummary } from "./impact/ImpactActivity";
import {
  createImpactReport,
  impactReportCsv,
  reportingPeriods,
  weeklyPeriod,
  type ImpactPeriod,
} from "./impact/impact-report";
import {
  downloadText,
  SourceLink,
  ToolHeading,
  ToolPage,
  useNow,
  useWords,
} from "./tools/ToolUI";

export default function Impact() {
  const { lang, location, history } = useAerova();
  const t = useWords();
  const now = useNow(history);
  const [period, setPeriod] = useState<ImpactPeriod>(weeklyPeriod);
  const [exported, setExported] = useState(false);
  const timeZone = location.timezone;
  const report = useMemo(
    () => (now ? createImpactReport(history, period, timeZone, now) : null),
    [history, now, period, timeZone],
  );

  function exportReport() {
    if (!report) return;
    downloadText(
      `aerova-impact-${report.period}d.csv`,
      impactReportCsv(report, lang),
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
          {reportingPeriods.map((days) => (
            <button
              type="button"
              className="tool-small-button"
              key={days}
              aria-pressed={days === period}
              onClick={() => {
                setPeriod(days);
                setExported(false);
              }}
            >
              {t(`Last ${days} days`, `पिछले ${days} दिन`)}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="button secondary"
          disabled={!report}
          onClick={exportReport}
        >
          <Download size={15} aria-hidden="true" />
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
          <ImpactSummary report={report} />
          <ActionHistory entries={report?.list} timeZone={timeZone} />
        </div>
        <div className="stack">
          <WeeklyGoal count={report?.weeklyCount ?? null} />
          <ManualLog />
          {report && (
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
                  period: report.period,
                  actionCount: report.count,
                  kinds: [...new Set(report.list.map((entry) => entry.kind))].join(
                    ",",
                  ),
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
