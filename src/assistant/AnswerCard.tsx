"use client";

import {
  BookOpen,
  ChevronDown,
  ExternalLink,
  HeartPulse,
  Sparkles,
} from "lucide-react";
import { references, type Lang } from "@/knowledge/base";
import { createCommunityWeek, initialCommunity } from "./community";
import type { AssistantResult, FallbackReason } from "./schema";
import "./assistant.css";

const reasons: Record<FallbackReason, [string, string]> = {
  unconfigured: [
    "Personalized AI is not configured. This answer uses the cited guidance.",
    "व्यक्तिगत AI कॉन्फ़िगर नहीं है। यह जवाब दिए गए स्रोतों के मार्गदर्शन पर आधारित है।",
  ],
  "provider-unavailable": [
    "The AI service is unavailable. Curated guidance is available now.",
    "AI सेवा उपलब्ध नहीं है। अभी स्रोत-आधारित मार्गदर्शन उपलब्ध है।",
  ],
  "unverified-output": [
    "The AI response did not pass evidence checks. Curated guidance is shown.",
    "AI उत्तर की पुष्टि नहीं हो सकी। स्रोत-आधारित मार्गदर्शन दिखाया गया है।",
  ],
  offline: [
    "The server could not be reached. This device is showing general guidance.",
    "सर्वर से संपर्क नहीं हुआ। इस उपकरण पर सामान्य मार्गदर्शन दिखाया जा रहा है।",
  ],
  medical: [
    "For personal medical advice, contact a qualified healthcare professional.",
    "व्यक्तिगत चिकित्सा सलाह के लिए योग्य स्वास्थ्यकर्मी से संपर्क करें।",
  ],
};
export function providerLabel(result: AssistantResult, lang: Lang) {
  if (result.origin === "urgent")
    return lang === "hi" ? "तुरंत सहायता" : "Urgent help";
  if (result.origin === "guidance")
    return lang === "hi" ? "स्रोत-आधारित मार्गदर्शन" : "Curated guidance";
  return (
    {
      gemini: "Gemini",
      lmstudio: lang === "hi" ? "स्थानीय मॉडल" : "Local model",
      ollama: "Ollama",
    }[result.origin] + (lang === "hi" ? " · AI योजना" : " · AI plan")
  );
}
export function AnswerCard({
  result,
  lang,
  compact = false,
  includeWeek = false,
}: {
  result: AssistantResult;
  lang: Lang;
  compact?: boolean;
  includeWeek?: boolean;
}) {
  const { answer } = result,
    hi = lang === "hi";
  const urgent = result.origin === "urgent";
  const SpecialIcon = urgent
    ? HeartPulse
    : result.origin === "guidance"
      ? BookOpen
      : Sparkles;
  const weeks =
    answer.week && includeWeek
      ? createCommunityWeek(initialCommunity, lang, answer.week)
      : null;
  return (
    <article
      className={"aero-answer" + (urgent ? " aero-urgent" : "")}
      aria-label={providerLabel(result, lang)}
    >
      <div className="aero-answer-head">
        <SpecialIcon size={16} aria-hidden="true" />
        <strong>{providerLabel(result, lang)}</strong>
      </div>
      <p className="aero-answer-summary" role={urgent ? "alert" : undefined}>
        {answer.summary}
      </p>
      {answer.environmentalContext && (
        <p className="aero-context">{answer.environmentalContext}</p>
      )}
      {result.reason && result.reason !== "medical" && (
        <p className="aero-origin-note">{reasons[result.reason][hi ? 1 : 0]}</p>
      )}
      {answer.actions.length > 0 && (
        <ol className="aero-actions">
          {answer.actions.map((a) => (
            <li key={a.id}>
              <strong>{a.title}</strong>
              <p>{a.reason}</p>
              {a.note && <p className="aero-personal">{a.note}</p>}
            </li>
          ))}
        </ol>
      )}
      {answer.healthConsiderations && (
        <p className="aero-health">
          <HeartPulse size={17} aria-hidden="true" />
          {answer.healthConsiderations}
        </p>
      )}
      {answer.actions.length > 0 && (
        <details className="aero-details" open={compact ? undefined : true}>
          <summary>
            {hi ? "विकल्प और मान्यताएँ" : "Alternatives and assumptions"}
            <ChevronDown size={15} aria-hidden="true" />
          </summary>
          <dl>
            {answer.userConstraints.length > 0 && (
              <>
                <dt>{hi ? "आपकी प्राथमिकताएँ" : "Your preferences"}</dt>
                <dd>{answer.userConstraints.join(" · ")}</dd>
              </>
            )}
            {answer.cost && (
              <>
                <dt>{hi ? "लागत" : "Cost"}</dt>
                <dd>{answer.cost}</dd>
              </>
            )}
            {answer.environmentalImpact && (
              <>
                <dt>{hi ? "संभावित असर" : "Likely impact"}</dt>
                <dd>{answer.environmentalImpact}</dd>
              </>
            )}
            {answer.alternatives.length > 0 && (
              <>
                <dt>{hi ? "अन्य विकल्प" : "Other options"}</dt>
                <dd>{answer.alternatives.join(" ")}</dd>
              </>
            )}
            {answer.limitations.length > 0 && (
              <>
                <dt>{hi ? "सीमाएँ" : "Limits"}</dt>
                <dd>{answer.limitations.join(" ")}</dd>
              </>
            )}
          </dl>
        </details>
      )}
      {weeks && (
        <details className="aero-details">
          <summary>
            {hi ? "सात दिन की योजना" : "Seven-day plan"}
            <ChevronDown size={15} />
          </summary>
          <ol>
            {weeks.map((day) => (
              <li key={day.id}>
                <strong>{day.title}</strong> · {day.owner}
                <p>{day.activity}</p>
              </li>
            ))}
          </ol>
        </details>
      )}
      {answer.sources.length > 0 && (
        <div className="aero-sources">
          <span>{hi ? "स्रोत" : "Sources"}</span>
          {answer.sources.map((s) => {
            const ref = Object.hasOwn(references, s.id)
              ? references[s.id]
              : null;
            return ref ? (
              <a
                key={s.id}
                href={ref.url}
                target="_blank"
                rel="noreferrer"
                title={ref.title[lang]}
              >
                {ref.organization}
                <ExternalLink size={11} aria-hidden="true" />
              </a>
            ) : null;
          })}
        </div>
      )}
    </article>
  );
}
