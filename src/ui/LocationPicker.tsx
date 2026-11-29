"use client";
import { useEffect, useRef, useState } from "react";
import { Check, LocateFixed, MapPin, Search } from "lucide-react";
import { useAerova, locationKey } from "@/app-state";
import { PRESET_LOCATIONS, type Location } from "@/environment/types";
import { useCitySearch } from "@/environment/useCitySearch";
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
  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(
    () => () => {
      deviceRequestPending.current = false;
    },
    [],
  );
  const [query, setQuery] = useState("");
  const [deviceStatus, setDeviceStatus] = useState("");
  const [locating, setLocating] = useState(false);
  const preset = [
    ...new Map(
      [...saved, ...PRESET_LOCATIONS].map((l) => [locationKey(l), l]),
    ).values(),
  ];
  const search = query.trim();
  const result = useCitySearch(search);
  const matches = result?.state === "complete" ? result.locations : [];
  const messages = {
    searching: hi ? "खोज जारी है…" : "Searching…",
    unavailable: hi
      ? "ऑनलाइन खोज उपलब्ध नहीं है। नीचे के शहर चुन सकते हैं।"
      : "Online search is unavailable. You can select a listed city.",
    complete: matches.length
      ? ""
      : hi
        ? "अन्य परिणाम नहीं मिले।"
        : "No additional results.",
  };
  const status = deviceStatus || (result ? messages[result.state] : "");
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
      setDeviceStatus(
        hi
          ? "स्थान सेवा उपलब्ध नहीं है। शहर खोजें।"
          : "Location service is unavailable. Search by city.",
      );
      return;
    }
    deviceRequestPending.current = true;
    setDeviceStatus("");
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
        setDeviceStatus(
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
      initialFocus={searchInput}
    >
      <label className="search-field">
        <Search size={18} />
        <input
          ref={searchInput}
          maxLength={80}
          placeholder={hi ? "शहर या इलाका खोजें" : "Search a city or locality"}
          aria-label={hi ? "शहर खोजें" : "Search cities"}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setDeviceStatus("");
          }}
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
