import { Calculator } from "lucide-react";
import { useAerova } from "@/app-state";
import { AskAbout } from "@/assistant/AskAbout";
import type { ScenarioFacts } from "@/assistant/schema";
import { sources } from "@/domain/shared";
import type { TravelComparison, TravelScenario } from "@/domain/travel";
import { numberText, SourceLink, ToolHeading, useWords } from "../tools/ToolUI";

export function TravelEmissions({
  scenario,
  comparison,
}: {
  scenario: TravelScenario;
  comparison: TravelComparison | null;
}) {
  const { lang } = useAerova();
  const t = useWords();
  const n = (value: number) => numberText(value, lang, 2);
  const { baseline, alternative } = scenario;
  const facts: ScenarioFacts = {
    oneWayKm: scenario.distance,
    usualMode: baseline.mode,
    alternativeMode: alternative.mode,
    usualOccupants: baseline.occupants,
    alternativeOccupants: alternative.occupants,
    usualDays: scenario.days,
    changedDays: scenario.changedDays,
    commuteWeeks: scenario.weeks,
  };
  if (baseline.factor !== undefined) facts.usualFactor = baseline.factor;
  if (alternative.factor !== undefined) facts.alternativeFactor = alternative.factor;
  const rows = comparison
    ? [
        {
          label: t("One switched day", "एक बदला दिन"),
          usual: comparison.baselineDay,
          proposed: comparison.alternativeDay,
        },
        {
          label: t("Week", "सप्ताह"),
          usual: comparison.baselineWeek,
          proposed: comparison.alternativeWeek,
        },
        {
          label: t("Average month", "औसत महीना"),
          usual: comparison.baselineMonth,
          proposed: comparison.alternativeMonth,
        },
        {
          label: t("Year", "वर्ष"),
          usual: comparison.baselineYear,
          proposed: comparison.alternativeYear,
        },
      ]
    : [];
  return (
    <section className="panel">
      <ToolHeading icon={Calculator}>
        {t("Estimated impact", "अनुमानित प्रभाव")}
      </ToolHeading>
      {comparison ? (
        <>
          <div className="tool-difference" aria-live="polite">
            <span>
              {comparison.monthly < 0
                ? t("Added in an average month", "औसत महीने में बढ़ोतरी")
                : t("Avoided in an average month", "औसत महीने में बचत")}
            </span>
            <strong>
              {n(Math.abs(comparison.monthly))} <small>kg CO₂e</small>
            </strong>
            <small>
              {scenario.changedDays} {t("switched days/week", "बदले दिन/सप्ताह")} ·{" "}
              {scenario.weeks} {t("weeks/year", "सप्ताह/साल")}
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
              {rows.map(({ label, usual, proposed }) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{n(usual)}</td>
                  <td>{n(proposed)}</td>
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
            facts={facts}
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
  );
}
