"use client";

import {
  factors,
  modeNames,
  privateModes,
  transitModes,
  travelModes,
  type TravelMode,
} from "@/domain/travel";
import { useAerova } from "@/app-state";
import { numberText, useWords } from "./ToolUI";

export type TripFieldsValue = {
  mode: TravelMode;
  occupants: string;
  factor: string;
};
export function TripFields({
  title,
  value,
  change,
}: {
  title: string;
  value: TripFieldsValue;
  change: (v: TripFieldsValue) => void;
}) {
  const { lang } = useAerova(),
    t = useWords();
  const privateVehicle = privateModes.includes(value.mode);
  const motorized = privateVehicle || transitModes.includes(value.mode);
  const unit = privateVehicle
    ? t("vehicle-km", "वाहन-किमी")
    : t("passenger-km", "यात्री-किमी");
  return (
    <fieldset className="tool-fieldset">
      <legend>{title}</legend>
      <label className="field">
        {t("Transport mode", "यात्रा साधन")}
        <select
          value={value.mode}
          onChange={(e) => {
            const mode = e.target.value as TravelMode;
            change({
              mode,
              occupants: mode === "carpool" ? "2" : "1",
              factor: "",
            });
          }}
        >
          {travelModes.map((m) => (
            <option key={m} value={m}>
              {modeNames[m][lang]}
            </option>
          ))}
        </select>
      </label>
      {privateVehicle && (
        <label className="field">
          {t("People in vehicle, including driver", "चालक सहित वाहन में लोग")}
          <input
            type="number"
            min={value.mode === "carpool" ? 2 : 1}
            max={value.mode === "motorcycle" ? 2 : 8}
            step="1"
            value={value.occupants}
            onChange={(e) => change({ ...value, occupants: e.target.value })}
          />
        </label>
      )}
      {motorized && (
        <details>
          <summary>
            {t("Vehicle or operator factor", "वाहन या परिवहन ऑपरेटर का गुणक")}
          </summary>
          <div className="stack">
            <p className="tool-note">
              {t("Default UK reference", "यूके का संदर्भ मान")}{" "}
              {numberText(factors[value.mode], lang, 5)} kg CO₂e/{unit}.{" "}
              {t(
                "If you have a documented local operational factor in the same units, enter it here.",
                "इन्हीं इकाइयों में प्रमाणित स्थानीय परिचालन गुणक उपलब्ध हो तो यहाँ भरें।",
              )}
            </p>
            <label className="field">
              {t("Custom factor (optional)", "अपना गुणक (वैकल्पिक)")} · kg CO₂e/
              {unit}
              <input
                type="number"
                min="0"
                max="10"
                step="any"
                value={value.factor}
                onChange={(e) => change({ ...value, factor: e.target.value })}
              />
            </label>
          </div>
        </details>
      )}
    </fieldset>
  );
}
