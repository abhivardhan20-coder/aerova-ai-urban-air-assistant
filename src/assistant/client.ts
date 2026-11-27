"use client";

import { useEffect, useRef, useState } from "react";
import { useAerova } from "@/app-state";
import type { AssistantRequest, AssistantResult } from "./schema";
import { hasUrgentSymptoms, asksForTreatment } from "./safety";
import { answerQuestion, safetyAnswer } from "./engine";

export function useAssistantRequest() {
  const { location, mode, profile, lang } = useAerova();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  function cancel() {
    active.current?.abort();
    active.current = null;
    setBusy(false);
    setError("");
  }
  async function send(
    question: string,
    history: AssistantRequest["history"] = [],
    focus?: AssistantRequest["focus"],
  ): Promise<AssistantResult | null> {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setError("");
    setBusy(true);
    const request = { question, history, focus, location, mode, profile, lang };
    try {
      if (hasUrgentSymptoms(question) || asksForTreatment(question)) {
        return controller.signal.aborted
          ? null
          : safetyAnswer(lang, hasUrgentSymptoms(question));
      }
      let response: Response;
      try {
        response = await fetch("/api/assistant", {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify(request),
        });
      } catch (error) {
        if (controller.signal.aborted) return null;
        if (!(error instanceof TypeError)) throw error;
        const local = await answerQuestion(
          request,
          async () => {
            throw new Error("Offline");
          },
          null,
        );
        return controller.signal.aborted
          ? null
          : { ...local, reason: "offline" };
      }
      if (!response.ok) {
        if (response.status === 429)
          throw new Error(
            lang === "hi"
              ? "बहुत जल्दी कई प्रश्न भेजे गए हैं। एक मिनट बाद फिर कोशिश करें।"
              : "Several questions arrived close together. Try again in a minute.",
          );
        throw new Error(
          lang === "hi"
            ? "जवाब उपलब्ध नहीं हुआ। चुनी जगह और प्रश्न जाँचकर फिर कोशिश करें।"
            : "The answer could not be loaded. Check the question and location, then try again.",
        );
      }
      const result: AssistantResult = await response.json();
      if (
        !result?.answer ||
        !Array.isArray(result.answer.actions) ||
        !Array.isArray(result.answer.sources)
      )
        throw new Error();
      return controller.signal.aborted ? null : result;
    } catch (error) {
      if (!controller.signal.aborted)
        setError(
          error instanceof Error && error.message
            ? error.message
            : lang === "hi"
              ? "फिर कोशिश करें।"
              : "Please try again.",
        );
      return null;
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  return { send, busy, error, cancel };
}
