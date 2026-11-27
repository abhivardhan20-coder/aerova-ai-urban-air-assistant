"use client";

import { useState } from "react";
import {
  CalendarDays,
  Check,
  ClipboardList,
  Copy,
  Download,
  Users,
} from "lucide-react";
import { useAerova } from "@/app-state";
import { AskAbout } from "@/assistant/AskAbout";
import {
  budgets,
  createCommunityWeek,
  formatCommunityPlan,
  groups,
  initialCommunity,
  priorities,
  projectCarpool,
  projectionAssumption,
  type CommunityInputs,
  type WeekAssignment,
} from "@/assistant/community";
import { providerLabel } from "@/assistant/AnswerCard";
import { references, type Bilingual } from "@/knowledge/base";
import "@/assistant/assistant.css";

function download(text: string, lang: string) {
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", text], { type: "text/plain;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `aerova-community-${lang}.txt`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function Community() {
  const { lang, location, mode } = useAerova();
  return <CommunityPlan key={JSON.stringify([lang, location, mode])} />;
}
function CommunityPlan() {
  const { lang, location, env, mode } = useAerova(),
    hi = lang === "hi";
  const [inputs, setInputs] = useState<CommunityInputs>(initialCommunity);
  const [assigned, setAssigned] = useState<WeekAssignment[]>();
  const [origin, setOrigin] = useState("");
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState("");
  const projection = projectCarpool(inputs);
  const days = createCommunityWeek(inputs, lang, assigned);
  function edit<K extends keyof CommunityInputs>(
    key: K,
    value: CommunityInputs[K],
  ) {
    setInputs((current) => ({ ...current, [key]: value }));
    setAssigned(undefined);
    setOrigin("");
    setNotice("");
    setChecked(new Set());
  }
  const text = hi
    ? "सात दिन की सामुदायिक स्मॉग योजना बनाइए। हमारे समूह, प्राथमिकता और बजट के अनुसार दिन और ज़िम्मेदार दल तय कीजिए।"
    : "Design a seven-day community smog response plan. Prioritize activities and assign teams for our group, campaign and budget.";
  const briefing = !(env?.aqi != null)
    ? hi
      ? "स्थानीय हवा का अनुमान अभी उपलब्ध नहीं है। स्थानीय परामर्श देखें।"
      : "The local air estimate is unavailable. Check a local advisory."
    : `${location.name} · ${mode === "demo" ? (hi ? "डेमो उदाहरण" : "Demo sample") : env.stale ? (hi ? "पुराना कैश अनुमान" : "Older cached estimate") : hi ? "बाहरी मॉडल अनुमान" : "Outdoor model estimate"} · US AQI ${Math.round(env.aqi)} · ${new Intl.DateTimeFormat(hi ? "hi-IN" : "en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: env.timezone }).format(new Date(env.updatedAt))} (${env.timezone})`;
  const planText = () =>
    formatCommunityPlan(inputs, days, lang, checked, location.name, briefing);
  async function copy() {
    try {
      await navigator.clipboard.writeText(planText());
      setNotice(
        hi ? "साझा करने की योजना कॉपी हुई।" : "Plan copied for sharing.",
      );
    } catch {
      download(planText(), lang);
      setNotice(
        hi
          ? "कॉपी उपलब्ध नहीं थी। योजना फ़ाइल डाउनलोड हुई।"
          : "Clipboard unavailable. The plan was downloaded as a file.",
      );
    }
  }
  function select<K extends "group" | "focus" | "budget">(
    key: K,
    label: string,
    choices: Record<string, Bilingual>,
  ) {
    return (
      <label className="field">
        {label}
        <select
          value={inputs[key]}
          onChange={(e) => edit(key, e.target.value as CommunityInputs[K])}
        >
          {Object.entries(choices).map(([code, label]) => (
            <option key={code} value={code}>
              {label[lang]}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function numeric(
    key: "members" | "drivers" | "occupancy" | "distance" | "days",
    label: string,
    min: number,
    max: number,
    step = 1,
  ) {
    return (
      <label className="field">
        {label}
        <input
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={Number.isNaN(inputs[key]) ? "" : inputs[key]}
          onChange={(e) => edit(key, e.target.valueAsNumber)}
        />
      </label>
    );
  }
  return (
    <div className="page-body aero-feature">
      <header className="page-intro">
        <div>
          <span className="eyebrow">{hi ? "स्थानीय पहल" : "LOCAL ACTION"}</span>
          <h1>{hi ? "सामुदायिक पहल" : "Community"}</h1>
          <p>
            {hi
              ? "सात दिनों के काम बाँटें, साझा यात्रा का अनुमान लगाएँ और अपने समूह को योजना दें।"
              : "Build a seven-day smog response, estimate shared travel and give your group a checklist."}
          </p>
        </div>
      </header>
      <div className="aero-community-grid">
        <section className="panel stack">
          <h2 className="panel-title">
            <Users size={20} />
            {hi ? "आपका समूह" : "Your group"}
          </h2>
          <div className="form-grid">
            {select("group", hi ? "समूह का प्रकार" : "Group type", groups)}
            {numeric(
              "members",
              hi
                ? "समूह की इकाइयाँ (घर या सदस्य)"
                : "Group size (households or people)",
              1,
              10000,
            )}
            {select(
              "focus",
              hi ? "अभियान की प्राथमिकता" : "Campaign priority",
              priorities,
            )}
            {select("budget", hi ? "उपलब्ध बजट" : "Available budget", budgets)}
          </div>
        </section>
        <section className="panel aero-brief">
          <span className="eyebrow">
            {hi ? "साझा करने योग्य जानकारी" : "SHAREABLE BRIEFING"}
          </span>
          <h2>{location.name}</h2>
          <p>{briefing}</p>
          <p className="muted">
            {hi
              ? "सभी प्रतिभागियों को योजना और ताज़ा स्थानीय परामर्श साथ भेजें।"
              : "Share the plan with the current local advisory so participants can adjust before leaving."}
          </p>
        </section>
      </div>
      <section className="panel stack">
        <h2 className="panel-title">
          <ClipboardList size={20} />
          {hi ? "साझा यात्रा का साप्ताहिक अनुमान" : "Weekly carpool projection"}
        </h2>
        <p className="muted">
          {hi
            ? "सिर्फ़ उन लोगों को गिनें जो अभी अकेले गाड़ी चलाते हैं और एक ही रास्ता साझा कर सकते हैं।"
            : "Count motorists who currently drive alone and could share the same round trip."}
        </p>
        <div className="form-grid aero-projection-fields">
          {numeric(
            "drivers",
            hi ? "भाग लेने वाले चालक" : "Participating drivers",
            0,
            Math.max(0, inputs.members),
          )}
          {numeric(
            "occupancy",
            hi ? "प्रति साझा वाहन लोग" : "People per pooled car",
            2,
            8,
          )}
          {numeric(
            "distance",
            hi ? "एक तरफ़ की दूरी (किमी)" : "One-way distance (km)",
            0.1,
            300,
            0.1,
          )}
          {numeric(
            "days",
            hi ? "हर हफ़्ते यात्रा के दिन" : "Travel days per week",
            1,
            7,
          )}
        </div>
        {projection ? (
          <div className="aero-projection" aria-live="polite">
            <div>
              <strong>{projection.cars}</strong>
              <span>{hi ? "साझा वाहन चाहिए" : "pooled cars needed"}</span>
            </div>
            <div>
              <strong>{projection.tripsAvoided}</strong>
              <span>
                {hi
                  ? "एकतरफ़ा वाहन यात्राएँ टल सकती हैं"
                  : "one-way car journeys avoided"}
              </span>
            </div>
            <div>
              <strong>
                {new Intl.NumberFormat(lang).format(projection.kmAvoided)}
              </strong>
              <span>
                {hi
                  ? "वाहन-किमी प्रति सप्ताह टल सकते हैं"
                  : "vehicle-km avoided per week"}
              </span>
            </div>
          </div>
        ) : (
          <p className="callout" role="alert">
            {hi
              ? "सीमाओं के भीतर संख्या दें। भाग लेने वाले चालक समूह से अधिक नहीं हो सकते।"
              : "Check the ranges above. Participating drivers cannot exceed the group size."}
          </p>
        )}
        <p className="aero-privacy">{projectionAssumption[lang]}</p>
      </section>
      {projection && (
        <AskAbout
          kind="community"
          prompt={text}
          facts={{ ...inputs }}
          onResult={(r) => {
            if (r.answer.week) {
              setAssigned(r.answer.week);
              setOrigin(providerLabel(r, lang));
              setChecked(new Set());
            }
          }}
        />
      )}
      <section className="panel stack">
        <div className="aero-ask-row">
          <div>
            <span className="eyebrow">
              {origin || (hi ? "स्रोत-आधारित योजना" : "SOURCE-GUIDED PLAN")}
            </span>
            <h2 className="panel-title">
              <CalendarDays size={20} />
              {hi ? "सात दिन की कार्यसूची" : "Seven-day action checklist"}
            </h2>
          </div>
          <span className="pill">
            {checked.size} / 7 {hi ? "पूरे" : "complete"}
          </span>
        </div>
        <ol className="aero-week">
          {days.map((day) => (
            <li key={day.id}>
              <label className="aero-day-title">
                <input
                  type="checkbox"
                  checked={checked.has(day.id)}
                  onChange={(e) =>
                    setChecked((prev) => {
                      const next = new Set(prev);
                      if (e.target.checked) next.add(day.id);
                      else next.delete(day.id);
                      return next;
                    })
                  }
                />
                <span>
                  <small>
                    {hi ? "दिन" : "Day"} {day.day}
                  </small>
                  <strong>{day.title}</strong>
                </span>
              </label>
              <p>{day.activity}</p>
              <dl className="aero-day-meta">
                <div>
                  <dt>{hi ? "ज़िम्मेदार" : "Owner"}</dt>
                  <dd>{day.owner}</dd>
                </div>
                <div>
                  <dt>{hi ? "साधन" : "Resources"}</dt>
                  <dd>{day.resources}</dd>
                </div>
                <div>
                  <dt>{hi ? "लागत" : "Cost"}</dt>
                  <dd>{day.cost}</dd>
                </div>
              </dl>
              <p className="aero-benefit">
                {day.benefit}{" "}
                <a
                  href={references[day.source].url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {references[day.source].organization}
                </a>
              </p>
            </li>
          ))}
        </ol>
        <div className="aero-share">
          <button
            disabled={!projection}
            className="button"
            onClick={() => {
              download(planText(), lang);
              setNotice(
                hi ? "कार्यसूची डाउनलोड हुई।" : "Checklist downloaded.",
              );
            }}
          >
            <Download size={16} />
            {hi ? "कार्यसूची डाउनलोड करें" : "Download checklist"}
          </button>
          <button
            disabled={!projection}
            className="button secondary"
            onClick={() => void copy()}
          >
            <Copy size={16} />
            {hi ? "योजना कॉपी करें" : "Copy briefing and plan"}
          </button>
        </div>
        {notice && (
          <p role="status" className="aero-thinking">
            <Check size={15} />
            {notice}
          </p>
        )}
      </section>
    </div>
  );
}
