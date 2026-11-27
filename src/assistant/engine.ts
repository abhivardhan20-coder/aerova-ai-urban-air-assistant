import type { Environment, Location, DataMode } from "@/environment/types";
import {
  bi,
  references,
  sourceView,
  type Lang,
  type SourceId,
} from "@/knowledge/base";
import { costs, evidenceFor } from "@/knowledge/guidance";
import { defaultWeek, priorities } from "./community";
import { buildContext } from "./context";
import type { AIProvider, ModelPlan } from "./provider-types";
import {
  asksForTreatment,
  emergencyMessage,
  hasUrgentSymptoms,
} from "./safety";
import type {
  Answer,
  AssistantRequest,
  AssistantResult,
  FallbackReason,
} from "./schema";
import { verifyPlan } from "./validation";

export { buildContext };
const clinicalLimit = bi(
  "For personal symptoms or treatment questions, contact a qualified clinician.",
  "व्यक्तिगत लक्षणों या इलाज के लिए योग्य स्वास्थ्यकर्मी से संपर्क करें।",
);
export function safetyAnswer(lang: Lang, urgent: boolean): AssistantResult {
  const hi = lang === "hi";
  const message = urgent ? emergencyMessage(lang) : clinicalLimit[lang];
  const ref: SourceId = "nhs-urgent";
  return {
    origin: urgent ? "urgent" : "guidance",
    ...(!urgent ? { reason: "medical" as const } : {}),
    answer: {
      summary: message,
      environmentalContext: "",
      userConstraints: [],
      actions: [],
      healthConsiderations: urgent
        ? ""
        : hi
          ? "सीने में दर्द या साँस लेने में गंभीर कठिनाई हो तो अभी आपात सहायता लें।"
          : "Seek emergency help now for chest pain or severe breathing difficulty.",
      environmentalImpact: "",
      cost: "",
      alternatives: [],
      limitations: [],
      sources: [sourceView(ref, lang)],
      quality: "unavailable",
    },
  };
}
function compose(
  req: AssistantRequest,
  ctx: ReturnType<typeof buildContext>,
  plan?: ModelPlan,
): Answer {
  const { air, guide, constraints, providerInput } = ctx;
  const lang = req.lang,
    hi = lang === "hi";
  const chosen = plan
    ? plan.actions.map((a) => ({
        guide: guide.find((g) => g.id === a.id)!,
        note: a.note,
        adaptation: providerInput.adaptations.find((r) => r.id === a.adaptation)
          ?.text,
      }))
    : guide
        .slice(0, 3)
        .map((g) => ({ guide: g, note: "", adaptation: undefined }));
  const lead = chosen[0].guide;
  const actions = chosen.map(({ guide: g, note, adaptation }) => ({
    id: g.id,
    title: g.title[lang],
    reason: [evidenceFor(g, lang), adaptation].filter(Boolean).join(" "),
    note,
    source: g.source,
    cost: costs[g.cost][lang],
  }));
  const sources = new Set<SourceId>(chosen.map(({ guide: g }) => g.source));
  if (ctx.scenario.source) sources.add(ctx.scenario.source);
  if (air.quality !== "unavailable") sources.add("cams-air");
  const limitations = [references[lead.source].limitation[lang]];
  if (air.relativeForecast)
    limitations.push(
      hi
        ? "पूर्वानुमान बदल सकता है। अपेक्षाकृत कम AQI को बाहर रहने की सुरक्षा की गारंटी न मानें।"
        : "Forecasts can change. A relatively lower forecast hour can still have unhealthy air.",
    );
  if (req.focus && ["travel", "impact", "community"].includes(req.focus.kind))
    limitations.push(
      hi
        ? "संख्यात्मक प्रक्षेपण नीचे दिए गए साधन और आपकी मान्यताओं से आता है। उससे स्थानीय AQI या व्यक्तिगत स्वास्थ्य में बदलाव नहीं निकाला जा सकता।"
        : "Use the calculator’s displayed assumptions for its numerical projection. It cannot predict a change in local AQI or personal health.",
    );
  let health = hi
    ? "लक्षण या असुविधा होने पर गतिविधि रोकें और स्थानीय स्वास्थ्य परामर्श लें।"
    : "Stop the activity if you feel unwell and seek local health advice.";
  const affected =
    req.profile.sensitive ||
    ["elders", "children", "multigenerational"].includes(
      req.profile.household ?? "",
    );
  const fresh = air.quality === "modelled" || air.quality === "sample";
  const index = providerInput.environment.currentUsAqi;
  if (fresh && index != null && (index > 150 || (affected && index > 100))) {
    health = hi
      ? "इस श्रेणी में कठिन बाहरी गतिविधि घटाएँ और साफ़ अंदरूनी जगह का विकल्प रखें। बच्चों, बुज़ुर्गों और संवेदनशील लोगों के लिए स्थानीय सलाह देखें।"
      : "At this US AQI category, reduce strenuous outdoor activity and keep a cleaner indoor option. Check local guidance for children, older adults and anyone sensitive to pollution.";
    sources.add("airnow-aqi");
  }
  let leadSummary =
    lead.id === "inversion"
      ? references[lead.source].guidance[lang]
      : lead.impact[lang];
  if (
    ctx.topics.includes("exercise") &&
    fresh &&
    index != null &&
    (index > 150 || (affected && index > 100))
  ) {
    leadSummary = hi
      ? "इस अनुमान के अनुसार कठिन बाहरी व्यायाम किसी साफ़ अंदरूनी जगह करें या टालें। ज़रूरी बाहर के कामों में अवधि और मेहनत घटाएँ।"
      : "With this air estimate, move strenuous exercise to a cleaner indoor space or postpone it. Keep necessary outdoor activity shorter and lighter.";
    sources.add("airnow-aqi");
  }
  const communityFocus = providerInput.scenario.focus;
  const preferred =
    typeof communityFocus === "string" &&
    Object.hasOwn(priorities, communityFocus)
      ? (communityFocus as keyof typeof priorities)
      : "awareness";
  return {
    summary: leadSummary,
    environmentalContext: air.text,
    userConstraints: constraints,
    actions,
    healthConsiderations: health,
    environmentalImpact:
      ctx.scenario.explanation ??
      (chosen
        .map(({ guide: g }) => g.impact[lang])
        .filter((text) => text !== leadSummary)
        .slice(0, 2)
        .join(" ") ||
        lead.impact[lang]),
    cost: [...new Set(actions.map((a) => a.cost))].join(" · "),
    alternatives: chosen.map(({ guide: g }) => g.alternative[lang]).slice(0, 2),
    limitations,
    sources: [...sources].map((id) => sourceView(id, lang)),
    quality: air.quality,
    ...(providerInput.week
      ? { week: plan?.week ?? defaultWeek(preferred) }
      : {}),
  };
}
export async function answerQuestion(
  req: AssistantRequest,
  environment: (location: Location, mode: DataMode) => Promise<Environment>,
  provider: AIProvider | null,
): Promise<AssistantResult> {
  if (hasUrgentSymptoms(req.question)) return safetyAnswer(req.lang, true);
  if (asksForTreatment(req.question)) return safetyAnswer(req.lang, false);
  let env: Environment | null = null;
  try {
    const found = await environment(req.location, req.mode);
    if (found?.mode === req.mode) env = found;
  } catch {
    /* Missing environment is a supported state. */
  }
  const context = buildContext(req, env);
  let reason: FallbackReason = "unconfigured";
  if (provider) {
    reason = "unverified-output";
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const output = await provider.generate(
          context.providerInput,
          attempt === 1,
        );
        const plan = verifyPlan(output, context.providerInput);
        if (plan)
          return { origin: provider.name, answer: compose(req, context, plan) };
      } catch {
        reason = "provider-unavailable";
        break;
      }
    }
  }
  return { origin: "guidance", reason, answer: compose(req, context) };
}
