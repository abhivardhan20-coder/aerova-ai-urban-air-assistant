"use client";
import { useMemo, useState } from "react";
import { preload } from "react-dom";
import {
  Activity,
  ArrowRightLeft,
  CalendarDays,
  CalendarRange,
  ChevronDown,
  ChevronRight,
  Clock3,
  CloudSun,
  Droplets,
  FlaskConical,
  House,
  Layers3,
  MapPin,
  RefreshCw,
  ScanLine,
  Sparkles,
  Thermometer,
  TrainFront,
  TriangleAlert,
  Wind,
} from "lucide-react";
import { useAerova } from "@/app-state";
import { outdoorAdvice, smogLevel } from "@/domain/family";
import { bi } from "@/domain/shared";
import { aqiDisplay } from "./aqi-display";
import { CityComparison } from "./CityComparison";
import Forecast from "./Forecast";

const pollutants = [
  ["pm25", "PM₂.₅", "Fine particles", "सूक्ष्म कण", "#85472f", "#f6e7de"],
  ["pm10", "PM₁₀", "Coarse particles", "मोटे कण", "#72501c", "#f5ecd9"],
  [
    "no2",
    "NO₂",
    "Nitrogen dioxide",
    "नाइट्रोजन डाइऑक्साइड",
    "#345c46",
    "#dfede0",
  ],
  ["o3", "O₃", "Ozone", "ओज़ोन", "#385d63", "#deecec"],
  ["so2", "SO₂", "Sulphur dioxide", "सल्फर डाइऑक्साइड", "#584c76", "#ebe7f2"],
  ["co", "CO", "Carbon monoxide", "कार्बन मोनोऑक्साइड", "#495b6b", "#e7edf0"],
] as const;
export default function Overview() {
  preload("/delhi-dawn.svg", { as: "image", fetchPriority: "high" });
  const {
      location,
      mode,
      setMode,
      lang,
      env,
      loading,
      error,
      refresh,
      profile,
    } = useAerova(),
    hi = lang === "hi";
  const [choosingComparison, setChoosingComparison] = useState(false);
  const localTime = (t: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(hi ? "hi-IN" : "en-IN", {
      ...opts,
      timeZone: env?.timezone ?? location.timezone,
    }).format(new Date(t));
  const date = env
    ? localTime(env.updatedAt, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : hi
      ? "स्थानीय वायु रिपोर्ट"
      : "Local air report";
  const aqi = env?.aqi ?? null;
  const category = aqiDisplay(aqi, lang);
  const level = smogLevel(env?.stale ? null : aqi);
  const pollutantNumber = useMemo(
    () =>
      new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", {
        maximumFractionDigits: 1,
      }),
    [lang],
  );
  const severe = level === "extreme" || level === "very";
  const family =
    profile.household === "children" ||
    profile.household === "multigenerational";
  const titles = {
    extreme: bi("Hazardous air today.", "आज हवा ख़तरनाक है।"),
    very: bi("Very unhealthy air today.", "आज हवा बहुत अस्वास्थ्यकर है।"),
    elevated: bi("Keep outdoor time light today.", "आज बाहर का समय सीमित रखें।"),
    general: bi("Plan your day around the air.", "अपनी दिनचर्या हवा के अनुसार चुनें।"),
  };
  const title = titles[severe || level === "elevated" ? level : "general"][lang];
  const advice = severe
    ? outdoorAdvice(aqi)[lang]
    : level === "elevated"
    ? family
      ? hi
        ? "बच्चों का सक्रिय खेल घर में रखें और स्कूल जाने से पहले पूर्वानुमान देखें।"
        : "Move active play indoors and check the forecast before the school run."
      : hi
        ? "लंबी या कठिन बाहरी गतिविधियाँ कम करें। निकलने से पहले घंटेवार पूर्वानुमान देखें।"
        : "Ease back on prolonged outdoor exertion and check the hourly outlook before heading out."
    : env?.stale || aqi === null
      ? hi
        ? "ताज़ा अनुमान उपलब्ध नहीं है। बाहरी योजनाओं के लिए स्थानीय परामर्श देखें।"
        : "A current estimate is unavailable. Check local advisories when planning outdoor activity."
      : hi
        ? "गतिविधियाँ चुनने से पहले पूर्वानुमान, यात्रा की ज़रूरत और घर की स्थिति देखें।"
        : "Check the forecast alongside your schedule, travel options and household needs.";
  return (
    <div className="overview page-body">
      <div className="overview-intro">
        <div>
          <div className="date-line">
            <CalendarDays size={14} />
            {date}
          </div>
          <h1>{hi ? "वायु गुणवत्ता अवलोकन" : "Air quality overview"}</h1>
          <p>
            {hi
              ? "आपके आस-पास की हवा और आज आपके घर के लिए उसके मायने।"
              : "The air around you and what it means for your household today."}
          </p>
        </div>
        <label className="mode-control">
          <span className={"mode-dot " + mode} />
          <select
            aria-label={hi ? "डेटा मोड" : "Data mode"}
            value={mode}
            onChange={(e) =>
              setMode(e.target.value === "live" ? "live" : "demo")
            }
          >
            <option value="demo">{hi ? "नमूना डेटा" : "Demo data"}</option>
            <option value="live">{hi ? "लाइव डेटा" : "Live data"}</option>
          </select>
          <ChevronDown size={13} />
        </label>
      </div>
      {error && (
        <div className="alertbar" role="alert">
          <TriangleAlert size={19} />
          <span>
            {hi ? "लाइव डेटा उपलब्ध नहीं है।" : "Live data is unavailable."}{" "}
            {env
              ? hi
                ? "अंतिम सहेजा गया मॉडल दिख रहा है।"
                : "Showing the last cached model."
              : hi
                ? "फिर प्रयास करें या नमूना डेटा देखें।"
                : "Retry or choose the demonstration."}
          </span>
          <button onClick={refresh}>{hi ? "फिर प्रयास करें" : "Retry"}</button>
          <button onClick={() => setMode("demo")}>
            {hi ? "नमूना डेटा देखें" : "View demo data"}
          </button>
        </div>
      )}
      {env?.stale && !error && (
        <div role="status" className="alertbar">
          <Clock3 size={17} />
          {hi
            ? "पुराना मॉडल अनुमान दिख रहा है। समय जाँचें।"
            : "Showing an older model estimate. Check its timestamp."}
        </div>
      )}
      <div className="hero-grid">
        <section className="air-card" aria-busy={loading}>
          <div
            className={
              "city-art" +
              (location.name === "New Delhi" || location.name === "Gurugram"
                ? ""
                : " other-city")
            }
          />
          <div className="air-content">
            <div className="air-kicker">
              <span className="signal-rings">
                <Activity size={15} />
              </span>
              {hi ? "वर्तमान वायु गुणवत्ता" : "Current air quality"}
            </div>
            <div className="air-place">
              <MapPin size={13} />
              {[location.name, location.country].filter(Boolean).join(", ")}
            </div>
            <div className="index-row">
              <strong>{aqi === null ? "—" : Math.round(aqi)}</strong>
              <span>US AQI</span>
            </div>
            <span
              className="severity-pill"
              style={{ color: category.color, backgroundColor: category.background }}
            >
              <span />
              {category.label}
            </span>
            <div className="reading-time">
              <Clock3 size={13} />
              {loading
                ? hi
                  ? "लोड हो रहा है…"
                  : "Loading estimate…"
                : env
                  ? (mode === "demo"
                      ? hi
                        ? "नमूना"
                        : "Demo estimate"
                      : env.stale
                        ? hi
                          ? "पुराना अनुमान"
                          : "Older estimate"
                        : hi
                          ? "मॉडल अनुमान"
                          : "Model estimate") +
                    " · " +
                    localTime(env.updatedAt, {
                      hour: "numeric",
                      minute: "2-digit",
                      hour12: true,
                    })
                  : hi
                    ? "अनुमान अनुपलब्ध"
                    : "Estimate unavailable"}
            </div>
          </div>
          <div className="weather-strip">
            {[
              {
                icon: Thermometer,
                t: hi ? "तापमान" : "Temperature",
                v: env?.weather.temp,
                u: "°C",
              },
              {
                icon: Droplets,
                t: hi ? "आर्द्रता" : "Humidity",
                v: env?.weather.humidity,
                u: "%",
              },
              {
                icon: Wind,
                t: hi ? "हवा" : "Wind speed",
                v: env?.weather.wind,
                u: " km/h",
              },
            ].map((item) => (
              <div key={item.t}>
                <item.icon size={19} />
                <span>
                  <small>{item.t}</small>
                  <strong>{item.v == null ? "—" : item.v + item.u}</strong>
                </span>
              </div>
            ))}
          </div>
        </section>
        <section className="brief-card">
          <div className="brief-contours" />
          <div className="brief-heading">
            <span className="brief-icon">
              <Sparkles size={20} />
            </span>
            <span>{hi ? "एरोवा ब्रीफ़िंग" : "Aerova briefing"}</span>
          </div>
          <div className="brief-body">
            <h2>{title}</h2>
            <p>{advice}</p>
          </div>
          <a href="/assistant" className="brief-link">
            <Sparkles size={15} />
            {hi ? "एरोवा से पूछें" : "Ask Aerova"}
          </a>
        </section>
      </div>
      <div className="analysis-grid">
        <Forecast />
        <section className="panel pollutants">
          <div className="card-heading">
            <div>
              <span className="card-kicker">
                <Layers3 size={14} />
                {hi ? "वायु संरचना" : "Air composition"}
              </span>
              <h2>{hi ? "प्रदूषकों का विवरण" : "Pollutant breakdown"}</h2>
            </div>
            <span className="unit">µg/m³</span>
          </div>
          <div className="pollutant-grid">
            {pollutants.map(([k, symbol, en, h, color, bg]) => (
              <div className="pollutant" key={k}>
                <div>
                  <span
                    className="pol-symbol"
                    style={{ background: bg, color }}
                  >
                    {symbol}
                  </span>
                  <small>{hi ? h : en}</small>
                </div>
                <strong>
                  {env?.pollutants[k] == null
                    ? "—"
                    : pollutantNumber.format(env.pollutants[k])}
                </strong>
              </div>
            ))}
          </div>
          <div className="poll-foot">
            <FlaskConical size={13} />
            {hi
              ? "बाहरी सांद्रता · मॉडल अनुमान"
              : "Outdoor concentrations · model estimates"}
          </div>
        </section>
      </div>
      <section className="action-section">
        <div className="action-heading">
          <div>
            <span className="card-kicker">
              <ScanLine size={14} />
              {hi ? "घर के लिए मार्गदर्शन" : "Household guidance"}
            </span>
            <h2>{hi ? "आज के लिए कदम" : "Actions for today"}</h2>
          </div>
          <button
            className="text-link"
            aria-haspopup="dialog"
            onClick={() => setChoosingComparison(true)}
          >
            <ArrowRightLeft size={15} />
            {hi ? "शहरों की तुलना" : "Compare cities"}
          </button>
        </div>
        <div className="action-grid">
          {[
            {
              url: "/planner",
              icon: CalendarRange,
              en: "Plan your routine",
              hi: "दिनचर्या की योजना",
              body: hi
                ? "गतिविधियों को पूर्वानुमान के अनुसार चुनें।"
                : "Fit daily activities to the forecast.",
              color: "sage",
            },
            {
              url: "/indoor",
              icon: House,
              en: "Improve indoor air",
              hi: "घर की हवा सुधारें",
              body: hi
                ? "अपने घर और बजट के अनुसार कदम चुनें।"
                : "Find changes that fit your home.",
              color: "sand",
            },
            {
              url: "/travel",
              icon: TrainFront,
              en: "Compare your commute",
              hi: "यात्रा विकल्पों की तुलना",
              body: hi
                ? "लागत और उत्सर्जन में बदलाव देखें।"
                : "Explore cost and emissions trade-offs.",
              color: "blue",
            },
          ].map((link) => (
            <a className="action-card" href={link.url} key={link.url}>
              <span className={"action-icon " + link.color}>
                <link.icon size={23} />
              </span>
              <span>
                <strong>{hi ? link.hi : link.en}</strong>
                <small>{link.body}</small>
              </span>
              <ChevronRight size={16} />
            </a>
          ))}
        </div>
      </section>
      <div className="data-line">
        <CloudSun size={15} />
        <span>
          {mode === "demo"
            ? hi
              ? "नमूना परिदृश्य · 26 नवंबर 2026। लाइव मॉडल प्रदाता"
              : "Demonstration scenario · 26 Nov 2026. Live model providers"
            : hi
              ? "बाहरी मॉडल · अंतिम प्राप्ति"
              : "Outdoor model · last retrieved"}
          {mode === "live" && env
            ? " " +
              localTime(env.fetchedAt, {
                dateStyle: "medium",
                timeStyle: "short",
              })
            : ""}{" "}
          ·{" "}
          <a
            href="https://open-meteo.com/en/docs/air-quality-api"
            rel="noreferrer"
            target="_blank"
          >
            Open-Meteo
          </a>{" "}
          /{" "}
          <a
            href="https://atmosphere.copernicus.eu/"
            rel="noreferrer"
            target="_blank"
          >
            Copernicus CAMS
          </a>
        </span>
        {mode === "live" && (
          <button onClick={refresh} className="text-link">
            <RefreshCw size={14} />
            {hi ? "ताज़ा करें" : "Refresh"}
          </button>
        )}
      </div>
      <CityComparison
        choosing={choosingComparison}
        onClosePicker={() => setChoosingComparison(false)}
      />
    </div>
  );
}
