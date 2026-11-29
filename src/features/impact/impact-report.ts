import { csvCell, summarizeImpact } from "@/domain/impact";
import { isoDay } from "@/domain/planner";
import { bi, sources, type Bilingual, type Language } from "@/domain/shared";
import type { ActionEntry } from "@/preferences";

export const weeklyPeriod = 7;
export const reportingPeriods = [weeklyPeriod, 30] as const;
export type ImpactPeriod = (typeof reportingPeriods)[number];

export const actionKindLabels = {
  travel: bi("Travel", "यात्रा"),
  indoor: bi("Indoor air", "घर की हवा"),
  routine: bi("Routine", "दिनचर्या"),
  family: bi("Family", "परिवार"),
  community: bi("Community", "समुदाय"),
} satisfies Record<ActionEntry["kind"], Bilingual>;

export function createImpactReport(
  entries: ActionEntry[],
  period: ImpactPeriod,
  timeZone: string,
  now: Date,
) {
  const summary = summarizeImpact(entries, period, timeZone, now);
  const { daily, journeys, co2Kg, vehicleKm } = summary;

  return {
    ...summary,
    period,
    timeZone,
    firstDay: daily[0].day,
    lastDay: daily[daily.length - 1].day,
    weeklyCount: daily
      .slice(-weeklyPeriod)
      .reduce((total, day) => total + day.count, 0),
    hasTransportEstimate: journeys > 0 || co2Kg !== 0 || vehicleKm !== 0,
  };
}

export type ImpactReport = ReturnType<typeof createImpactReport>;

export function impactReportCsv(report: ImpactReport, lang: Language) {
  const t = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const rows: (string | number)[][] = [
    [
      t("Aerova impact report", "एरोवा प्रभाव रिपोर्ट"),
      t("Last calendar days", "पिछले कैलेंडर दिन"),
      report.period,
      report.timeZone,
    ],
    [
      t("Reporting dates", "रिपोर्ट की तारीखें"),
      report.firstDay,
      report.lastDay,
    ],
    [t("Confirmed actions", "पुष्ट कदम"), report.count],
    [
      t(
        "Estimated net operational CO2e avoided (kg)",
        "अनुमानित शुद्ध परिचालन CO2e बचत (किग्रा)",
      ),
      report.hasTransportEstimate ? report.co2Kg : "",
    ],
    [
      t(
        "Estimated displaced private vehicle km",
        "अनुमानित बचाए गए निजी वाहन किमी",
      ),
      report.hasTransportEstimate ? report.vehicleKm : "",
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
    ...report.list.map((entry) => [
      isoDay(new Date(entry.date), report.timeZone),
      entry.date,
      actionKindLabels[entry.kind][lang],
      entry.title,
      entry.kind === "travel" || entry.co2Kg !== 0 ? entry.co2Kg : "",
      entry.kind === "travel" || entry.vehicleKm !== 0 ? entry.vehicleKm : "",
    ]),
  ];

  return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
