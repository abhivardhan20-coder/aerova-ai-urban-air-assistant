"use client";

import { useState } from "react";
import { Fan, House, ListChecks, Ruler } from "lucide-react";
import { useAerova, useStored } from "@/app-state";
import { isProfileOption } from "@/preferences";
import {
  assessIndoor,
  budgetNames,
  cleanAirDelivery,
  concernKeys,
  concerns,
  isConcernList,
  type Budget,
  type Concern,
} from "@/domain/indoor";
import { sources } from "@/domain/shared";
import {
  AirNote,
  DoneButton,
  numberText,
  SourceLink,
  ToolHeading,
  ToolPage,
  useDailyChecks,
  useWords,
} from "./tools/ToolUI";

const starter: Concern[] = ["cooking", "dust"];
function RoomSizer() {
  const { lang } = useAerova(),
    t = useWords();
  const [dimensions, setDimensions] = useState(["4", "3", "2.7", "5"]);
  const calculated = cleanAirDelivery(
    Number(dimensions[0]),
    Number(dimensions[1]),
    Number(dimensions[2]),
    Number(dimensions[3]),
  );
  const labels = [
    t("Room length (m)", "लंबाई (मीटर)"),
    t("Room width (m)", "चौड़ाई (मीटर)"),
    t("Ceiling height (m)", "ऊँचाई (मीटर)"),
    t("Desired clean-air changes / hour", "इच्छित स्वच्छ वायु परिवर्तन / घंटा"),
  ];
  return (
    <section className="panel">
      <ToolHeading icon={Ruler}>
        {t("Size a particle air cleaner", "पार्टिकल एयर क्लीनर का आकार")}
      </ToolHeading>
      <p className="tool-note">
        {t(
          "Enter the dimensions of the room the filter will serve. Adjust the example air-change target to explore its effect.",
          "जिस कमरे में फ़िल्टर चलाना है उसका आकार भरें। उदाहरण मान बदलकर देखें कि वह आवश्यक क्षमता पर कैसे असर डालता है।",
        )}
      </p>
      <div className="form-grid">
        {labels.map((label, i) => (
          <label className="field" key={i}>
            {label}
            <input
              type="number"
              min="0.1"
              max={i === 3 ? 20 : 100}
              step="0.1"
              value={dimensions[i]}
              onChange={(e) =>
                setDimensions((values) =>
                  values.map((v, j) => (j === i ? e.target.value : v)),
                )
              }
            />
          </label>
        ))}
      </div>
      <div aria-live="polite">
        {calculated ? (
          <div className="tool-difference">
            <span>{t("Target smoke CADR", "आवश्यक स्मोक CADR")}</span>
            <strong>
              {numberText(calculated.cadr, lang)} <small>m³/h</small>
            </strong>
            <small>
              {t("Room volume", "कमरे का आयतन")}{" "}
              {numberText(calculated.volume, lang, 2)} m³ × {dimensions[3]} h⁻¹
            </small>
          </div>
        ) : (
          <p className="tool-warning">
            {t(
              "Enter dimensions from 0.1 to 100 m and a target from 0.1 to 20 changes/hour.",
              "0.1–100 मीटर के आयाम और 0.1–20 परिवर्तन/घंटा का लक्ष्य भरें।",
            )}
          </p>
        )}
      </div>
      <details>
        <summary>{t("How to use this number", "इस संख्या का उपयोग")}</summary>
        <p className="tool-note">
          {t(
            "CADR = room volume × desired equivalent clean-air changes per hour. Compare the tested smoke CADR at a usable fan speed. The calculation assumes well-mixed air in one room. Doors, leakage, filter loading and fan settings affect performance. Particle filters target particles. Gas removal needs suitable sorbent media and fresh-air ventilation.",
            "CADR = आयतन × प्रति घंटे इच्छित समतुल्य स्वच्छ वायु परिवर्तन। इस्तेमाल योग्य पंखे की गति पर प्रमाणित स्मोक CADR देखें। यह एक कमरे में समान रूप से मिली हवा मानता है। दरवाज़े, रिसाव, फ़िल्टर की स्थिति और गति से परिणाम बदलते हैं। कण फ़िल्टर कण हटाता है। गैस के लिए उचित अवशोषक माध्यम और ताज़ी हवा आवश्यक हैं।",
          )}
        </p>
      </details>
      <SourceLink url={sources.filtration}>
        {t("US EPA air cleaner guide", "यूएस ईपीए एयर क्लीनर मार्गदर्शिका")}
      </SourceLink>
    </section>
  );
}

export default function Indoor() {
  const { env, lang, profile, setProfile, recordAction } = useAerova(),
    t = useWords();
  const [selected, setSelected] = useStored(
    "indoor.sources",
    starter,
    isConcernList,
  );
  const { checks, mark, ready } = useDailyChecks("indoor.done");
  const items = assessIndoor(
    selected,
    profile,
    env?.stale ? null : (env?.aqi ?? null),
  );
  return (
    <ToolPage
      title={t("Indoor Air", "घर की हवा")}
      intro={t(
        "Find the changes that fit your home, starting with the sources you can control.",
        "अपने घर के लिए उपयुक्त कदम चुनें। शुरुआत उन स्रोतों से करें जिन्हें आप नियंत्रित कर सकते हैं।",
      )}
    >
      <AirNote />
      <div className="tool-grid">
        <div className="stack">
          <section className="panel">
            <ToolHeading icon={House}>
              {t("Your home assessment", "घर का आकलन")}
            </ToolHeading>
            <p className="tool-note">
              {t(
                "Which sources do you notice at home? Your selections set the order of the actions below. Indoor concentrations require an indoor measurement.",
                "घर में कौन से स्रोत दिखते हैं? आपके चयन के अनुसार नीचे प्राथमिकताएँ दिखेंगी। इनडोर सांद्रता जानने के लिए कमरे में माप ज़रूरी है।",
              )}
            </p>
            <div className="tool-checks">
              {concernKeys.map((key) => (
                <label className="tool-choice" key={key}>
                  <input
                    type="checkbox"
                    checked={selected.includes(key)}
                    onChange={() =>
                      setSelected((old) =>
                        old.includes(key)
                          ? old.filter((v) => v !== key)
                          : [...old, key],
                      )
                    }
                  />
                  {concerns[key][lang]}
                </label>
              ))}
            </div>
            <label className="field">
              {t("Spending limit", "खर्च सीमा")}
              <select
                value={profile.budget}
                onChange={(event) => {
                  const budget = event.target.value;
                  if (isProfileOption("budget", budget))
                    setProfile((old) => ({ ...old, budget }));
                }}
              >
                {(Object.keys(budgetNames) as Budget[]).map((key) => (
                  <option value={key} key={key}>
                    {budgetNames[key][lang]}
                  </option>
                ))}
              </select>
            </label>
            <details>
              <summary>
                {t(
                  "Cooking equipment and ventilation",
                  "रसोई उपकरण और वेंटिलेशन",
                )}
              </summary>
              <div className="stack">
                <label className="field">
                  {t("Cooking fuel", "खाना पकाने का ईंधन")}
                  <select
                    value={profile.fuel}
                    onChange={(event) => {
                      const fuel = event.target.value;
                      if (isProfileOption("fuel", fuel))
                        setProfile((old) => ({ ...old, fuel }));
                    }}
                  >
                    <option value="gas">
                      {t("Gas / LPG", "गैस / एलपीजी")}
                    </option>
                    <option value="electric">
                      {t("Electric / induction", "बिजली / इंडक्शन")}
                    </option>
                    <option value="solid">{t("Solid fuel", "ठोस ईंधन")}</option>
                  </select>
                </label>
                <label className="tool-choice">
                  <input
                    type="checkbox"
                    checked={profile.exhaust}
                    onChange={(e) =>
                      setProfile((old) => ({
                        ...old,
                        exhaust: e.target.checked,
                      }))
                    }
                  />
                  {t("Kitchen exhaust available", "रसोई एग्ज़ॉस्ट उपलब्ध है")}
                </label>
                <label className="tool-choice">
                  <input
                    type="checkbox"
                    checked={profile.purifier}
                    onChange={(e) =>
                      setProfile((old) => ({
                        ...old,
                        purifier: e.target.checked,
                      }))
                    }
                  />
                  {t("Air purifier available", "एयर प्यूरिफ़ायर उपलब्ध है")}
                </label>
                {profile.ventilation === "limited" && (
                  <p className="tool-note">
                    {t(
                      "Your profile reports limited ventilation. Ask a qualified professional about ventilation if fumes persist.",
                      "आपकी प्रोफ़ाइल में वेंटिलेशन सीमित है। धुआँ बना रहे तो योग्य विशेषज्ञ से वेंटिलेशन की जाँच कराएँ।",
                    )}
                  </p>
                )}
              </div>
            </details>
          </section>
          <section className="panel">
            <ToolHeading icon={ListChecks}>
              {t("Priority actions", "प्राथमिक कदम")}
            </ToolHeading>
            <div className="tool-items">
              {items.map((item) => (
                <article key={item.id} className="tool-item">
                  <div className="tool-row tool-split">
                    <h3>{item.title[lang]}</h3>
                    <span className="tool-chip">
                      {budgetNames[item.budget][lang]}
                    </span>
                  </div>
                  <p>{item.detail[lang]}</p>
                  <div className="tool-row tool-split">
                    <SourceLink url={item.source}>
                      {item.source.includes("mohfw")
                        ? t("India NCDC guidance", "भारत NCDC मार्गदर्शन")
                        : t("US EPA guidance", "यूएस ईपीए मार्गदर्शन")}
                    </SourceLink>
                    <DoneButton
                      done={checks.includes(item.id)}
                      disabled={!ready}
                      label={t("I did this today", "मैंने आज यह किया")}
                      onClick={() => {
                        if (checks.includes(item.id)) return;
                        recordAction({
                          kind: "indoor",
                          title: item.title[lang],
                          co2Kg: 0,
                          vehicleKm: 0,
                        });
                        mark(item.id);
                      }}
                    />
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
        <div className="stack">
          <RoomSizer />
          <section className="panel">
            <ToolHeading icon={Fan}>
              {t("Ventilation on smog days", "स्मॉग में वेंटिलेशन")}
            </ToolHeading>
            <p className="tool-note">
              {t(
                "Compare the outdoor forecast before optional airing. Keep necessary combustion ventilation open. If heat, gas fumes or smoke are building up indoors, address that immediate problem and move to cleaner air when needed.",
                "सामान्य हवादारी से पहले बाहर का पूर्वानुमान देखें। ईंधन के लिए आवश्यक वेंट खुले रखें। घर में गर्मी, गैस की गंध या धुआँ बढ़े तो तुरंत समस्या पर ध्यान दें और आवश्यकता पर स्वच्छ हवा वाली जगह जाएँ।",
              )}
            </p>
            <SourceLink url={sources.cooking}>
              {t(
                "Cooking and ventilation guidance",
                "पकाने और वेंटिलेशन की सलाह",
              )}
            </SourceLink>
          </section>
        </div>
      </div>
    </ToolPage>
  );
}
