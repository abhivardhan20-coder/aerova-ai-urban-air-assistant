import type { ReactNode } from "react";
import { useAerova } from "@/app-state";
import {
  activityNames,
  minuteText,
  type PlanItem,
  type PlanStatus,
} from "@/domain/planner";
import { bi, type Bilingual } from "@/domain/shared";
import { aqiCategory } from "@/environment/types";
import {
  DoneButton,
  numberText,
  useDailyChecks,
  useWords,
} from "../tools/ToolUI";

const statusCopy: Record<
  PlanStatus,
  { label: Bilingual; explanation: Bilingual }
> = {
  kept: {
    label: bi("Keep your time", "समय वही रखें"),
    explanation: bi(
      "This time fits your commitments. No available slot has a lower forecast peak within the flexibility you set.",
      "यह समय आपकी दिनचर्या में उपयुक्त है। आपके तय दायरे में कम पूर्वानुमान वाला और कोई समय नहीं मिला।",
    ),
  },
  shifted: {
    label: bi("Adjusted time", "समय बदला गया"),
    explanation: bi(
      "This start fits your commitments and has the lowest forecast peak among the available times. Allow for the change in your schedule.",
      "यह समय आपके तय कामों के अनुकूल है और उपलब्ध विकल्पों में इसका अधिकतम पूर्वानुमान सबसे कम है। समय बदलने की तैयारी करें।",
    ),
  },
  indoors: {
    label: bi("Move indoors", "अंदर करें"),
    explanation: bi(
      "Even the best feasible outdoor window is elevated for this activity. Try stretching, dancing or play in a cleaner indoor space. If that space is unavailable, defer strenuous activity and recheck.",
      "उपलब्ध बाहरी समय में भी इस गतिविधि के लिए प्रदूषण अधिक है। अंदर साफ़ जगह पर स्ट्रेचिंग, नृत्य या खेल चुनें। जगह न हो तो कठिन गतिविधि टालें और फिर जाँचें।",
    ),
  },
  precautions: {
    label: bi("Adapt the outing", "बाहर जाने की योजना बदलें"),
    explanation: bi(
      "Outdoor conditions call for less exertion. Defer optional trips or shorten time near traffic. For essential travel, arrange a sheltered wait or pickup where feasible.",
      "बाहरी हवा के कारण मेहनत घटाएँ। गैरज़रूरी यात्रा टालें या यातायात के पास कम समय बिताएँ। ज़रूरी यात्रा में संभव हो तो ढकी प्रतीक्षा जगह या पिकअप तय करें।",
    ),
  },
  unknown: {
    label: bi("Check locally", "स्थानीय जानकारी जाँचें"),
    explanation: bi(
      "Hourly coverage is incomplete for a reliable comparison. Check a current local forecast before leaving and keep an indoor alternative available.",
      "भरोसेमंद तुलना के लिए पूरे समय का पूर्वानुमान नहीं है। निकलने से पहले स्थानीय रिपोर्ट देखें और अंदर का विकल्प रखें।",
    ),
  },
  indoor: {
    label: bi("Indoor activity", "घरेलू गतिविधि"),
    explanation: bi(
      "Use a damp cloth or mop to avoid stirring settled dust. Choose low-spray cleaning products if available.",
      "धूल उड़ने से बचाने के लिए नम कपड़ा या पोछा लें। उपलब्ध हो तो कम स्प्रे वाले उत्पाद चुनें।",
    ),
  },
  elapsed: {
    label: bi("Earlier today", "आज पहले"),
    explanation: bi(
      "The allowed start window has already passed. Edit the time or choose a later planning day.",
      "शुरू करने का तय समय बीत गया है। समय बदलें या अगला दिन चुनें।",
    ),
  },
  conflict: {
    label: bi("Times overlap or miss a deadline", "समय टकराते हैं या देर होगी"),
    explanation: bi(
      "No start fits the selected day, fixed commitments and arrival times. Edit the activity or its flexibility to make room.",
      "चुने दिन, तय काम और पहुँचने के समय में जगह नहीं मिली। गतिविधि या समय का लचीलापन बदलें।",
    ),
  },
};

const hazardousAdvice = bi(
  "Avoid outdoor physical activity under these hazardous conditions. Defer the outing and contact the school or workplace about an indoor alternative. For essential transport, seek an enclosed option and follow local advisories.",
  "इस ख़तरनाक स्तर पर बाहरी शारीरिक गतिविधि से बचें। बाहर जाने का काम टालें और स्कूल या कार्यस्थल से अंदर के विकल्प की बात करें। ज़रूरी यात्रा के लिए बंद वाहन चुनें और स्थानीय सलाह देखें।",
);
const cookingAdvice = bi(
  "Use the existing vented hood or appropriate ventilation and avoid charring food. Keep combustion safety vents clear.",
  "उपलब्ध निकास हुड या उचित वेंटिलेशन का उपयोग करें। खाना जलने से बचाएँ और ईंधन उपकरण के सुरक्षा वेंट खुले रखें।",
);

function planExplanation(item: PlanItem) {
  if (
    item.status === "precautions" &&
    aqiCategory(item.after.peak) === "Hazardous"
  )
    return hazardousAdvice;
  if (item.status === "indoor" && item.activity.kind === "cooking")
    return cookingAdvice;
  return statusCopy[item.status].explanation;
}

function PlanAlternatives({ item }: { item: PlanItem }) {
  const { lang, profile } = useAerova();
  const t = useWords();
  const travel =
    item.activity.kind === "office" || item.activity.kind === "school";
  const formatProxy = (proxy: number | null) =>
    proxy === null ? "—" : numberText(proxy, lang);

  return (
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
        {item.status !== "indoor" && (
          <p className="tool-note">
            {t(
              "Outdoor PM2.5 concentration × time",
              "बाहरी PM2.5 सांद्रता × समय",
            )}{" "}
            · {t("usual", "सामान्य")} {formatProxy(item.before.proxy)} ·{" "}
            {t("proposed", "प्रस्तावित")} {formatProxy(item.after.proxy)} µg·h/m³.{" "}
            {t(
              "Personal dose and indoor air require other information.",
              "व्यक्तिगत खुराक और इनडोर हवा जानने के लिए अन्य जानकारी चाहिए।",
            )}
          </p>
        )}
      </div>
    </details>
  );
}

function PlanRow({ item, children }: { item: PlanItem; children: ReactNode }) {
  const { lang } = useAerova();
  const t = useWords();
  const { activity, after, status } = item;
  const time = minuteText(item.time);

  return (
    <article className="tool-timeline">
      <time className="tool-time" dateTime={time}>
        {time}
      </time>
      <div className="stack">
        <div className="tool-row tool-split">
          <h3 className="tool-subhead">{activityNames[activity.kind][lang]}</h3>
          <span className="tool-chip">{statusCopy[status].label[lang]}</span>
        </div>
        <p className="tool-note">{planExplanation(item)[lang]}</p>
        <div className="tool-note">
          {t("Usual start", "सामान्य समय")} {minuteText(activity.start)} ·{" "}
          {activity.duration} {t("min", "मिनट")}
          {after.peak !== null &&
            ` · ${t("Outdoor peak", "बाहरी अधिकतम")} ${Math.round(after.peak)} US AQI`}
        </div>
        {status !== "conflict" && status !== "elapsed" && (
          <PlanAlternatives item={item} />
        )}
        {children}
      </div>
    </article>
  );
}

export function PlanTimeline({
  items,
  day,
  completedThrough,
}: {
  items: PlanItem[];
  day: string;
  completedThrough: number | null;
}) {
  const { lang, recordAction } = useAerova();
  const t = useWords();
  const { checks, ready, mark } = useDailyChecks("routine.done." + day);

  function confirm(item: PlanItem) {
    const { id, kind } = item.activity;
    if (checks.includes(id)) return;
    recordAction({
      kind: "routine",
      title: `${activityNames[kind][lang]} · ${minuteText(item.time)}`,
      co2Kg: 0,
      vehicleKm: 0,
    });
    mark(id);
  }

  return (
    <div>
      {items.map((item) => (
        <PlanRow key={item.activity.id} item={item}>
          {completedThrough !== null &&
            item.status !== "conflict" &&
            item.time + item.activity.duration <= completedThrough && (
              <DoneButton
                label={t("I followed this activity", "मैंने यह गतिविधि की")}
                done={checks.includes(item.activity.id)}
                disabled={!ready}
                onClick={() => confirm(item)}
              />
            )}
        </PlanRow>
      ))}
    </div>
  );
}
