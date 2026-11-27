import { aqiCategory, type Environment } from "@/environment/types";
import { bi, type Bilingual, type Lang } from "@/knowledge/base";
import {
  availableGuidance,
  evidenceFor,
  topicsFor,
  type Topic,
} from "@/knowledge/guidance";
import { profileOptions } from "@/preferences";
import { budgets, weekCatalog } from "./community";
import { scenarioFor } from "./scenarios";
import { asksForTreatment, hasUrgentSymptoms, redactText } from "./safety";
import type { AssistantRequest, DataQuality } from "./schema";
import type { ProviderInput } from "./provider-types";

const categories: Record<string, string> = {
  Good: "अच्छा",
  Moderate: "मध्यम",
  "Unhealthy for Sensitive Groups": "संवेदनशील समूहों के लिए अस्वास्थ्यकर",
  Unhealthy: "अस्वास्थ्यकर",
  "Very Unhealthy": "बहुत अस्वास्थ्यकर",
  Hazardous: "ख़तरनाक",
  Unavailable: "अनुपलब्ध",
};
const descriptions: Record<DataQuality, Bilingual> = {
  modelled: bi("Outdoor model estimate", "बाहरी हवा का मॉडल अनुमान"),
  sample: bi("Demo sample", "डेमो उदाहरण"),
  stale: bi("Older cached estimate", "पुराना कैश अनुमान"),
  unavailable: bi(
    "Current outdoor estimate unavailable",
    "मौजूदा बाहरी अनुमान अनुपलब्ध",
  ),
};
function describeAir(env: Environment | null, lang: Lang, question: string) {
  const hi = lang === "hi";
  const quality: DataQuality =
    env?.mode === "demo"
      ? "sample"
      : env?.stale
        ? "stale"
        : env?.aqi != null
          ? "modelled"
          : "unavailable";
  const available = env?.aqi != null;
  const category = aqiCategory(env?.aqi ?? null);
  const text = [descriptions[quality][lang]];
  let relativeForecast: string | null = null;
  if (env) {
    const time = (iso: string) =>
      new Intl.DateTimeFormat(hi ? "hi-IN" : "en-IN", {
        timeZone: env.timezone,
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(new Date(iso));
    if (available)
      text.push(
        `US AQI ${Math.round(env.aqi!)} (${hi ? categories[category] : category})`,
      );
    if (quality !== "unavailable")
      text.push(`${time(env.updatedAt)} · ${env.timezone}`);
    const measurements: [RegExp, string, number | null, string][] = [
      [/pm\s*2[.,]?5|पीएम\s*2[.,]?5/iu, "PM2.5", env.pollutants.pm25, "µg/m³"],
      [/pm\s*10|पीएम\s*10/iu, "PM10", env.pollutants.pm10, "µg/m³"],
      [
        /nitrogen dioxide|\bno[₂2]\b|नाइट्रोजन डाइऑक्साइड/iu,
        "NO₂",
        env.pollutants.no2,
        "µg/m³",
      ],
      [/ozone|\bo[₃3]\b|ओज़ोन|ओजोन/iu, "O₃", env.pollutants.o3, "µg/m³"],
      [
        /sul(ph|f)ur dioxide|\bso[₂2]\b|सल्फर डाइऑक्साइड/iu,
        "SO₂",
        env.pollutants.so2,
        "µg/m³",
      ],
      [
        /carbon monoxide|\bco\b|कार्बन मोनोऑक्साइड/iu,
        "CO",
        env.pollutants.co,
        "µg/m³",
      ],
      [
        /temperatur|तापमान/iu,
        hi ? "तापमान" : "Temperature",
        env.weather.temp,
        "°C",
      ],
      [
        /humidity|नमी|आर्द्रता/iu,
        hi ? "आर्द्रता" : "Humidity",
        env.weather.humidity,
        "%",
      ],
      [
        /\bwind(?:s| speed)?\b|हवा की गति/iu,
        hi ? "हवा की गति" : "Wind speed",
        env.weather.wind,
        "km/h",
      ],
    ];
    for (const [pattern, name, value, unit] of measurements)
      if (pattern.test(question))
        text.push(
          `${name} ${value === null ? (hi ? "अनुपलब्ध" : "unavailable") : `${new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(value)} ${unit}`}`,
        );
    const start = Date.parse(env.updatedAt);
    const hours = env.hourly.filter(
      (h): h is { time: string; aqi: number; pm25: number | null } =>
        h.aqi !== null &&
        Date.parse(h.time) > start &&
        Date.parse(h.time) <= start + 24 * 3600_000,
    );
    if (quality !== "stale" && hours.length >= 2) {
      const low = hours.reduce((best, h) => (h.aqi < best.aqi ? h : best));
      const high = hours.reduce(
        (maximum, h) => Math.max(maximum, h.aqi),
        low.aqi,
      );
      if (low.aqi < high) {
        relativeForecast = hi
          ? `अगले उपलब्ध घंटों में अपेक्षाकृत कम अनुमान ${time(low.time)} पर US AQI ${Math.round(low.aqi)} है।`
          : `Among available forecast hours, ${time(low.time)} has a relatively lower estimate of US AQI ${Math.round(low.aqi)}.`;
        text.push(relativeForecast);
      }
    }
    if (quality === "stale") {
      const minutes = Math.max(
        0,
        Math.floor((Date.now() - Date.parse(env.updatedAt)) / 60000),
      );
      text.push(
        hi
          ? `अनुमान लगभग ${minutes} मिनट पुराना है। योजना से पहले ताज़ा स्थानीय सूचना देखें।`
          : `The estimate is about ${minutes} minutes old. Check a current local advisory before planning.`,
      );
    }
  }
  if (quality === "unavailable")
    text.push(
      hi
        ? "आज की स्थानीय स्थिति की पुष्टि के लिए स्थानीय परामर्श देखें।"
        : "Consult a local advisory for conditions today.",
    );
  return { quality, text: text.join(" · "), relativeForecast, category };
}
function coarseTime(value: string) {
  const hour = Number(value.slice(0, 2));
  if (hour < 6) return "overnight";
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  if (hour < 22) return "evening";
  return "overnight";
}
function coarseProfile(
  profile: AssistantRequest["profile"],
): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  for (const key of Object.keys(
    profileOptions,
  ) as (keyof typeof profileOptions)[]) {
    const value = profile[key];
    if (value && profileOptions[key].includes(value)) out[key] = value;
  }
  for (const key of ["exhaust", "purifier", "transit"] as const)
    if (typeof profile[key] === "boolean") out[key] = profile[key];
  for (const key of ["workStart", "workEnd", "schoolTime"] as const)
    if (profile[key]) out[key] = coarseTime(profile[key]);
  return out;
}
const profileNames: Record<string, Bilingual> = {
  children: bi("Family with children", "बच्चों वाला परिवार"),
  elders: bi("Household with older adults", "बुज़ुर्ग सदस्यों वाला परिवार"),
  multigenerational: bi(
    "Multigenerational household",
    "कई पीढ़ियों वाला परिवार",
  ),
  community: bi("Community representative", "सामुदायिक प्रतिनिधि"),
  individual: bi("Individual household", "एक सदस्य का घर"),
  couple: bi("Two-person household", "दो सदस्यों का घर"),
  office: bi("Office routine", "कार्यालय की दिनचर्या"),
  outdoor: bi("Outdoor work", "बाहर का काम"),
  remote: bi("Home-based routine", "घर से काम"),
  student: bi("Student routine", "छात्र की दिनचर्या"),
  retired: bi("Retired", "सेवानिवृत्त"),
  commuter: bi("Frequent commute", "नियमित आवागमन"),
  homemaker: bi("Household work", "घरेलू काम"),
};
const intentMap = {
  planner: "routine",
  travel: "travel",
  impact: "impact",
  community: "community",
} as const;
const placeForProvider = (v: string) =>
  /^[\p{L}\p{M} .'’()-]{1,70}$/u.test(v) ? v : "";
function trueAdaptations(
  req: AssistantRequest,
  scenario: ReturnType<typeof scenarioFor>,
  quality: DataQuality,
) {
  const hi = req.lang === "hi",
    profile = req.profile;
  const result: { id: string; text: string }[] = [];
  function add(condition: boolean, id: string, en: string, translated: string) {
    if (condition) result.push({ id, text: hi ? translated : en });
  }
  add(
    profile.budget === "zero" || profile.budget === "low",
    "budget",
    "Your budget favors an option that uses existing equipment or a schedule change.",
    "आपके बजट के लिए मौजूदा साधन या समय में बदलाव वाला विकल्प व्यावहारिक है।",
  );
  add(
    profile.transit === false,
    "no-transit",
    "Public transit is unavailable in your profile. Compare a shared journey or an existing trip.",
    "आपकी प्राथमिकताओं में सार्वजनिक परिवहन उपलब्ध नहीं है। साझा या पहले से ज़रूरी यात्रा पर विचार करें।",
  );
  add(
    profile.household === "children" ||
      profile.household === "multigenerational",
    "school-routine",
    "An agreed pickup point makes the plan easier to use with children.",
    "बच्चों के साथ पहले से तय पिकअप स्थान से योजना अपनाना आसान होता है।",
  );
  add(
    profile.lifestyle === "outdoor",
    "work-shift",
    "Work commitments can limit rescheduling. Bring the timing or break plan to the shift coordinator.",
    "काम की ज़रूरतें समय बदलने को सीमित कर सकती हैं। समय या विराम की योजना पाली प्रभारी से साझा करें।",
  );
  add(
    profile.exhaust === false,
    "no-exhaust",
    "Your profile has no kitchen exhaust. Prioritize reducing smoke at its source and keep required ventilation clear.",
    "आपकी रसोई में एग्जॉस्ट नहीं है। पहले स्रोत पर धुआँ घटाएँ और ज़रूरी हवादारी खुली रखें।",
  );
  add(
    profile.purifier === true,
    "existing-filter",
    "You already have a purifier. Check its room-size rating and filter condition.",
    "आपके पास प्यूरीफायर है। उसकी कमरे की क्षमता और फ़िल्टर की हालत देखें।",
  );
  add(
    quality === "stale" || quality === "unavailable",
    "missing-current",
    "A planning decision that depends on today’s conditions needs a fresh local advisory.",
    "आज की स्थिति पर निर्भर निर्णय से पहले ताज़ा स्थानीय परामर्श देखें।",
  );
  add(
    scenario.data.emissionsComparison === "lower operating emissions",
    "lower-emissions",
    "Your entered alternative has lower estimated operating emissions. Consider whether its timing and outdoor leg fit your day.",
    "आपके दिए विकल्प का अनुमानित परिचालन उत्सर्जन कम है। जाँचें कि समय और बाहरी हिस्सा आपकी दिनचर्या में संभव हैं।",
  );
  add(
    scenario.data.emissionsComparison === "higher operating emissions",
    "higher-emissions",
    "Your entered alternative has higher estimated operating emissions. Review distance and shared occupancy before switching.",
    "आपके दिए विकल्प का अनुमानित परिचालन उत्सर्जन अधिक है। बदलने से पहले दूरी और सवारियाँ जाँचें।",
  );
  add(
    String(scenario.data.plannerDecisions ?? "").includes("indoors"),
    "indoor-backup",
    "Your planner includes an indoor substitution. Agree on a suitable space before the activity starts.",
    "आपकी दिनचर्या में अंदर की गतिविधि का विकल्प है। शुरू करने से पहले उपयुक्त जगह तय करें।",
  );
  add(
    scenario.data.kind === "impact",
    "recorded-actions",
    "Your tracker summarizes completed actions. A future commitment belongs in the plan until it is completed.",
    "आपका ट्रैकर पूरे किए कामों को गिनता है। भविष्य का काम पूरा होने तक योजना में रखें।",
  );
  add(
    scenario.data.kind === "community",
    "community-lead",
    "Assign one coordinator to confirm responsibilities and collect anonymous totals.",
    "ज़िम्मेदारियाँ तय करने और बिना नाम के कुल गिनने के लिए एक समन्वयक रखें।",
  );
  return result;
}
export function buildContext(req: AssistantRequest, env: Environment | null) {
  const air = describeAir(env, req.lang, req.question);
  const safeHistory = req.history.filter(
    (h) => !hasUrgentSymptoms(h.text) && !asksForTreatment(h.text),
  );
  const topics: Topic[] = [
    ...(req.focus ? [intentMap[req.focus.kind]] : []),
    ...topicsFor(req.question),
  ];
  if (!topics.length || topics.every((t) => t === "general")) {
    const last = safeHistory.filter((h) => h.role === "user").at(-1);
    if (last) topics.unshift(...topicsFor(last.text));
  }
  if (!topics.length) topics.push("general");
  // "When can I air out the kitchen?" has a more specific intent than general indoor air.
  if (topics.includes("ventilation") && !req.focus)
    topics.unshift("ventilation");
  const guide = availableGuidance(
    [...new Set(topics)],
    req.profile,
    req.location.country,
  );
  const preferences = coarseProfile(req.profile);
  const constraints = [
    profileNames[String(preferences.household)]?.[req.lang],
    profileNames[String(preferences.lifestyle)]?.[req.lang],
    budgets[preferences.budget as keyof typeof budgets]?.[req.lang],
  ].filter((v): v is string => Boolean(v));
  if (preferences.transit === false)
    constraints.push(
      req.lang === "hi" ? "सार्वजनिक परिवहन उपलब्ध नहीं" : "No transit access",
    );
  const scenario = scenarioFor(req.focus, req.lang);
  const providerInput: ProviderInput = {
    language: req.lang,
    question: redactText(req.question),
    recent: safeHistory
      .slice(-4)
      .map((h) => ({ role: h.role, text: redactText(h.text).slice(0, 240) })),
    city: placeForProvider(req.location.name),
    country: placeForProvider(req.location.country),
    environment: {
      quality: air.quality,
      currentUsAqi: env?.aqi ?? null,
      category: air.category,
      relativeForecast: air.relativeForecast,
    },
    preferences,
    scenario: scenario.data,
    adaptations: trueAdaptations(req, scenario, air.quality),
    guidance: guide.map((g) => ({
      id: g.id,
      source: g.source,
      action: g.title[req.lang],
      evidence: evidenceFor(g, req.lang),
    })),
    ...(topics.includes("community") ? { week: weekCatalog } : {}),
  };
  return { air, guide, providerInput, constraints, scenario, topics };
}
