"use client";
import { useState, type ReactNode } from "react";
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Compass,
  Globe2,
  House,
  LayoutGrid,
  MapPin,
  Menu,
  Moon,
  Settings2,
  ShieldPlus,
  Sparkles,
  Sun,
  TrainFront,
  UsersRound,
  Wind,
} from "lucide-react";
import { useAerova } from "@/app-state";
import { LocationPicker } from "./LocationPicker";
import { Modal } from "./Modal";

export const sections = [
  "assistant",
  "planner",
  "indoor",
  "family",
  "travel",
  "impact",
  "community",
  "settings",
] as const;
export type Section = "overview" | (typeof sections)[number];
const links = [
  { id: "overview", en: "Overview", hi: "अवलोकन", icon: LayoutGrid },
  { id: "assistant", en: "AI Assistant", hi: "एआई सहायक", icon: Sparkles },
  { id: "planner", en: "Daily Planner", hi: "दैनिक योजना", icon: CalendarDays },
  { id: "indoor", en: "Indoor Air", hi: "घर की हवा", icon: House },
  { id: "family", en: "Family Care", hi: "परिवार की देखभाल", icon: ShieldPlus },
  {
    id: "travel",
    en: "Sustainable Travel",
    hi: "टिकाऊ यात्रा",
    icon: TrainFront,
  },
  {
    id: "impact",
    en: "Impact Tracker",
    hi: "प्रभाव ट्रैकर",
    icon: ChartNoAxesCombined,
  },
  { id: "community", en: "Community", hi: "समुदाय", icon: UsersRound },
  { id: "settings", en: "Settings", hi: "सेटिंग्स", icon: Settings2 },
] as const;
export function Brand() {
  return (
    <a className="brand" href="/" aria-label="Aerova AI">
      <svg aria-hidden="true" viewBox="0 0 37 38" fill="none">
        <path
          d="M3 19C12 19 10.5 5 29 5c-2 10-8 15-18 16M6 26c10 1 13-9 27-10-3 10-11 17-23 16"
          stroke="currentColor"
          strokeWidth="2.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M5 31c6-7 12-12 20-19"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <span>
        Aerova <b>AI</b>
      </span>
    </a>
  );
}
function Rail({ section }: { section: Section }) {
  const { lang } = useAerova(),
    hi = lang === "hi";
  const entry = (item: (typeof links)[number]) => (
    <a
      key={item.id}
      href={item.id === "overview" ? "/" : "/" + item.id}
      className={"nav-link" + (section === item.id ? " active" : "")}
      aria-current={section === item.id ? "page" : undefined}
    >
      <item.icon size={18} strokeWidth={1.65} />
      <span>{item[lang]}</span>
      {item.id === "assistant" && (
        <span className="ai-glyph" aria-hidden>
          ✧
        </span>
      )}
    </a>
  );
  return (
    <>
      <div className="rail-brand">
        <Brand />
        <p>
          {hi
            ? "समझदार हवा। स्वस्थ जीवन।"
            : "Intelligent air. Healthier lives."}
        </p>
      </div>
      <nav aria-label={hi ? "मुख्य नेविगेशन" : "Main navigation"}>
        <p className="nav-group">{hi ? "कार्यस्थल" : "Workspace"}</p>
        {links.slice(0, 3).map(entry)}
        <p className="nav-group second">
          {hi ? "घर और समुदाय" : "Household & community"}
        </p>
        {links.slice(3, 8).map(entry)}
      </nav>
      <div className="rail-bottom">
        {entry(links[8])}
        <div className="rail-source">
          <span className="rail-source-icon">
            <Wind size={17} />
          </span>
          <span>
            <strong>{hi ? "वायु डेटा" : "Air intelligence"}</strong>
            <small>Open-Meteo · CAMS</small>
          </span>
        </div>
      </div>
    </>
  );
}
export function Shell({
  section,
  children,
}: {
  section: Section;
  children: ReactNode;
}) {
  const { lang, setLang, theme, setTheme, mode, setMode, location } =
      useAerova(),
    hi = lang === "hi";
  const [which, setWhich] = useState<"location" | "menu" | "help" | null>(null);
  const name = links.find((l) => l.id === section)?.[lang];
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        {hi ? "मुख्य सामग्री पर जाएँ" : "Skip to content"}
      </a>
      <aside className="rail">
        <Rail section={section} />
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="icon-button mobile-menu"
              onClick={() => setWhich("menu")}
              aria-label={hi ? "नेविगेशन खोलें" : "Open navigation"}
            >
              <Menu size={21} />
            </button>
            <span className="crumb-root">
              <Compass size={16} />
              {hi ? "कार्यस्थल" : "Workspace"}
            </span>
            <ChevronRight className="crumb-arrow" size={13} />
            <strong>{name}</strong>
          </div>
          <div className="toolbar">
            <button
              className="place-control"
              onClick={() => setWhich("location")}
              aria-label={
                location.name + (hi ? ", स्थान चुनें" : ", choose location")
              }
            >
              <MapPin size={15} />
              <span>{location.name}</span>
              <ChevronDown size={13} />
            </button>
            <label className="lang-control">
              <Globe2 size={15} />
              <select
                value={lang}
                aria-label={hi ? "इंटरफ़ेस की भाषा" : "Interface language"}
                onChange={(e) => setLang(e.target.value === "hi" ? "hi" : "en")}
              >
                <option value="en">EN</option>
                <option value="hi">हि</option>
              </select>
            </label>
            <button
              className="icon-button theme-control"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              aria-label={
                theme === "light"
                  ? hi
                    ? "डार्क थीम चालू करें"
                    : "Switch to dark theme"
                  : hi
                    ? "लाइट थीम चालू करें"
                    : "Switch to light theme"
              }
            >
              {theme === "light" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>
        <main tabIndex={-1} id="main">
          {children}
        </main>
        <footer className="page-footer">
          <span>
            <Activity size={14} />
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Open-Meteo
            </a>{" "}
            /{" "}
            <a
              href="https://atmosphere.copernicus.eu/"
              target="_blank"
              rel="noreferrer"
            >
              CAMS
            </a>
          </span>
          <button onClick={() => setWhich("help")}>
            <CircleHelp size={14} />
            {hi ? "डेटा के बारे में" : "About the data"}
          </button>
        </footer>
      </div>
      {which === "location" && (
        <LocationPicker onClose={() => setWhich(null)} />
      )}
      {which === "menu" && (
        <Modal
          title={hi ? "नेविगेशन" : "Navigation"}
          drawer
          onClose={() => setWhich(null)}
        >
          <Rail section={section} />
        </Modal>
      )}
      {which === "help" && (
        <Modal
          title={hi ? "वायु डेटा के बारे में" : "About the air data"}
          onClose={() => setWhich(null)}
        >
          <div className="stack">
            <p>
              {hi
                ? "एरोवा Open-Meteo और Copernicus CAMS के बाहरी वायु मॉडल का उपयोग करता है। ये आपके घर के सेंसर के माप नहीं हैं। हर सूचकांक अमेरिकी AQI मानक पर है।"
                : "Aerova uses outdoor models from Open-Meteo and Copernicus CAMS. Each index uses the US AQI standard. Conditions at your street or inside your home can differ."}
            </p>
            <label className="field">
              {hi ? "डेटा मोड" : "Data mode"}
              <select
                value={mode}
                onChange={(e) =>
                  setMode(e.target.value === "live" ? "live" : "demo")
                }
              >
                <option value="demo">{hi ? "नमूना डेटा" : "Demo data"}</option>
                <option value="live">{hi ? "लाइव मॉडल" : "Live model"}</option>
              </select>
            </label>
            <p>
              {hi
                ? "नमूना मोड में उदाहरण के लिए तय किए गए आँकड़े दिखाए जाते हैं।"
                : "Demo mode shows a fixed winter-smog scenario. Switch to the live model for your location’s latest available estimate."}
            </p>
            <a
              className="text-link"
              href="https://open-meteo.com/en/docs/air-quality-api"
              target="_blank"
              rel="noreferrer"
            >
              Open-Meteo <ArrowUpRight size={14} />
            </a>
            <small>
              {hi
                ? "घंटे स्थानीय समय में दिखाए जाते हैं। गैस और कणों की सांद्रता µg/m³ में है।"
                : "Hours are displayed in the selected time zone. Particle and gas concentrations use µg/m³."}{" "}
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noreferrer"
              >
                CC BY 4.0
              </a>
            </small>
          </div>
        </Modal>
      )}
    </div>
  );
}
