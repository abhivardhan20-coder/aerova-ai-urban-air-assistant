"use client";
import { useEffect, useState } from "react";
import {
  Check,
  House,
  MapPin,
  Plus,
  Save,
  Settings2,
  ShieldCheck,
  Trash2,
  UsersRound,
} from "lucide-react";
import { useAerova, locationKey } from "@/app-state";
import {
  defaultProfile,
  isProfile,
  profileOptions,
  type Profile,
} from "@/preferences";
import { LocationPicker } from "@/ui/LocationPicker";
import { Modal } from "@/ui/Modal";

const choices: Record<keyof typeof profileOptions, [string, string][]> = {
  household: [
    ["Individual", "एक व्यक्ति"],
    ["Couple", "दंपति"],
    ["Family with children", "बच्चों वाला परिवार"],
    ["Family with older adults", "बुज़ुर्गों वाला परिवार"],
    ["Multigenerational household", "कई पीढ़ियों वाला परिवार"],
    ["Community representative", "समुदाय प्रतिनिधि"],
  ],
  lifestyle: [
    ["Student", "विद्यार्थी"],
    ["Office worker", "कार्यालय कर्मी"],
    ["Work from home", "घर से काम"],
    ["Outdoor worker", "बाहरी कामगार"],
    ["Homemaker", "गृह प्रबंधक"],
    ["Retired", "सेवानिवृत्त"],
    ["Frequent commuter", "नियमित यात्री"],
  ],
  transport: [
    ["Petrol car", "पेट्रोल कार"],
    ["Diesel car", "डीज़ल कार"],
    ["Motorcycle", "मोटरसाइकिल"],
    ["Electric car", "इलेक्ट्रिक कार"],
    ["Carpool", "साझा कार"],
    ["Bus", "बस"],
    ["Metro or train", "मेट्रो या ट्रेन"],
    ["Bicycle", "साइकिल"],
    ["Walking", "पैदल"],
    ["Work from home", "घर से काम"],
  ],
  budget: [
    ["No additional spending", "अतिरिक्त खर्च नहीं"],
    ["Low-cost changes", "कम खर्च"],
    ["Flexible budget", "लचीला बजट"],
  ],
  home: [
    ["Apartment", "फ़्लैट"],
    ["Independent house", "स्वतंत्र मकान"],
  ],
  fuel: [
    ["Gas / LPG", "गैस / एलपीजी"],
    ["Electric / induction", "बिजली / इंडक्शन"],
    ["Solid fuel", "ठोस ईंधन"],
  ],
  ventilation: [
    ["Typical", "सामान्य"],
    ["Limited airflow", "सीमित वायु प्रवाह"],
    ["Cross ventilation", "आर-पार हवा"],
  ],
};
const labels: Record<keyof typeof choices, [string, string]> = {
  household: ["Household type", "परिवार का प्रकार"],
  lifestyle: ["Lifestyle", "जीवनशैली"],
  transport: ["Usual transport", "सामान्य परिवहन"],
  budget: ["Budget", "बजट"],
  home: ["Home type", "घर का प्रकार"],
  fuel: ["Cooking fuel", "खाना पकाने का ईंधन"],
  ventilation: ["Ventilation", "वेंटिलेशन"],
};
export default function Settings() {
  const {
      profile,
      setProfile,
      lang,
      location,
      setLocation,
      saved,
      setSaved,
      resetData,
    } = useAerova(),
    hi = lang === "hi",
    li = hi ? 1 : 0;
  const [draft, setDraft] = useState<Profile>(profile),
    [dialog, setDialog] = useState<"erase" | "location" | null>(null),
    [notice, setNotice] = useState("");
  useEffect(() => {
    setDraft(profile);
  }, [profile]);
  const change = <K extends keyof Profile>(k: K, v: Profile[K]) => {
    setDraft((prev) => ({ ...prev, [k]: v }));
    setNotice("");
  };
  const field = (k: keyof typeof choices) => (
    <label className="field" key={k}>
      {labels[k][li]}
      <select value={draft[k]} onChange={(e) => change(k, e.target.value)}>
        {profileOptions[k].map((v, i) => (
          <option key={v} value={v}>
            {choices[k][i][li]}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="page-body settings-page">
      <div className="page-intro">
        <span className="card-kicker">
          <Settings2 size={15} />
          {hi ? "व्यक्तिगत प्राथमिकताएँ" : "Personal preferences"}
        </span>
        <h1>{hi ? "सेटिंग्स" : "Settings"}</h1>
        <p>
          {hi
            ? "घरेलू मार्गदर्शन के लिए अपनी दिनचर्या और प्राथमिकताएँ चुनें।"
            : "Tailor guidance to your home, daily schedule and travel options."}
        </p>
      </div>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (!isProfile(draft)) {
            setNotice(
              hi ? "दी गई जानकारी जाँचें।" : "Check the household details.",
            );
            return;
          }
          setProfile(draft);
          setNotice(
            hi ? "घर की प्रोफ़ाइल सहेजी गई।" : "Household profile saved.",
          );
        }}
      >
        <section className="panel form-panel">
          <div className="panel-title">
            <UsersRound />
            <h2>{hi ? "आपका परिवार" : "Your household"}</h2>
          </div>
          <p className="muted">
            {hi
              ? "यह वैकल्पिक है। जब चाहें बदलाव कर सकते हैं।"
              : "This profile is optional. You can revise it at any time."}
          </p>
          <div className="form-grid">
            {field("household")}
            <label className="field">
              {hi ? "घर के सदस्य" : "Household size"}
              <input
                required
                type="number"
                min="1"
                max="40"
                value={draft.householdSize || ""}
                onChange={(e) =>
                  change("householdSize", Number(e.target.value))
                }
              />
            </label>
            {field("lifestyle")}
            {field("budget")}
            {field("transport")}
            <label className="field">
              {hi ? "स्कूल शुरू होने का समय" : "School start"}
              <input
                required
                type="time"
                value={draft.schoolTime}
                onChange={(e) => change("schoolTime", e.target.value)}
              />
            </label>
            {(["workStart", "workEnd"] as const).map((k, i) => (
              <label className="field" key={k}>
                {i === 0
                  ? hi
                    ? "काम शुरू"
                    : "Work starts"
                  : hi
                    ? "काम समाप्त"
                    : "Work ends"}
                <input
                  required
                  type="time"
                  value={draft[k]}
                  onChange={(e) => change(k, e.target.value)}
                />
              </label>
            ))}
          </div>
        </section>
        <section className="panel form-panel">
          <div className="panel-title">
            <House />
            <h2>{hi ? "घर का वातावरण" : "Home environment"}</h2>
          </div>
          <div className="form-grid">
            {field("home")}
            {field("fuel")}
            {field("ventilation")}
          </div>
          <div className="check-grid">
            {(
              [
                [
                  "exhaust",
                  "Kitchen exhaust available",
                  "रसोई में एग्जॉस्ट उपलब्ध है",
                ],
                [
                  "purifier",
                  "Particle air cleaner available",
                  "कण फ़िल्टर वाला प्यूरीफ़ायर है",
                ],
                [
                  "transit",
                  "Public transport is accessible",
                  "सार्वजनिक परिवहन उपलब्ध है",
                ],
                [
                  "sensitive",
                  "Include pollution-sensitive guidance",
                  "प्रदूषण-संवेदनशीलता के सुझाव शामिल करें",
                ],
              ] as const
            ).map(([k, en, h]) => (
              <label className="check" key={k}>
                <input
                  type="checkbox"
                  checked={draft[k]}
                  onChange={(e) => change(k, e.target.checked)}
                />
                {hi ? h : en}
              </label>
            ))}
          </div>
        </section>
        <div className="save-row">
          <button className="button" type="submit">
            <Save size={16} />
            {hi ? "घर की प्रोफ़ाइल सहेजें" : "Save household profile"}
          </button>
          <span role="status">
            {notice && (
              <>
                <Check size={15} />
                {notice}
              </>
            )}
          </span>
        </div>
      </form>
      <section className="panel form-panel settings-extra">
        <div className="panel-title">
          <MapPin />
          <h2>{hi ? "सहेजे गए स्थान" : "Saved locations"}</h2>
        </div>
        <div className="saved-list">
          {[
            location,
            ...saved.filter((l) => locationKey(l) !== locationKey(location)),
          ].map((l) => (
            <div key={locationKey(l)}>
              <button
                type="button"
                className="text-link"
                onClick={() => setLocation(l)}
              >
                <MapPin size={15} />
                {l.name}{" "}
                {locationKey(l) === locationKey(location) && (
                  <Check size={14} />
                )}
              </button>
              {locationKey(l) !== locationKey(location) && (
                <button
                  aria-label={(hi ? "हटाएँ " : "Remove ") + l.name}
                  className="icon-button"
                  onClick={() =>
                    setSaved(
                      saved.filter((s) => locationKey(s) !== locationKey(l)),
                    )
                  }
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
        <button
          className="button secondary"
          onClick={() => setDialog("location")}
        >
          <Plus size={16} />
          {hi ? "स्थान चुनें" : "Choose a location"}
        </button>
      </section>
      <section className="panel form-panel settings-extra">
        <div className="panel-title">
          <ShieldCheck />
          <h2>{hi ? "गोपनीयता और संग्रहण" : "Privacy and storage"}</h2>
        </div>
        <p>
          {hi
            ? "प्रोफ़ाइल और कार्रवाइयाँ इस ब्राउज़र में रहती हैं। AI माँगने पर प्रश्न, सीमित प्राथमिकताएँ और क्षेत्रीय हवा का सार सेवा को भेजे जाते हैं। चैट में निजी पहचान या चिकित्सा रिकॉर्ड न जोड़ें।"
            : "Your profile and action history stay in this browser. Asking for AI guidance sends your question, limited preferences and regional air context to the configured provider. Keep personal identifiers and medical records out of chat."}
        </p>
        <button
          className="button secondary danger"
          onClick={() => setDialog("erase")}
        >
          <Trash2 size={15} />
          {hi ? "स्थानीय डेटा मिटाएँ" : "Erase local data"}
        </button>
      </section>
      {dialog === "location" && (
        <LocationPicker onClose={() => setDialog(null)} />
      )}
      {dialog === "erase" && (
        <Modal
          title={hi ? "इस उपकरण का डेटा मिटाएँ?" : "Erase this device’s data?"}
          onClose={() => setDialog(null)}
        >
          <p>
            {hi
              ? "प्रोफ़ाइल, स्थान, लक्ष्य, योजनाएँ और दर्ज कार्रवाइयाँ मिट जाएँगी।"
              : "This permanently clears your profile, locations, goals, saved plans and recorded actions from this browser."}
          </p>
          <div className="button-row">
            <button
              className="button secondary"
              onClick={() => setDialog(null)}
            >
              {hi ? "रद्द करें" : "Cancel"}
            </button>
            <button
              className="button danger-fill"
              onClick={() => {
                resetData();
                setDraft(defaultProfile);
                setDialog(null);
                setNotice("Local data erased.");
              }}
            >
              {hi ? "मिटाने की पुष्टि करें" : "Confirm erase"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
