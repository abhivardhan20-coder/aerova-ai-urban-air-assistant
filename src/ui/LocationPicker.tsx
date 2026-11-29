"use client";
import { useEffect, useRef, useState } from "react";
import { Check, LocateFixed, MapPin, Search } from "lucide-react";
import { useAerova, locationKey } from "@/app-state";
import { isLocation } from "@/preferences";
import { PRESET_LOCATIONS, type Location } from "@/environment/types";
import { Modal } from "./Modal";

export function LocationPicker({
  onClose,
  onPick,
}: {
  onClose: () => void;
  onPick?: (l: Location) => void;
}) {
  const { lang, location, setLocation, saved } = useAerova(),
    hi = lang === "hi";
  const deviceRequestPending = useRef(false);
  useEffect(
    () => () => {
      deviceRequestPending.current = false;
    },
    [],
  );
  const [query, setQuery] = useState(""),
    [matches, setMatches] = useState<Location[]>([]),
    [status, setStatus] = useState(""),
    [locating, setLocating] = useState(false);
  const preset = [
    ...new Map(
      [...saved, ...PRESET_LOCATIONS].map((l) => [locationKey(l), l]),
    ).values(),
  ];
  const search = query.trim();
  const local = preset.filter((l) =>
    (l.name + " " + l.region + " " + l.country)
      .toLocaleLowerCase()
      .includes(search.toLowerCase()),
  );
  const shown =
    search.length >= 2
      ? [
          ...new Map(
            [...local, ...matches].map((l) => [locationKey(l), l]),
          ).values(),
        ]
      : preset;
  useEffect(() => {
    setMatches([]);
    setStatus("");
    if (search.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setStatus(hi ? "खोज जारी है…" : "Searching…");
      try {
        const res = await fetch(
          "/api/geocode?q=" + encodeURIComponent(search),
          { signal: controller.signal },
        );
        if (!res.ok) throw Error();
        const data = await res.json();
        if (!Array.isArray(data.locations)) throw Error();
        const found = data.locations.filter(isLocation);
        if (!controller.signal.aborted) {
          setMatches(found);
          setStatus(
            found.length
              ? ""
              : hi
                ? "अन्य परिणाम नहीं मिले।"
                : "No additional results.",
          );
        }
      } catch {
        if (!controller.signal.aborted)
          setStatus(
            hi
              ? "ऑनलाइन खोज उपलब्ध नहीं है। नीचे के शहर चुन सकते हैं।"
              : "Online search is unavailable. You can select a listed city.",
          );
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, hi]);
  const close = () => {
    deviceRequestPending.current = false;
    onClose();
  };
  const pick = (next: Location) => {
    (onPick ?? setLocation)(next);
    close();
  };
  function geolocate() {
    if (!navigator.geolocation) {
      setStatus(
        hi
          ? "स्थान सेवा उपलब्ध नहीं है। शहर खोजें।"
          : "Location service is unavailable. Search by city.",
      );
      return;
    }
    deviceRequestPending.current = true;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!deviceRequestPending.current) return;
        setLocating(false);
        const closest = preset.find(
          (l) =>
            Math.abs(l.lat - coords.latitude) < 0.15 &&
            Math.abs(l.lon - coords.longitude) < 0.15,
        );
        pick(
          closest ?? {
            name: hi ? "चुना हुआ क्षेत्र" : "Selected area",
            region: "",
            country: "",
            lat: Math.round(coords.latitude * 10) / 10,
            lon: Math.round(coords.longitude * 10) / 10,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
          },
        );
      },
      () => {
        if (!deviceRequestPending.current) return;
        deviceRequestPending.current = false;
        setLocating(false);
        setStatus(
          hi
            ? "स्थान उपलब्ध नहीं है। शहर खोजकर चुनें।"
            : "Location permission or signal is unavailable. Search by city.",
        );
      },
      { enableHighAccuracy: false, timeout: 8500, maximumAge: 300000 },
    );
  }
  return (
    <Modal
      title={
        onPick
          ? hi
            ? "दूसरे शहर से तुलना"
            : "Compare another city"
          : hi
            ? "स्थान चुनें"
            : "Choose location"
      }
      onClose={close}
    >
      <label className="search-field">
        <Search size={18} />
        <input
          autoFocus
          maxLength={80}
          placeholder={hi ? "शहर या इलाका खोजें" : "Search a city or locality"}
          aria-label={hi ? "शहर खोजें" : "Search cities"}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <button className="location-use" onClick={geolocate} disabled={locating}>
        <LocateFixed size={17} />
        {locating
          ? hi
            ? "स्थान खोज रहे हैं…"
            : "Finding area…"
          : hi
            ? "मेरा अनुमानित स्थान प्रयोग करें"
            : "Use my approximate location"}
      </button>
      <p className="minor">
        {hi
          ? "केवल निकटतम शहर या मोटे निर्देशांक सहेजे जाते हैं।"
          : "Only the nearest listed city or rounded area is saved."}
      </p>
      <div className="picker-list">
        {shown.slice(0, 14).map((l) => (
          <button
            key={locationKey(l)}
            className="picker-item"
            aria-current={
              locationKey(l) === locationKey(location) ? "location" : undefined
            }
            onClick={() => pick(l)}
          >
            <span className="mini-icon">
              <MapPin size={17} />
            </span>
            <span>
              <strong>{l.name}</strong>
              <small>{[l.region, l.country].filter(Boolean).join(", ")}</small>
            </span>
            {locationKey(l) === locationKey(location) && (
              <Check className="last" size={17} />
            )}
          </button>
        ))}
      </div>
      <p role="status" className="minor">
        {status}
      </p>
      <small className="credit">
        <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
          GeoNames
        </a>{" "}
        ·{" "}
        <a
          href="https://open-meteo.com/en/docs/geocoding-api"
          target="_blank"
          rel="noreferrer"
        >
          Open-Meteo
        </a>
      </small>
    </Modal>
  );
}
