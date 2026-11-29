"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  CalendarClock,
  Footprints,
  House,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Send,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { useAerova } from "@/app-state";
import { AnswerCard } from "@/assistant/AnswerCard";
import { useAssistantRequest } from "@/assistant/client";
import type { AssistantResult } from "@/assistant/schema";
import { bi } from "@/knowledge/base";
import "@/assistant/assistant.css";

const prompts = [
  {
    icon: Footprints,
    title: bi("A morning walk", "सुबह की सैर"),
    question: bi(
      "Is this a good time for a morning walk, or should I change my plans?",
      "क्या अभी सुबह की सैर पर जाऊँ या योजना बदलूँ?",
    ),
  },
  {
    icon: House,
    title: bi("Cleaner indoor air", "घर की हवा सुधारें"),
    question: bi(
      "How can I improve the air in my home without buying a purifier?",
      "प्यूरीफायर खरीदे बिना घर की हवा कैसे सुधारूँ?",
    ),
  },
  {
    icon: CalendarClock,
    title: bi("A family routine", "परिवार की दिनचर्या"),
    question: bi(
      "Help plan a pollution-aware school day and commute for my family.",
      "मेरे परिवार के लिए प्रदूषण को ध्यान में रखकर स्कूल और यात्रा की दिनचर्या बनाएँ।",
    ),
  },
  {
    icon: Users,
    title: bi("A community plan", "समुदाय की योजना"),
    question: bi(
      "What can our apartment community do about winter smog this week?",
      "इस हफ़्ते हमारी सोसाइटी सर्दियों के स्मॉग के बारे में क्या कर सकती है?",
    ),
  },
];
interface Turn {
  question: string;
  result: AssistantResult;
}
export default function Assistant() {
  const { lang, location, mode } = useAerova();
  return <Conversation key={JSON.stringify([lang, location, mode])} />;
}
function Conversation() {
  const { lang, location, mode } = useAerova(),
    hi = lang === "hi";
  const { send, busy, error, cancel } = useAssistantRequest();
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const field = useRef<HTMLTextAreaElement>(null);
  const stream = useRef<HTMLDivElement>(null);
  const chatVersion = useRef(0);
  useEffect(() => {
    if (stream.current) stream.current.scrollTop = stream.current.scrollHeight;
  }, [turns, pending]);
  async function ask(text: string) {
    const value = text.trim();
    if (value.length < 2 || value.length > 1000 || busy) return;
    field.current?.focus();
    setPending(value);
    setQuestion("");
    const history = turns.slice(-2).flatMap((t) => [
      { role: "user" as const, text: t.question.slice(0, 480) },
      {
        role: "assistant" as const,
        text: t.result.answer.summary.slice(0, 480),
      },
    ]);
    const version = chatVersion.current;
    const result = await send(value, history);
    if (version !== chatVersion.current) return;
    if (result)
      setTurns((prev) => [...prev, { question: value, result }].slice(-12));
    else setQuestion(value);
    setPending("");
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    void ask(question);
  }
  return (
    <div className="page-body aero-feature">
      <header className="page-intro">
        <div>
          <span className="eyebrow">
            {hi ? "व्यक्तिगत मार्गदर्शन" : "PERSONAL GUIDANCE"}
          </span>
          <h1>{hi ? "AI सहायक" : "AI Assistant"}</h1>
          <p>
            {hi
              ? "अपने शहर की हवा के अनुसार रोज़मर्रा के फैसलों पर सलाह लें।"
              : "Ask how the air in your city affects a decision you need to make today."}
          </p>
        </div>
      </header>
      <section className="panel aero-chat">
        <div className="aero-chat-bar">
          <span className="aero-chat-name">
            <span className="aero-chat-icon">
              <Sparkles size={18} />
            </span>
            <strong>{hi ? "एरोवा सहायक" : "Aerova Assistant"}</strong>
          </span>
          {turns.length > 0 || pending ? (
            <button
              type="button"
              className="aero-clear"
              onClick={() => {
                chatVersion.current++;
                cancel();
                setQuestion("");
                setPending("");
                setTurns([]);
                field.current?.focus();
              }}
            >
              <Trash2 size={14} />
              {hi ? "बातचीत मिटाएँ" : "Clear chat"}
            </button>
          ) : (
            <span className="aero-location">
              <MapPin size={14} />
              {location.name}
            </span>
          )}
        </div>
        {!turns.length && !pending && (
          <div className="aero-welcome">
            <MessageCircle className="aero-welcome-icon" size={30} />
            <h2>
              {hi
                ? "आज आप क्या तय कर रहे हैं?"
                : "What are you planning today?"}
            </h2>
            <p>
              {hi
                ? "अपना प्रश्न लिखें या नीचे से शुरू करें।"
                : "Write your question or start with one below."}
            </p>
            <div className="aero-questions">
              {prompts.map((p) => (
                <button
                  type="button"
                  key={p.title.en}
                  onClick={() => void ask(p.question[lang])}
                >
                  <p.icon size={20} />
                  <span>{p.title[lang]}</span>
                  <ArrowUpRight size={15} />
                </button>
              ))}
            </div>
          </div>
        )}
        <div
          ref={stream}
          aria-live="polite"
          aria-relevant="additions text"
          className="aero-conversation"
        >
          {turns.map((turn, index) => (
            <div className="aero-turn" key={index}>
              <p className="aero-user">
                <strong>{hi ? "आप" : "You"}</strong>
                {turn.question}
              </p>
              <AnswerCard result={turn.result} lang={lang} includeWeek />
            </div>
          ))}
          {pending && (
            <div className="aero-turn">
              <p className="aero-user">
                <strong>{hi ? "आप" : "You"}</strong>
                {pending}
              </p>
              <p className="aero-thinking">
                <LoaderCircle className="aero-spin" size={16} />
                {hi
                  ? "स्रोत और स्थानीय स्थिति देख रहे हैं…"
                  : "Checking guidance and local conditions…"}
              </p>
            </div>
          )}
        </div>
        <form className="aero-composer" onSubmit={submit}>
          <label htmlFor="assistant-question">
            {hi ? "आपका प्रश्न" : "Your question"}
          </label>
          <textarea
            id="assistant-question"
            ref={field}
            placeholder={
              hi
                ? "जैसे, स्कूल की यात्रा के लिए क्या बदलें?"
                : "For example, should we change the school run?"
            }
            value={question}
            maxLength={1000}
            rows={2}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <div className="aero-send-row">
            <small>
              {mode === "demo"
                ? hi
                  ? "डेमो हवा का उपयोग"
                  : "Using demo air data"
                : hi
                  ? "चुनी जगह की हवा"
                  : "Using your selected location"}
            </small>
            <button
              className="button"
              disabled={busy || question.trim().length < 2}
              type="submit"
            >
              <Send size={15} />
              {hi ? "भेजें" : "Send question"}
            </button>
          </div>
        </form>
        {error && (
          <p className="callout" role="alert">
            {error}
          </p>
        )}
        <p className="aero-privacy">
          {hi
            ? "प्रश्न, हाल की बातचीत, शहर और सामान्य प्राथमिकताएँ कॉन्फ़िगर की गई AI सेवा को भेजी जा सकती हैं। निजी संपर्क या चिकित्सा विवरण साझा न करें। बातचीत केवल इस दृश्य में रहती है।"
            : "Questions, recent context, city and broad preferences may be sent to the configured AI service. Keep personal contact and medical details private. Chat history lasts only in this view."}
        </p>
      </section>
    </div>
  );
}
