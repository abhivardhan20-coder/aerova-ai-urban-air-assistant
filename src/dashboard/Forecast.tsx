"use client";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { ChartNoAxesCombined, Table2 } from "lucide-react";
import { useAerova } from "@/app-state";
import type { Environment } from "@/environment/types";

const fmt = (time: string, zone: string, lang: string, withDate = false) =>
  new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    timeZone: zone,
    hour: "numeric",
    hour12: true,
    ...(withDate ? { day: "numeric" as const, month: "short" as const } : {}),
  }).format(new Date(time));
type Hour = Environment["hourly"][number];
function curve(points: { x: number; y: number }[]) {
  let result = "";
  points.forEach((p, i) => {
    if (!i) {
      result = "M" + p.x + " " + p.y;
      return;
    }
    const b = points[i - 1],
      a = points[Math.max(0, i - 2)],
      d = points[Math.min(points.length - 1, i + 1)];
    result += ` C${b.x + (p.x - a.x) / 6} ${b.y + (p.y - a.y) / 6},${p.x - (d.x - b.x) / 6} ${p.y - (d.y - b.y) / 6},${p.x} ${p.y}`;
  });
  return result;
}
export default function Forecast() {
  const { env, lang, mode, loading } = useAerova(),
    hi = lang === "hi";
  const [period, setPeriod] = useState<24 | 72>(24),
    [table, setTable] = useState(false),
    [selected, setSelected] = useState(0);
  const [chartWidth, setChartWidth] = useState(640);
  const chart = useRef<HTMLDivElement>(null);
  const grad = useId().replace(/:/g, "");
  const rangeId = useId();
  const hours = useMemo(
    () =>
      env?.hourly
        .filter(
          (h) =>
            Date.parse(h.time) >= Date.parse(env.updatedAt) - 59 * 60 * 1000,
        )
        .slice(0, period) ?? [],
    [env, period],
  );
  const numeric = hours.flatMap((h) => (h.aqi === null ? [] : [h.aqi]));
  const hasForecast = numeric.length > 0;
  const low = numeric.length
    ? Math.max(0, Math.floor((Math.min(...numeric) - 7) / 25) * 25)
    : 0;
  const high = numeric.length
    ? Math.max(low + 25, Math.ceil((Math.max(...numeric) + 10) / 25) * 25)
    : 200;
  const W = chartWidth,
    H = 156,
    left = 34,
    right = W - 16,
    top = 13,
    bottom = 126;
  const x = (i: number) =>
    left + (i * (right - left)) / Math.max(1, hours.length - 1);
  const y = (val: number) =>
    bottom - ((val - low) / (high - low)) * (bottom - top);
  const parts: { x: number; y: number }[][] = [];
  let segment: { x: number; y: number }[] = [];
  hours.forEach((h, i) => {
    if (h.aqi === null) {
      if (segment.length) parts.push(segment);
      segment = [];
    } else segment.push({ x: x(i), y: y(h.aqi) });
  });
  if (segment.length) parts.push(segment);
  const lastHour = Math.max(0, hours.length - 1);
  const idx = Math.min(selected, lastHour);
  const point = hours[idx];
  const aqiUnavailable = hi ? "AQI अनुमान उपलब्ध नहीं" : "US AQI unavailable";
  function selectHour(index: number) {
    setSelected(Math.max(0, Math.min(lastHour, index)));
  }
  function selectAtPointer(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width) return;
    const chartX = ((event.clientX - bounds.left) / bounds.width) * W;
    selectHour(Math.round(((chartX - left) / (right - left)) * lastHour));
  }
  const stamp = (h: Hour, full = false) =>
    fmt(h.time, env?.timezone ?? "UTC", lang, full);
  const choose = (num: 24 | 72) => {
    setPeriod(num);
    setSelected(0);
  };
  const ticks = [0, 1, 2, 3].map((i) =>
    Math.round(low + ((high - low) * i) / 3),
  );
  const tickFractions =
    W < 390 ? [0, 0.33, 0.67, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1];
  const labels = Array.from(
    new Set(tickFractions.map((p) => Math.round(p * (hours.length - 1)))),
  ).filter((i) => hours[i]);
  useEffect(() => {
    if (!hasForecast || !chart.current) return;
    const resize = new ResizeObserver((entries) =>
      setChartWidth(Math.max(245, Math.floor(entries[0].contentRect.width))),
    );
    resize.observe(chart.current);
    return () => resize.disconnect();
  }, [hasForecast]);
  return (
    <section className="panel forecast">
      <div className="card-heading">
        <div>
          <span className="card-kicker">
            <ChartNoAxesCombined size={14} />
            {hi ? "आगे का अनुमान" : "Outlook"}
          </span>
          <h2>{hi ? "वायु गुणवत्ता पूर्वानुमान" : "Air quality forecast"}</h2>
        </div>
        <div
          className="segmented"
          aria-label={hi ? "पूर्वानुमान अवधि" : "Forecast period"}
        >
          {([24, 72] as const).map((n) => (
            <button
              key={n}
              aria-pressed={period === n}
              onClick={() => choose(n)}
            >
              {n === 24
                ? hi
                  ? "24 घंटे"
                  : "24 hours"
                : hi
                  ? "3 दिन"
                  : "3 days"}
            </button>
          ))}
        </div>
      </div>
      <div className="chart-meta">
        <span>
          <i />
          {hi ? "अनुमानित यूएस AQI" : "Forecast US AQI"}
        </span>
        <button
          aria-label={hi ? "पूर्वानुमान डेटा तालिका" : "Forecast data table"}
          title={hi ? "तालिका" : "Data table"}
          aria-expanded={table}
          onClick={() => setTable((v) => !v)}
        >
          <Table2 size={15} />
        </button>
      </div>
      {!numeric.length ? (
        <div className="chart-empty" role="status">
          {loading
            ? hi
              ? "पूर्वानुमान लोड हो रहा है…"
              : "Loading forecast…"
            : hi
              ? "इस स्थान के लिए पूर्वानुमान उपलब्ध नहीं है।"
              : "No forecast is available for this location."}
        </div>
      ) : (
        <>
          <span id={rangeId} hidden>
            {hi ? "अनुमानित सूचकांक सीमा " : "Forecast US AQI ranges from "}
            {Math.min(...numeric)} – {Math.max(...numeric)}
          </span>
          <div
            ref={chart}
            className="chart-wrap"
            role="slider"
            tabIndex={0}
            aria-label={
              hi ? "पूर्वानुमान में घंटे देखें" : "Explore forecast hours"
            }
            aria-describedby={rangeId}
            aria-valuemin={0}
            aria-valuemax={lastHour}
            aria-valuenow={idx}
            aria-valuetext={
              point
                ? stamp(point, true) + " · " +
                  (point.aqi === null
                    ? aqiUnavailable
                    : "US AQI " + point.aqi)
                : undefined
            }
            onKeyDown={(e) => {
              let next: number;
              switch (e.key) {
                case "ArrowRight":
                case "ArrowUp":
                  next = idx + 1;
                  break;
                case "ArrowLeft":
                case "ArrowDown":
                  next = idx - 1;
                  break;
                case "Home":
                  next = 0;
                  break;
                case "End":
                  next = lastHour;
                  break;
                default:
                  return;
              }
              e.preventDefault();
              selectHour(next);
            }}
            onPointerDown={selectAtPointer}
            onPointerMove={selectAtPointer}
          >
            <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
              <defs>
                <linearGradient id={grad} x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#72b99d" stopOpacity=".38" />
                  <stop offset="1" stopColor="#8ec4a5" stopOpacity=".035" />
                </linearGradient>
              </defs>
              {ticks.map((t) => (
                <g key={t}>
                  <line
                    x1={left}
                    x2={right}
                    y1={y(t)}
                    y2={y(t)}
                    className="chart-grid"
                  />
                  <text x={left - 11} y={y(t) + 3} textAnchor="end">
                    {t}
                  </text>
                </g>
              ))}
              {parts.map((s, i) => (
                <g key={i}>
                  <path
                    d={
                      curve(s) +
                      ` L${s[s.length - 1].x} ${bottom} L${s[0].x} ${bottom} Z`
                    }
                    fill={"url(#" + grad + ")"}
                  />
                  <path
                    d={curve(s)}
                    fill="none"
                    stroke="#36866a"
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </g>
              ))}
              {point && point.aqi !== null && (
                <g>
                  <line
                    x1={x(idx)}
                    x2={x(idx)}
                    y1={top}
                    y2={bottom}
                    stroke="#67937b"
                    strokeDasharray="3 4"
                  />
                  <circle
                    cx={x(idx)}
                    cy={y(point.aqi)}
                    r="5"
                    fill="#36866a"
                    stroke="white"
                    strokeWidth="2"
                  />
                </g>
              )}
              {labels.map((i) => (
                <text
                  key={i}
                  x={x(i)}
                  y={149}
                  textAnchor={
                    i === 0
                      ? "start"
                      : i === hours.length - 1
                        ? "end"
                        : "middle"
                  }
                >
                  {period === 24
                    ? stamp(hours[i]).replace(/:00/, "")
                    : new Intl.DateTimeFormat(hi ? "hi-IN" : "en-IN", {
                        timeZone: env?.timezone,
                        weekday: "short",
                        hour: "numeric",
                      }).format(new Date(hours[i].time))}
                </text>
              ))}
            </svg>
          </div>
          <div className="forecast-foot">
            <span>
              <strong>{point?.aqi ?? "—"}</strong> US AQI{" "}
              <span className="dotsep">·</span> {point && stamp(point, true)}
            </span>
            <span>
              {mode === "demo"
                ? hi
                  ? "नमूना पूर्वानुमान"
                  : "Demo forecast"
                : "Open-Meteo / CAMS"}
            </span>
          </div>
        </>
      )}
      {table && (
        <div className="table-scroll">
          <table aria-label={hi ? "पूर्वानुमान डेटा" : "Forecast data"}>
            <thead>
              <tr>
                <th>{hi ? "स्थानीय समय" : "Local time"}</th>
                <th>US AQI</th>
                <th>PM2.5 (µg/m³)</th>
              </tr>
            </thead>
            <tbody>
              {hours.map((h) => (
                <tr key={h.time}>
                  <td>{stamp(h, true)}</td>
                  <td>{h.aqi ?? "—"}</td>
                  <td>{h.pm25 ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
