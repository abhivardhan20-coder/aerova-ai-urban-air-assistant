"use client";

import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { useAerova } from "@/app-state";
import { fetchLiveAir, liveAirUrl } from "@/environment/browser";
import { demoEnvironment } from "@/environment/demo";
import type { Environment, Location } from "@/environment/types";
import { LocationPicker } from "@/ui/LocationPicker";
import { Modal } from "@/ui/Modal";
import { aqiDisplay } from "./aqi-display";

export function CityComparison({
  choosing,
  onClosePicker,
}: {
  choosing: boolean;
  onClosePicker: () => void;
}) {
  const { lang, mode } = useAerova();
  const hi = lang === "hi";
  const [city, setCity] = useState<Location | null>(null);
  return (
    <>
      {choosing && <LocationPicker onPick={setCity} onClose={onClosePicker} />}
      {city && (
        <Modal
          title={hi ? "शहरों की तुलना" : "City comparison"}
          onClose={() => setCity(null)}
        >
          <p className="minor">
            {mode === "demo"
              ? hi
                ? "नमूना डेटा"
                : "Demo data"
              : hi
                ? "बाहरी मॉडल अनुमान"
                : "Outdoor model estimates"}{" "}
            · US AQI
          </p>
          <div className="compare-grid" aria-live="polite">
            <ComparisonReadings key={mode + liveAirUrl(city)} city={city} />
          </div>
        </Modal>
      )}
    </>
  );
}

function ComparisonReadings({ city }: { city: Location }) {
  const { location, env, mode, lang, loading } = useAerova();
  const hi = lang === "hi";
  const [comparison, setComparison] = useState<Environment | null | undefined>(
    () => (mode === "demo" ? demoEnvironment(city) : undefined),
  );
  useEffect(() => {
    if (mode !== "live") return;
    const controller = new AbortController();
    const signal = AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(12_000),
    ]);
    void fetchLiveAir(liveAirUrl(city), signal)
      .catch(() => null)
      .then((snapshot) => {
        if (!controller.signal.aborted) setComparison(snapshot);
      });
    return () => controller.abort();
  }, [city, mode]);

  const rows = [
    { role: "primary", city: location, reading: loading ? undefined : env },
    { role: "comparison", city, reading: comparison },
  ];
  return (
    <>
      {rows.map(({ role, city, reading }) => (
        <div
          className="compare-item"
          key={role}
          aria-busy={reading === undefined}
        >
          <MapPin size={18} />
          <h3>{city.name}</h3>
          <b>{reading?.aqi ?? "—"}</b>
          <small>
            {reading === undefined
              ? hi
                ? "लोड हो रहा है…"
                : "Loading…"
              : aqiDisplay(reading?.aqi ?? null, lang).label}
          </small>
          {reading && (
            <small>
              {reading.stale ? (hi ? "पुराना · " : "Cached · ") : ""}
              {new Intl.DateTimeFormat(hi ? "hi-IN" : "en-IN", {
                timeZone: reading.timezone,
                dateStyle: "short",
                timeStyle: "short",
              }).format(new Date(reading.updatedAt))}
            </small>
          )}
        </div>
      ))}
    </>
  );
}
