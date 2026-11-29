import { SlidersHorizontal } from "lucide-react";
import { smogLevel } from "@/domain/family";
import { bi } from "@/domain/shared";
import { openAirModes, transitModes, type TravelMode } from "@/domain/travel";
import type { Profile } from "@/preferences";
import { useAerova } from "@/app-state";
import { numberText, ToolHeading, useWords } from "../tools/ToolUI";

export type TravelCostFields = Record<
  "before" | "after" | "budget" | "minutes" | "limit",
  string
>;

const advice = {
  hazardous: bi(
    "At this hazardous level, avoid outdoor physical activity. Postpone an optional exposed trip and seek enclosed transport for essential travel. Follow current local advisories.",
    "इस ख़तरनाक स्तर पर बाहर शारीरिक गतिविधि से बचें। गैरज़रूरी खुली यात्रा टालें और ज़रूरी यात्रा के लिए बंद साधन खोजें। स्थानीय सलाह देखें।",
  ),
  elevated: bi(
    "High outdoor pollution makes a long, active trip less suitable. Consider a shorter connection, an enclosed shared ride or rescheduling where possible.",
    "अधिक प्रदूषण में लंबी सक्रिय यात्रा कम उपयुक्त है। छोटा संपर्क मार्ग, बंद साझा वाहन या समय बदलने पर विचार करें।",
  ),
  outdoor: bi(
    "Walking, cycling and motorcycling leave you in outdoor air. Check the forecast, traffic separation, accessibility and time spent near busy roads.",
    "पैदल, साइकिल और मोटरसाइकिल में बाहरी हवा का संपर्क होता है। पूर्वानुमान, यातायात से दूरी, सुगम पहुँच और सड़क के पास बिताया समय जाँचें।",
  ),
  remote: bi(
    "Remote work removes this commute if your role and employer allow it. Additional household energy is outside this estimate.",
    "यदि काम और नियोक्ता अनुमति दें तो घर से कार्य इस यात्रा को हटाता है। अतिरिक्त घरेलू ऊर्जा इस अनुमान में शामिल नहीं है।",
  ),
  limitedTransit: bi(
    "Your profile reports limited public transport. Check service availability and accessible connections before choosing this option.",
    "आपकी प्रोफ़ाइल में सार्वजनिक परिवहन सीमित है। सेवा और सुगम संपर्क जाँचें।",
  ),
  transit: bi(
    "Check actual fares, accessible stations or stops, transfers, and outdoor waiting time. Vehicle ventilation and crowding vary.",
    "वास्तविक किराया, सुगम स्टेशन या स्टॉप, बदलाव और बाहर प्रतीक्षा का समय जाँचें। वाहन का वेंटिलेशन और भीड़ बदलते हैं।",
  ),
  shared: bi(
    "Coordinate pickup times and seat availability. A shared ride can reduce emissions per traveller when it replaces separate trips.",
    "पिकअप का समय और सीट जाँचें। अगर साझा सवारी अलग-अलग यात्राओं की जगह ले तो प्रति यात्री उत्सर्जन घट सकता है।",
  ),
};

function adviceFor(mode: TravelMode, aqi: number | null, profile: Profile): keyof typeof advice {
  if (mode === "remote") return "remote";
  if (transitModes.includes(mode)) return profile.transit ? "transit" : "limitedTransit";
  if (!openAirModes.includes(mode)) return "shared";

  const risk = smogLevel(aqi);
  if (risk === "extreme") return "hazardous";
  const sensitive =
    profile.sensitive ||
    ["elders", "children", "multigenerational"].includes(profile.household);
  return risk === "very" || risk === "elevated" || (risk === "sensitive" && sensitive)
    ? "elevated"
    : "outdoor";
}

function optionalAmount(value: string): number | null {
  const amount = Number(value);
  return value.trim() && Number.isFinite(amount) && amount >= 0 ? amount : null;
}

export function TravelFeasibility({
  mode,
  changedDays,
  costs,
  currency,
}: {
  mode: TravelMode;
  changedDays: number;
  costs: TravelCostFields;
  currency: string;
}) {
  const { env, lang, profile } = useAerova();
  const t = useWords();
  const guidance = adviceFor(mode, env?.stale ? null : env?.aqi ?? null, profile);
  const caution = guidance === "hazardous" || guidance === "elevated";
  const before = optionalAmount(costs.before);
  const after = optionalAmount(costs.after);
  const budget = optionalAmount(costs.budget);
  const minutes = optionalAmount(costs.minutes);
  const limit = optionalAmount(costs.limit);

  return (
    <section className="panel">
      <ToolHeading icon={SlidersHorizontal}>
        {t("Will this journey fit?", "क्या यह यात्रा व्यावहारिक है?")}
      </ToolHeading>
      <p className={caution ? "tool-warning" : "tool-note"}>{advice[guidance][lang]}</p>
      {before !== null && after !== null && (
        <p className="tool-note">
          {t(
            "Estimated weekly cost change (alternative minus usual)",
            "अनुमानित साप्ताहिक खर्च बदलाव (विकल्प घटा सामान्य)",
          )}{" "}
          · {currency} {numberText((after - before) * changedDays, lang, 2)}
        </p>
      )}
      {budget !== null && after !== null && (
        <p className={after > budget ? "tool-warning" : "tool-note"}>
          {after > budget
            ? t(
                "The alternative exceeds your daily travel budget.",
                "विकल्प आपके दैनिक बजट से महँगा है।",
              )
            : t(
                "The estimated fare fits your budget.",
                "अनुमानित किराया आपके बजट में है।",
              )}
        </p>
      )}
      {minutes !== null && limit !== null && (
        <p className={minutes > limit ? "tool-warning" : "tool-note"}>
          {minutes > limit
            ? t(
                "The expected journey exceeds your available time.",
                "अनुमानित यात्रा आपके उपलब्ध समय से लंबी है।",
              )
            : t(
                "Your estimated journey fits the time available.",
                "अनुमानित यात्रा आपके उपलब्ध समय में है।",
              )}
        </p>
      )}
    </section>
  );
}
