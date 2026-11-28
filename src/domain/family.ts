import { bi, within } from "./shared";

export const groupNames = {
  child: bi("Children", "बच्चे"),
  teen: bi("Teenagers", "किशोर"),
  adult: bi("Adults", "वयस्क"),
  elder: bi("Older adults", "बुज़ुर्ग"),
  worker: bi("Outdoor workers", "बाहर काम करने वाले"),
  sensitive: bi("Pollution-sensitive members", "प्रदूषण-संवेदनशील सदस्य"),
};
export type Group = keyof typeof groupNames;
export function familyGroup(
  household: string,
  lifestyle: string,
  sensitive: boolean,
): Group {
  if (sensitive) return "sensitive";
  if (lifestyle === "outdoor") return "worker";
  if (household === "children" || household === "multigenerational")
    return "child";
  if (household === "elders" || lifestyle === "retired") return "elder";
  if (lifestyle === "student") return "teen";
  return "adult";
}
export function smogLevel(aqi: number | null) {
  if (!within(aqi, 0, Infinity)) return "unknown";
  const n = Math.round(aqi);
  if (n >= 301) return "extreme";
  if (n >= 201) return "very";
  if (n >= 151) return "elevated";
  if (n >= 101) return "sensitive";
  return "usual";
}
const personal = {
  child: bi(
    "Ask the school about indoor play and agree on a pickup point away from idling engines.",
    "स्कूल से घर के अंदर खेल की व्यवस्था पूछें और खड़े वाहनों से दूर मिलने की जगह तय करें।",
  ),
  teen: bi(
    "Check the forecast with your coach before practice. Plan a shorter or indoor session if air worsens.",
    "अभ्यास से पहले कोच के साथ पूर्वानुमान देखें। हवा बिगड़ने पर छोटा या अंदर का सत्र रखें।",
  ),
  adult: bi(
    "Combine essential errands and choose a less-trafficked route if practical.",
    "ज़रूरी काम एक साथ करें और संभव हो तो कम यातायात वाला रास्ता चुनें।",
  ),
  elder: bi(
    "Agree on a check-in and a comfortable indoor activity. Arrange help with strenuous errands on polluted days.",
    "हालचाल पूछने का समय और घर के अंदर आरामदायक गतिविधि तय करें। प्रदूषण के दिनों में कठिन काम के लिए मदद लें।",
  ),
  worker: bi(
    "Ask the supervisor about changing strenuous tasks, timing and breaks in a cleaner indoor space.",
    "पर्यवेक्षक से मेहनत वाले काम का समय बदलने और स्वच्छ अंदरूनी जगह में विराम लेने की बात करें।",
  ),
  sensitive: bi(
    "Keep your existing clinician’s action plan available. Arrange a lower-exertion indoor alternative.",
    "चिकित्सक की दी हुई कार्ययोजना पास रखें। कम मेहनत वाला अंदरूनी विकल्प तय करें।",
  ),
};
const publicAdvice = {
  unknown: bi(
    "Check an official local air report before outdoor exertion. A current local forecast is unavailable here.",
    "बाहर मेहनत करने से पहले स्थानीय आधिकारिक रिपोर्ट देखें। यहाँ वर्तमान पूर्वानुमान उपलब्ध नहीं है।",
  ),
  usual: bi(
    "Recheck the forecast before leaving. Anyone unusually sensitive can shorten activity if the air bothers them.",
    "निकलने से पहले पूर्वानुमान जाँचें। असामान्य रूप से संवेदनशील लोगों को परेशानी हो तो गतिविधि छोटी रखें।",
  ),
  sensitive: bi(
    "For sensitive groups, shorten strenuous outdoor activity and build in breaks.",
    "संवेदनशील सदस्यों के लिए बाहर मेहनत का समय घटाएँ और बीच में विराम रखें।",
  ),
  elevated: bi(
    "Reduce long or strenuous outdoor activity. Sensitive members can move their session to a cleaner indoor space.",
    "बाहर लंबे या कठिन काम घटाएँ। संवेदनशील सदस्य अपनी गतिविधि स्वच्छ अंदरूनी जगह में कर सकते हैं।",
  ),
  very: bi(
    "Avoid prolonged outdoor exertion. Sensitive members should move outdoor physical activities indoors.",
    "बाहर लंबे समय तक मेहनत से बचें। संवेदनशील सदस्य बाहरी शारीरिक गतिविधियाँ घर के अंदर करें।",
  ),
  extreme: bi(
    "Avoid outdoor physical activity. Keep exertion low and use the cleanest indoor space available.",
    "बाहर शारीरिक गतिविधि से बचें। मेहनत कम रखें और उपलब्ध सबसे स्वच्छ अंदरूनी जगह में रहें।",
  ),
};
export function outdoorAdvice(aqi: number | null) {
  return publicAdvice[smogLevel(aqi)];
}

export function familyActions(group: Group, aqi: number | null) {
  return [
    { id: group, text: personal[group] },
    { id: "outdoors", text: outdoorAdvice(aqi) },
    {
      id: "house",
      text: bi(
        "Keep the room free of smoke and incense. Use the existing kitchen exhaust during cooking.",
        "कमरे को धुएँ और अगरबत्ती से मुक्त रखें। पकाते समय उपलब्ध रसोई एग्ज़ॉस्ट चलाएँ।",
      ),
    },
  ];
}
