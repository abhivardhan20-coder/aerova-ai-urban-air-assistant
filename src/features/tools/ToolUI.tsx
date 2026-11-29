"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  Check,
  ExternalLink,
  MapPin,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { useAerova, useStored } from "@/app-state";
import { isoDay } from "@/domain/planner";
import type { Language } from "@/domain/shared";
import "./tools.css";

export function useWords() {
  const { lang } = useAerova();
  return (en: string, hi: string) => (lang === "hi" ? hi : en);
}
export function numberText(value: number, lang: Language, digits = 1) {
  return new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    maximumFractionDigits: digits,
  }).format(value);
}
export function dateText(day: string, lang: Language) {
  return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-GB", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(day + "T12:00:00Z"));
}
export function ToolPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="page-body tool-page">
      <header className="page-intro">
        <div>
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>
      </header>
      {children}
    </div>
  );
}
export function ToolHeading({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <h2 className="panel-title tool-heading">
      <span className="tool-symbol">
        <Icon size={19} aria-hidden="true" />
      </span>
      {children}
    </h2>
  );
}
export function AirNote() {
  const { env, location, mode } = useAerova(),
    t = useWords();
  return (
    <div className="tool-airnote">
      <span>
        <MapPin size={15} aria-hidden="true" />
        {location.name}
      </span>
      <span>
        <Wind size={15} aria-hidden="true" />
        {mode === "demo"
          ? t("Demo conditions", "नमूना स्थिति")
          : env?.stale
            ? t("Older model estimate", "पुराना मॉडल अनुमान")
            : env
              ? t("Model estimate", "मॉडल अनुमान")
              : t("Current air unavailable", "वर्तमान वायु डेटा अनुपलब्ध")}
        {env?.aqi != null && " · " + Math.round(env.aqi) + " US AQI"}
      </span>
    </div>
  );
}
export function SourceLink({
  url,
  children,
}: {
  url: string;
  children: ReactNode;
}) {
  return (
    <a className="tool-source" href={url} target="_blank" rel="noreferrer">
      {children}
      <ExternalLink size={12} aria-hidden="true" />
    </a>
  );
}
export function downloadText(
  name: string,
  text: string,
  type = "text/plain;charset=utf-8",
) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function useNow(revision?: unknown) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const update = () => setNow(new Date());
    const firstTick = window.setTimeout(update, 0);
    const minuteTick = window.setInterval(update, 60_000);
    return () => {
      window.clearTimeout(firstTick);
      window.clearInterval(minuteTick);
    };
  }, [revision]);
  return now;
}
const emptyChecks: string[] = [];
function validChecks(v: unknown): v is string[] {
  return (
    Array.isArray(v) &&
    v.length <= 100 &&
    v.every((s) => typeof s === "string" && /^[a-zA-Z0-9_-]{1,90}$/.test(s))
  );
}
export function useDailyChecks(scope: string) {
  const { location } = useAerova(),
    now = useNow();
  const day = now ? isoDay(now, location.timezone) : "pending";
  const [checks, setChecks] = useStored(
    scope + "." + day,
    emptyChecks,
    validChecks,
  );
  return {
    checks,
    ready: !!now,
    mark: (key: string) =>
      setChecks((old) => (old.includes(key) ? old : [...old, key])),
  };
}
export function DoneButton({
  done,
  onClick,
  label,
  disabled = false,
}: {
  done: boolean;
  onClick: () => void;
  label: string;
  disabled?: boolean;
}) {
  const t = useWords();
  return (
    <button
      type="button"
      className={"tool-done" + (done ? " is-done" : "")}
      disabled={done || disabled}
      onClick={onClick}
    >
      <Check size={15} aria-hidden="true" />
      {done ? t("Recorded", "दर्ज किया गया") : label}
    </button>
  );
}
