"use client";

import { useState } from "react";
import { LoaderCircle, Sparkles } from "lucide-react";
import { useAerova } from "@/app-state";
import { AnswerCard } from "./AnswerCard";
import { useAssistantRequest } from "./client";
import type { AssistantResult, FocusKind, ScenarioFacts } from "./schema";
import "./assistant.css";

interface AskProps {
  kind: FocusKind;
  prompt: string;
  facts?: ScenarioFacts;
  onResult?: (result: AssistantResult) => void;
}
export function AskAbout(props: AskProps) {
  const { lang, mode, location, profile } = useAerova();
  return (
    <AskPanel
      key={JSON.stringify([
        props.kind,
        props.prompt,
        props.facts,
        lang,
        mode,
        location,
        profile,
      ])}
      {...props}
    />
  );
}
function AskPanel({ kind, prompt, facts, onResult }: AskProps) {
  const { lang } = useAerova(),
    hi = lang === "hi";
  const [result, setResult] = useState<AssistantResult | null>(null);
  const { send, busy, error } = useAssistantRequest();
  const label =
    kind === "community"
      ? hi
        ? "AI से सप्ताह की योजना बनाएँ"
        : "Generate a weekly AI plan"
      : hi
        ? "AI से समझें"
        : "Explain with AI";
  async function explain() {
    const next = await send(prompt, [], { kind, facts });
    if (next) {
      setResult(next);
      onResult?.(next);
    }
  }
  return (
    <section className="panel aero-ask">
      <div className="aero-ask-row">
        <div>
          <span className="eyebrow">
            {hi ? "एरोवा सहायक" : "AEROVA ASSISTANT"}
          </span>
          <h3>
            {kind === "community"
              ? hi
                ? "अपने समूह के अनुसार योजना बनाएँ"
                : "Adapt the week to your group"
              : hi
                ? "अपने विकल्प समझें"
                : "Understand your options"}
          </h3>
        </div>
        <button
          className="button secondary"
          type="button"
          onClick={explain}
          disabled={busy}
        >
          {busy ? (
            <LoaderCircle size={16} className="aero-spin" />
          ) : (
            <Sparkles size={16} />
          )}
          {busy
            ? hi
              ? "बना रहा है…"
              : "Preparing…"
            : result
              ? hi
                ? "फिर से बनाएँ"
                : "Generate again"
              : label}
        </button>
      </div>
      <p className="aero-privacy">
        {hi
          ? "चुनी गई सेवा को प्रश्न और सामान्य प्राथमिकताएँ भेजी जा सकती हैं।"
          : "Your question and broad preferences may be sent to the configured AI service."}
      </p>
      {error && (
        <p role="alert" className="callout">
          {error}
        </p>
      )}
      {result && <AnswerCard result={result} lang={lang} compact />}
    </section>
  );
}
