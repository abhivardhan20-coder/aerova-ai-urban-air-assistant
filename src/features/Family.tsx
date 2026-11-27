"use client";

import { useMemo, useState } from "react";
import {
  Bell,
  CalendarDays,
  ClipboardCheck,
  Download,
  ShieldPlus,
  UsersRound,
} from "lucide-react";
import { useAerova, useStored } from "@/app-state";
import {
  familyActions,
  familyGroup,
  groupNames,
  smogLevel,
  type Group,
} from "@/domain/family";
import { dayOffset, isoDay } from "@/domain/planner";
import { reminderFile, reminderTime } from "@/domain/reminders";
import { sources } from "@/domain/shared";
import {
  AirNote,
  dateText,
  DoneButton,
  downloadText,
  SourceLink,
  ToolHeading,
  ToolPage,
  useDailyChecks,
  useNow,
  useWords,
} from "./tools/ToolUI";

const groups = Object.keys(groupNames) as Group[];
function validGroups(value: unknown): value is Group[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= groups.length &&
    value.every((g) => groups.includes(g)) &&
    new Set(value).size === value.length
  );
}
function FamilyReminder() {
  const { lang, location, profile } = useAerova(),
    t = useWords(),
    now = useNow();
  const [date, setDate] = useState<string | null>(null),
    [chosen, setChosen] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const day = date ?? (now ? dayOffset(isoDay(now, location.timezone), 1) : "");
  const time = chosen ?? profile.schoolTime;
  const start = useMemo(
    () => reminderTime(day, time, location.timezone),
    [day, time, location.timezone],
  );
  const valid = !!(start && now && start.getTime() > now.getTime());
  return (
    <section className="panel">
      <ToolHeading icon={Bell}>
        {t("Calendar reminder", "कैलेंडर रिमाइंडर")}
      </ToolHeading>
      <p className="tool-note">
        {t(
          "Add a one-time forecast check to your calendar. The file requests an alert ten minutes before the selected time.",
          "कैलेंडर में एक बार पूर्वानुमान जाँचने की याद जोड़ें। फ़ाइल चुने समय से दस मिनट पहले अलर्ट का अनुरोध करती है।",
        )}
      </p>
      <div className="form-grid">
        <label className="field">
          {t("Date", "तारीख")}
          <input
            type="date"
            value={day}
            min={now ? isoDay(now, location.timezone) : undefined}
            onChange={(e) => {
              setDate(e.target.value);
              setSaved(false);
            }}
          />
        </label>
        <label className="field">
          {t("Local time", "स्थानीय समय")}
          <input
            type="time"
            value={time}
            onChange={(e) => {
              setChosen(e.target.value);
              setSaved(false);
            }}
          />
        </label>
      </div>
      <span className="tool-note">{location.timezone}</span>
      <button
        className="button secondary"
        disabled={!valid}
        onClick={() => {
          if (start && now) {
            downloadText(
              "aerova-reminder.ics",
              reminderFile(start, now, lang, crypto.randomUUID()),
              "text/calendar;charset=utf-8",
            );
            setSaved(true);
          }
        }}
      >
        <CalendarDays size={15} />
        {t("Download reminder", "रिमाइंडर डाउनलोड करें")}
      </button>
      {saved && (
        <p role="status" className="tool-note">
          {t(
            "Open the .ics file in your calendar to activate the reminder.",
            "रिमाइंडर सक्रिय करने के लिए .ics फ़ाइल अपने कैलेंडर में खोलें।",
          )}
        </p>
      )}
      {!valid && now && (
        <p className="tool-note">
          {t(
            "Choose a future date and an unambiguous local time.",
            "भविष्य की तारीख और स्पष्ट स्थानीय समय चुनें।",
          )}
        </p>
      )}
    </section>
  );
}

export default function Family() {
  const { location, env, lang, profile, mode, recordAction } = useAerova(),
    t = useWords(),
    now = useNow();
  const primary = familyGroup(
    profile.household,
    profile.lifestyle,
    profile.sensitive,
  );
  const defaults = useMemo(
    () =>
      Array.from(
        new Set<Group>([
          primary,
          ...(profile.household === "multigenerational"
            ? (["child", "elder"] as Group[])
            : []),
        ]),
      ),
    [primary, profile.household],
  );
  const [selected, setSelected] = useStored(
    "family.audiences",
    defaults,
    validGroups,
  );
  const [exported, setExported] = useState(false);
  const aqi = env?.stale ? null : (env?.aqi ?? null);
  const level = smogLevel(aqi),
    elevated = level !== "usual" && level !== "unknown";
  const all = Array.from(
    new Map(
      selected
        .flatMap((g) => familyActions(g, aqi))
        .map((item) => [item.id, item]),
    ).values(),
  );
  const shared = all.filter(
    (item) => item.id === "outdoors" || item.id === "house",
  );
  const personal = all.filter(
    (item) => item.id !== "outdoors" && item.id !== "house",
  );
  const actions = [...personal, ...shared];
  const { checks, mark, ready } = useDailyChecks("family.done");
  const sourceLabel =
    mode === "demo"
      ? t("Demo conditions", "नमूना स्थिति")
      : env?.stale
        ? t(
            "Older model; current air unavailable",
            "पुराना मॉडल; वर्तमान डेटा अनुपलब्ध",
          )
        : env
          ? t("Outdoor model estimate", "बाहरी मॉडल अनुमान")
          : t("Current air unavailable", "वर्तमान डेटा अनुपलब्ध");
  const emergency = t(
    "For severe breathing difficulty or chest pain, seek emergency medical care immediately.",
    "साँस लेने में गंभीर कठिनाई या सीने में दर्द हो तो तुरंत आपात चिकित्सा सहायता लें।",
  );
  function exportPlan() {
    const title = t("Household air plan", "घर की वायु योजना");
    const body = [
      title,
      location.name +
        " · " +
        sourceLabel +
        (aqi !== null ? " · " + Math.round(aqi) + " US AQI" : ""),
      env
        ? t("Model validity", "मॉडल का समय") +
          " " +
          new Date(env.updatedAt).toLocaleString(
            lang === "hi" ? "hi-IN" : "en-GB",
            { timeZone: location.timezone },
          ) +
          " " +
          location.timezone
        : "",
      "",
      ...actions.map((a) => "- " + a.text[lang]),
      "",
      emergency,
      "",
      sources.schools,
      sources.india,
    ].join("\r\n");
    downloadText("aerova-family-plan.txt", body);
    setExported(true);
  }
  return (
    <ToolPage
      title={t("Family Care", "परिवार की देखभाल")}
      intro={t(
        "Build a practical air-quality plan for the people who share your home.",
        "अपने परिवार के सदस्यों के लिए व्यावहारिक वायु-गुणवत्ता योजना बनाएँ।",
      )}
    >
      <AirNote />
      <div className="tool-grid">
        <div className="stack">
          <section className="panel">
            <ToolHeading icon={UsersRound}>
              {t("Who is the plan for?", "योजना किन लोगों के लिए है?")}
            </ToolHeading>
            <p className="tool-note">
              {t(
                "Choose the people and activities that matter today. Names and medical records are unnecessary.",
                "आज के लिए प्रासंगिक सदस्य और गतिविधियाँ चुनें। नाम या चिकित्सा रिकॉर्ड की ज़रूरत नहीं है।",
              )}
            </p>
            <div className="tool-checks">
              {groups.map((g) => (
                <label key={g} className="tool-choice">
                  <input
                    type="checkbox"
                    checked={selected.includes(g)}
                    disabled={selected.length === 1 && selected[0] === g}
                    onChange={() => {
                      setSelected((prev) =>
                        prev.includes(g)
                          ? prev.filter((v) => v !== g)
                          : [...prev, g],
                      );
                      setExported(false);
                    }}
                  />
                  {groupNames[g][lang]}
                </label>
              ))}
            </div>
          </section>
          <section className="panel">
            <ToolHeading icon={ClipboardCheck}>
              {t("Family action plan", "परिवार की कार्ययोजना")}
            </ToolHeading>
            {selected.some((g) => g === "child" || g === "teen") && (
              <p className="tool-note">
                {t("School arrival", "स्कूल पहुँचने का समय")} ·{" "}
                {profile.schoolTime}.{" "}
                {t(
                  "Check actual school messages for changes to classes or pickup.",
                  "कक्षा या पिकअप में बदलाव के लिए स्कूल के वास्तविक संदेश देखें।",
                )}
              </p>
            )}
            <div className="tool-items">
              {actions.map((item) => (
                <article className="tool-item" key={item.id}>
                  <h3>
                    {item.id === "outdoors"
                      ? t("Outdoor activity", "बाहरी गतिविधि")
                      : item.id === "house"
                        ? t("Everyone at home", "घर के सभी सदस्य")
                        : groupNames[item.id as Group][lang]}
                  </h3>
                  <p>{item.text[lang]}</p>
                  <DoneButton
                    label={t("I completed this step", "मैंने यह कदम पूरा किया")}
                    done={checks.includes(item.id)}
                    disabled={!ready}
                    onClick={() => {
                      if (checks.includes(item.id)) return;
                      recordAction({
                        kind: "family",
                        title: item.text[lang],
                        co2Kg: 0,
                        vehicleKm: 0,
                      });
                      mark(item.id);
                    }}
                  />
                </article>
              ))}
            </div>
            <div className="tool-actions">
              <button
                type="button"
                className="button secondary"
                onClick={exportPlan}
              >
                <Download size={16} />
                {t("Download family plan", "परिवार की योजना डाउनलोड करें")}
              </button>
            </div>
            {exported && (
              <p role="status" className="tool-note">
                {t(
                  "Share the downloaded text file with your household.",
                  "डाउनलोड की गई टेक्स्ट फ़ाइल परिवार के साथ साझा करें।",
                )}
              </p>
            )}
            <div className="tool-row">
              <SourceLink url={sources.schools}>
                {t("AirNow school guidance", "एयरनाउ स्कूल मार्गदर्शन")}
              </SourceLink>
              <SourceLink url={sources.india}>
                {t("India NCDC guidance", "भारत NCDC मार्गदर्शन")}
              </SourceLink>
            </div>
          </section>
        </div>
        <div className="stack">
          <section className="panel">
            <ToolHeading icon={ShieldPlus}>
              {elevated
                ? t("Smog response briefing", "स्मॉग में परिवार की तैयारी")
                : t("Household air briefing", "घर की वायु जानकारी")}
            </ToolHeading>
            {now && (
              <span className="tool-note">
                {mode === "demo" && env
                  ? dateText(
                      isoDay(new Date(env.updatedAt), location.timezone),
                      lang,
                    ) +
                    " · " +
                    t("sample day", "नमूना दिन")
                  : dateText(isoDay(now, location.timezone), lang)}
              </span>
            )}
            <p className={elevated ? "tool-warning" : "tool-note"}>
              {familyActions(primary, aqi)[1].text[lang]}
            </p>
            <p className="tool-note">
              {t(
                "In winter, shallow mixing layers, temperature inversions and light winds can trap emissions from traffic, industry and burning near the ground. The current estimate does not identify which sources caused this episode.",
                "सर्दियों में उथली मिश्रण परत, तापमान व्युत्क्रमण और मंद हवा यातायात, उद्योग और जलने से निकले प्रदूषक धरातल के पास रोक सकती है। वर्तमान अनुमान से इस प्रकरण का स्रोत तय नहीं होता।",
              )}
            </p>
            <SourceLink url="https://www.pib.gov.in/PressReleasePage.aspx?PRID=2114403">
              {t(
                "Government of India winter-smog explanation",
                "भारत सरकार की शीतकालीन स्मॉग जानकारी",
              )}
            </SourceLink>
            {Math.abs(location.lat - 28.61) < 0.65 &&
              Math.abs(location.lon - 77.21) < 0.65 && (
                <div className="tool-row">
                  <SourceLink url="https://caqm.nic.in/landingpage/pages/home">
                    {t(
                      "Delhi NCR official air-quality notices (CAQM)",
                      "दिल्ली एनसीआर की आधिकारिक वायु गुणवत्ता सूचनाएँ (CAQM)",
                    )}
                  </SourceLink>
                </div>
              )}
            <div className="tool-actions">
              <a className="button secondary" href="/planner">
                {t("Revise daily plan", "दैनिक योजना बदलें")}
              </a>
              <a className="button secondary" href="/travel">
                {t("Compare travel", "यात्रा तुलना")}
              </a>
            </div>
          </section>
          <FamilyReminder />
          <section className="panel">
            <h2 className="panel-title">
              {t("When to get help", "सहायता कब लें")}
            </h2>
            <p className="tool-note">
              {t(
                "This is general environmental guidance.",
                "यह सामान्य पर्यावरणीय मार्गदर्शन है।",
              )}{" "}
              {emergency}
            </p>
          </section>
        </div>
      </div>
    </ToolPage>
  );
}
