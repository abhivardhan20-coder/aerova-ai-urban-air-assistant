"use client";
import { useState } from "react";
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
  isProfile,
  isProfileOption,
  type ProfileOptionKey,
  type Profile,
} from "@/preferences";
import { LocationPicker } from "@/ui/LocationPicker";
import { Modal } from "@/ui/Modal";

type ChoiceLabels = {
  [Key in ProfileOptionKey]: Record<Profile[Key], [en: string, hi: string]>;
};

const choices: ChoiceLabels = {
  household: {
    individual: ["Individual", "एक व्यक्ति"],
    couple: ["Couple", "दंपति"],
    children: ["Family with children", "बच्चों वाला परिवार"],
    elders: ["Family with older adults", "बुज़ुर्गों वाला परिवार"],
    multigenerational: [
      "Multigenerational household",
      "कई पीढ़ियों वाला परिवार",
    ],
    community: ["Community representative", "समुदाय प्रतिनिधि"],
  },
  lifestyle: {
    student: ["Student", "विद्यार्थी"],
    office: ["Office worker", "कार्यालय कर्मी"],
    remote: ["Work from home", "घर से काम"],
    outdoor: ["Outdoor worker", "बाहरी कामगार"],
    homemaker: ["Homemaker", "गृह प्रबंधक"],
    retired: ["Retired", "सेवानिवृत्त"],
    commuter: ["Frequent commuter", "नियमित यात्री"],
  },
  transport: {
    petrol: ["Petrol car", "पेट्रोल कार"],
    diesel: ["Diesel car", "डीज़ल कार"],
    motorcycle: ["Motorcycle", "मोटरसाइकिल"],
    ev: ["Electric car", "इलेक्ट्रिक कार"],
    carpool: ["Carpool", "साझा कार"],
    bus: ["Bus", "बस"],
    metro: ["Metro or train", "मेट्रो या ट्रेन"],
    bicycle: ["Bicycle", "साइकिल"],
    walk: ["Walking", "पैदल"],
    remote: ["Work from home", "घर से काम"],
  },
  budget: {
    zero: ["No additional spending", "अतिरिक्त खर्च नहीं"],
    low: ["Low-cost changes", "कम खर्च"],
    flexible: ["Flexible budget", "लचीला बजट"],
  },
  home: {
    apartment: ["Apartment", "फ़्लैट"],
    house: ["Independent house", "स्वतंत्र मकान"],
  },
  fuel: {
    gas: ["Gas / LPG", "गैस / एलपीजी"],
    electric: ["Electric / induction", "बिजली / इंडक्शन"],
    solid: ["Solid fuel", "ठोस ईंधन"],
  },
  ventilation: {
    typical: ["Typical", "सामान्य"],
    limited: ["Limited airflow", "सीमित वायु प्रवाह"],
    cross: ["Cross ventilation", "आर-पार हवा"],
  },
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
  const [edit, setEdit] = useState<{ source: Profile; draft: Profile } | null>(
      null,
    ),
    [dialog, setDialog] = useState<"erase" | "location" | null>(null),
    [notice, setNotice] = useState<{ text: string; error?: true } | null>(null);
  if (edit && edit.source !== profile) setEdit(null);
  const draft = edit?.source === profile ? edit.draft : profile;
  const change = <K extends keyof Profile>(k: K, v: Profile[K]) => {
    setEdit((prev) => ({
      source: profile,
      draft: { ...(prev?.source === profile ? prev.draft : profile), [k]: v },
    }));
    setNotice(null);
  };
  const field = <Key extends ProfileOptionKey>(k: Key) => (
    <label className="field" key={k}>
      {labels[k][li]}
      <select
        value={draft[k]}
        onChange={(event) => {
          const option = event.target.value;
          if (isProfileOption(k, option)) change(k, option);
        }}
      >
        {Object.entries<[string, string]>(choices[k]).map(([value, label]) => (
          <option key={value} value={value}>
            {label[li]}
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
            setNotice({
              text: hi
                ? "दी गई जानकारी जाँचें।"
                : "Check the household details.",
              error: true,
            });
            return;
          }
          setProfile(draft);
          setEdit(null);
          setNotice({
            text: hi ? "घर की प्रोफ़ाइल सहेजी गई।" : "Household profile saved.",
          });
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
          <span role={notice?.error ? "alert" : "status"}>
            {notice && (
              <>
                {!notice.error && <Check size={15} aria-hidden="true" />}
                {notice.text}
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
                setDialog(null);
                if (resetData()) {
                  setEdit(null);
                  setNotice({
                    text: hi
                      ? "स्थानीय डेटा मिटा दिया गया।"
                      : "Local data erased.",
                  });
                } else {
                  setNotice({
                    text: hi
                      ? "ब्राउज़र ने कुछ डेटा मिटाने से रोका। ब्राउज़र सेटिंग्स में इस साइट का डेटा मिटाएँ।"
                      : "The browser blocked clearing some data. Clear this site's data in your browser settings.",
                    error: true,
                  });
                }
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
