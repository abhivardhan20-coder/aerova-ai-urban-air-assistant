"use client";
import {
  memo,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { ChartNoAxesCombined, Table2 } from "lucide-react";
import { useAerova } from "@/app-state";
import {
  forecastPlot,
  forecastTickIndices,
  forecastTimeFormatters,
  forecastWindow,
  nearestForecastHour,
  plotBottom,
  plotTop,
  type ForecastPeriod,
} from "./forecast-model";

type ChartProps = {
  hours: ReturnType<typeof forecastWindow>;
  formatters: ReturnType<typeof forecastTimeFormatters>;
  period: ForecastPeriod;
  hi: boolean;
  loading: boolean;
  demo: boolean;
};

const ChartSeries = memo(function ChartSeries({
  plot,
  hours,
  formatters,
  period,
  width,
}: Pick<ChartProps, "hours" | "formatters" | "period"> & {
  plot: NonNullable<ReturnType<typeof forecastPlot>>;
  width: number;
}) {
  const gradient = useId();
  return (
    <>
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#72b99d" stopOpacity=".38" />
          <stop offset="1" stopColor="#8ec4a5" stopOpacity=".035" />
        </linearGradient>
      </defs>
      {plot.ticks.map(({ value, y }) => (
        <g key={value}>
          <line
            x1={plot.left}
            x2={plot.right}
            y1={y}
            y2={y}
            className="chart-grid"
          />
          <text x={plot.left - 11} y={y + 3} textAnchor="end">
            {value}
          </text>
        </g>
      ))}
      {plot.segments.map((segment, i) =>
        segment.kind === "point" ? (
          <circle
            key={i}
            cx={segment.point.x}
            cy={segment.point.y}
            r={3}
            fill="#36866a"
          />
        ) : (
          <g key={i}>
            <path d={segment.area} fill={`url(#${gradient})`} />
            <path
              d={segment.line}
              fill="none"
              stroke="#36866a"
              strokeWidth="2.8"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        ),
      )}
      {forecastTickIndices(hours.length, width, period).map((i) => (
        <text
          key={i}
          x={plot.samples[i].x}
          y={149}
          textAnchor={
            i === 0 ? "start" : i === hours.length - 1 ? "end" : "middle"
          }
        >
          {formatters.axis(hours[i].time)}
        </text>
      ))}
    </>
  );
});

function ForecastChart({
  hours,
  formatters,
  period,
  hi,
  demo,
  loading,
}: ChartProps) {
  const [selected, setSelected] = useState(0);
  const [width, setWidth] = useState(640);
  const chart = useRef<HTMLDivElement>(null);
  const rangeId = useId();
  const plot = useMemo(() => forecastPlot(hours, width), [hours, width]);
  const hasForecast = plot !== null;
  useEffect(() => {
    if (!hasForecast || !chart.current) return;
    const resize = new ResizeObserver(([entry]) =>
      setWidth(Math.max(245, Math.floor(entry.contentRect.width))),
    );
    resize.observe(chart.current);
    return () => resize.disconnect();
  }, [hasForecast]);

  if (!plot) {
    return (
      <div className="chart-empty" role="status">
        {loading
          ? hi
            ? "पूर्वानुमान लोड हो रहा है…"
            : "Loading forecast…"
          : hi
            ? "इस स्थान के लिए पूर्वानुमान उपलब्ध नहीं है।"
            : "No forecast is available for this location."}
      </div>
    );
  }
  const last = hours.length - 1;
  const index = Math.min(selected, last);
  const aqi = hours[index].aqi;
  const stamp = formatters.detail(hours[index].time);
  const point = plot.samples[index];
  const unavailable = hi ? "AQI अनुमान उपलब्ध नहीं" : "US AQI unavailable";
  const { left, right } = plot;
  function selectAtPointer(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width) return;
    const chartX = ((event.clientX - bounds.left) / bounds.width) * width;
    setSelected(nearestForecastHour(chartX, left, right, last));
  }
  return (
    <>
      <span id={rangeId} hidden>
        {hi ? "अनुमानित सूचकांक सीमा " : "Forecast US AQI ranges from "}
        {plot.min} – {plot.max}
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
        aria-valuemax={last}
        aria-valuenow={index}
        aria-valuetext={
          stamp + " · " + (aqi === null ? unavailable : "US AQI " + aqi)
        }
        onKeyDown={(event) => {
          switch (event.key) {
            case "ArrowRight":
            case "ArrowUp":
              setSelected(Math.min(last, index + 1));
              break;
            case "ArrowLeft":
            case "ArrowDown":
              setSelected(Math.max(0, index - 1));
              break;
            case "Home":
              setSelected(0);
              break;
            case "End":
              setSelected(last);
              break;
            default:
              return;
          }
          event.preventDefault();
        }}
        onPointerDown={selectAtPointer}
        onPointerMove={selectAtPointer}
      >
        <svg viewBox={`0 0 ${width} 156`} aria-hidden="true">
          <ChartSeries
            plot={plot}
            hours={hours}
            formatters={formatters}
            period={period}
            width={width}
          />
          <line
            x1={point.x}
            x2={point.x}
            y1={plotTop}
            y2={plotBottom}
            stroke="#67937b"
            strokeDasharray="3 4"
          />
          {point.y !== null && (
            <circle
              cx={point.x}
              cy={point.y}
              r="5"
              fill="#36866a"
              stroke="white"
              strokeWidth="2"
            />
          )}
        </svg>
      </div>
      <div className="forecast-foot">
        <span>
          {aqi === null ? (
            unavailable
          ) : (
            <>
              <strong>{aqi}</strong> US AQI
            </>
          )}{" "}
          <span className="dotsep">·</span> {stamp}
        </span>
        <span>
          {demo
            ? hi
              ? "नमूना पूर्वानुमान"
              : "Demo forecast"
            : "Open-Meteo / CAMS"}
        </span>
      </div>
    </>
  );
}

export default function Forecast() {
  const { env, lang, mode, loading } = useAerova();
  const hi = lang === "hi";
  const [period, setPeriod] = useState<ForecastPeriod>(24);
  const [table, setTable] = useState(false);
  const tableId = useId();
  const hourly = env?.hourly;
  const updatedAt = env?.updatedAt;
  const timeZone = env?.timezone ?? "UTC";
  const hours = useMemo(
    () => forecastWindow(hourly, updatedAt, period),
    [hourly, updatedAt, period],
  );
  const formatters = useMemo(
    () => forecastTimeFormatters(lang, timeZone, period),
    [lang, timeZone, period],
  );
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
          role="group"
          aria-label={hi ? "पूर्वानुमान अवधि" : "Forecast period"}
        >
          {([24, 72] as const).map((n) => (
            <button
              key={n}
              aria-pressed={period === n}
              onClick={() => setPeriod(n)}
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
          aria-expanded={table && hours.length > 0}
          aria-controls={table && hours.length > 0 ? tableId : undefined}
          disabled={!hours.length}
          onClick={() => setTable((open) => !open)}
        >
          <Table2 size={15} />
        </button>
      </div>
      <ForecastChart
        key={period}
        hours={hours}
        formatters={formatters}
        period={period}
        hi={hi}
        loading={loading}
        demo={mode === "demo"}
      />
      {table && hours.length > 0 && (
        <div
          className="table-scroll"
          id={tableId}
          role="region"
          aria-label={
            hi
              ? "स्क्रॉल करने योग्य पूर्वानुमान डेटा"
              : "Scrollable forecast data"
          }
          tabIndex={0}
        >
          <table aria-label={hi ? "पूर्वानुमान डेटा" : "Forecast data"}>
            <thead>
              <tr>
                <th scope="col">{hi ? "स्थानीय समय" : "Local time"}</th>
                <th scope="col">US AQI</th>
                <th scope="col">PM2.5 (µg/m³)</th>
              </tr>
            </thead>
            <tbody>
              {hours.map((h) => (
                <tr key={h.time}>
                  <td>{formatters.detail(h.time)}</td>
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
