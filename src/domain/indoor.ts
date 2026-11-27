import { bi, sources, within, type Bilingual } from "./shared";

export const concerns = {
  cooking: bi("Cooking fumes", "रसोई का धुआँ"),
  tobacco: bi("Tobacco smoke", "तंबाकू का धुआँ"),
  incense: bi("Incense or candles", "अगरबत्ती या मोमबत्ती"),
  coils: bi("Mosquito coils", "मच्छर कॉयल"),
  dust: bi("Dust or dry sweeping", "धूल या सूखी झाड़ू"),
  mould: bi("Dampness or mould", "सीलन या फफूँद"),
  products: bi("Sprays or strong cleaners", "स्प्रे या तेज़ क्लीनर"),
  traffic: bi("Traffic near windows", "खिड़की के पास यातायात"),
};
export type Concern = keyof typeof concerns;
export const concernKeys = Object.keys(concerns) as Concern[];
export function isConcernList(value: unknown): value is Concern[] {
  return (
    Array.isArray(value) &&
    value.length <= concernKeys.length &&
    value.every((v) => typeof v === "string" && Object.hasOwn(concerns, v)) &&
    new Set(value).size === value.length
  );
}

export function cleanAirDelivery(
  length: number,
  width: number,
  height: number,
  changes: number,
) {
  if (
    ![length, width, height].every((n) => within(n, 0.1, 100)) ||
    !within(changes, 0.1, 20)
  )
    return null;
  const volume = length * width * height;
  return { volume, cadr: volume * changes };
}

export type Budget = "zero" | "low" | "flexible";
export const budgetNames = {
  zero: bi("No cost", "बिना खर्च"),
  low: bi("Low cost", "कम खर्च"),
  flexible: bi("Optional investment", "वैकल्पिक निवेश"),
};
export interface IndoorHome {
  fuel: string;
  exhaust: boolean;
  purifier: boolean;
  ventilation: string;
  budget: string;
}
export interface IndoorAction {
  id: string;
  budget: Budget;
  title: Bilingual;
  detail: Bilingual;
  source: string;
}

const actions: Record<string, IndoorAction> = {};
function action(
  id: string,
  budget: Budget,
  title: Bilingual,
  detail: Bilingual,
  source: string,
) {
  actions[id] = { id, budget, title, detail, source };
}
action(
  "tobacco",
  "zero",
  bi("Keep smoke outside the home", "घर को तंबाकू के धुएँ से मुक्त रखें"),
  bi(
    "Ask anyone who smokes to step away from doors, windows and air intakes. Smoke can travel between rooms.",
    "धूम्रपान करने वाले व्यक्ति को दरवाज़े, खिड़कियों और वायु प्रवेश मार्ग से दूर जाने के लिए कहें। धुआँ दूसरे कमरों में जा सकता है।",
  ),
  sources.particles,
);
action(
  "solid",
  "zero",
  bi(
    "Keep combustion fumes out of living spaces",
    "रहने की जगह से जलने का धुआँ दूर रखें",
  ),
  bi(
    "Keep stove ventilation clear and use a cleaner fuel if one is already available. Never use a charcoal brazier or a cooking stove to warm a room.",
    "चूल्हे के वेंट खुले रखें और उपलब्ध हो तो स्वच्छ ईंधन चुनें। कमरा गर्म करने के लिए अंगीठी या खाना पकाने का चूल्हा न जलाएँ।",
  ),
  sources.india,
);
action(
  "coils",
  "zero",
  bi("Skip indoor mosquito coils", "कमरे में मच्छर कॉयल न जलाएँ"),
  bi(
    "Use an existing bed net or screens if available. Burning coils adds particles where people sleep.",
    "उपलब्ध मच्छरदानी या जाली का उपयोग करें। कॉयल जलाने से सोने की जगह में धुआँ बढ़ता है।",
  ),
  sources.india,
);
action(
  "incense",
  "zero",
  bi("Choose a smoke-free ritual", "बिना धुएँ के पूजा करें"),
  bi(
    "Leave incense and candles unlit indoors. Removing the source limits the particles added to the room.",
    "बंद कमरे में अगरबत्ती और मोमबत्ती न जलाएँ। इससे हवा में धुएँ के कण कम जुड़ते हैं।",
  ),
  sources.particles,
);
action(
  "cookHood",
  "zero",
  bi("Capture fumes while cooking", "पकाते समय धुआँ बाहर निकालें"),
  bi(
    "If the hood vents outdoors, run it while cooking and briefly afterwards. Use the back burners where practical.",
    "यदि हुड धुआँ बाहर निकालता है, तो पकाते समय और कुछ देर बाद तक उसे चलाएँ। संभव हो तो पीछे वाले बर्नर का उपयोग करें।",
  ),
  sources.cooking,
);
action(
  "cookNoHood",
  "zero",
  bi("Cut smoke at the stove", "चूल्हे पर धुआँ कम करें"),
  bi(
    "Avoid charring food. Use outdoor-venting exhaust if available and admit fresh air when outdoor conditions permit. Keep required gas-appliance ventilation open.",
    "खाना जलने से बचाएँ। उपलब्ध हो तो बाहर निकास वाला पंखा चलाएँ और बाहर की हवा अनुकूल होने पर खिड़की खोलें। गैस उपकरण के ज़रूरी वेंट खुले रखें।",
  ),
  sources.cooking,
);
action(
  "mould",
  "zero",
  bi("Find and dry the damp spot", "सीलन का स्रोत ढूँढें"),
  bi(
    "Check for leaks and dry wet materials promptly. Report persistent leaks or recurring mould to the owner or a qualified professional.",
    "रिसाव की जाँच करें और गीली सामग्री जल्दी सुखाएँ। बार-बार सीलन या फफूँद हो तो मकान-मालिक या विशेषज्ञ को बताएँ।",
  ),
  sources.mould,
);
action(
  "dust",
  "zero",
  bi("Lift dust with a damp cloth", "गीले कपड़े से धूल पोंछें"),
  bi(
    "Use a damp mop or cloth on settled dust. Dry sweeping can send particles back into the air.",
    "जमी धूल को नम पोछे या कपड़े से हटाएँ। सूखी झाड़ू से धूल फिर हवा में फैल सकती है।",
  ),
  sources.india,
);
action(
  "products",
  "zero",
  bi("Limit sprays and solvent fumes", "स्प्रे और सॉल्वेंट का उपयोग घटाएँ"),
  bi(
    "Follow the product label, close containers after use, and use the smallest amount needed with adequate ventilation.",
    "लेबल के निर्देश मानें, उपयोग के बाद ढक्कन बंद करें और उचित वेंटिलेशन में ज़रूरत भर मात्रा लें।",
  ),
  sources.products,
);
action(
  "traffic",
  "zero",
  bi("Keep idling away from windows", "खिड़कियों के पास इंजन बंद रखें"),
  bi(
    "Ask drivers to switch off while parked and choose an opening farther from traffic when airing the room.",
    "खड़े वाहन का इंजन बंद रखने को कहें। हवा आने के लिए सड़क से दूर की खिड़की चुनें।",
  ),
  sources.particles,
);
action(
  "ventHigh",
  "zero",
  bi(
    "Recheck outdoor air before airing rooms",
    "खिड़कियाँ खोलने से पहले बाहरी हवा जाँचें",
  ),
  bi(
    "Delay optional airing during a pollution peak. Keep safety vents clear and manage cooking fumes, excess heat and humidity as needed.",
    "प्रदूषण अधिक होने पर सामान्य हवादारी कुछ देर टालें। सुरक्षा वेंट खुले रखें और रसोई के धुएँ, गर्मी व नमी का ध्यान रखें।",
  ),
  sources.cooking,
);
action(
  "ventCheck",
  "zero",
  bi("Use a suitable airing opportunity", "अनुकूल समय पर कमरा हवादार करें"),
  bi(
    "Check outdoor air and temperature before opening windows. Maintain required ventilation during cooking and combustion.",
    "खिड़कियाँ खोलने से पहले बाहरी हवा और तापमान देखें। पकाते समय और ईंधन जलाते समय ज़रूरी वेंटिलेशन रखें।",
  ),
  sources.cooking,
);
action(
  "hoodCare",
  "low",
  bi("Maintain the kitchen exhaust", "रसोई के एग्ज़ॉस्ट की देखभाल करें"),
  bi(
    "Check the maker’s cleaning instructions for the grease filter and arrange service if airflow has weakened.",
    "ग्रीस फ़िल्टर को निर्माता के निर्देश के अनुसार साफ़ करें। हवा कम निकल रही हो तो सर्विस कराएँ।",
  ),
  sources.cooking,
);
action(
  "filterCare",
  "low",
  bi("Check the purifier filter", "प्यूरिफ़ायर के फ़िल्टर की जाँच करें"),
  bi(
    "Keep the intake clear. Check fit and replacement timing in the manual so air can pass through the filter.",
    "वायु प्रवेश खुला रखें। फ़िल्टर की फिटिंग और बदलने का समय निर्देश-पुस्तिका में देखें।",
  ),
  sources.filtration,
);
action(
  "filterNew",
  "flexible",
  bi(
    "Size a particle cleaner for one room",
    "एक कमरे के लिए उचित फ़िल्टर चुनें",
  ),
  bi(
    "Compare the tested smoke CADR and running cost at a noise level you can tolerate. Choose a mechanical filter without an ozone generator.",
    "सहन करने योग्य शोर स्तर पर प्रमाणित स्मोक CADR और चलाने का खर्च देखें। ओज़ोन जनरेटर रहित यांत्रिक फ़िल्टर चुनें।",
  ),
  sources.filtration,
);
action(
  "net",
  "low",
  bi("Fit a mosquito net or mesh", "मच्छरदानी या जाली लगाएँ"),
  bi(
    "Choose a screen or bed net that can be used in place of burning a coil.",
    "कॉयल जलाने की जगह उपयोग करने योग्य जाली या मच्छरदानी चुनें।",
  ),
  sources.india,
);

export function assessIndoor(
  selected: Concern[],
  home: IndoorHome,
  aqi: number | null,
): IndoorAction[] {
  const items: string[] = [];
  if (selected.includes("tobacco")) items.push("tobacco");
  if (home.fuel === "solid") items.push("solid");
  for (const id of ["coils", "incense"] as const)
    if (selected.includes(id)) items.push(id);
  if (
    selected.includes("cooking") ||
    home.fuel === "gas" ||
    home.fuel === "solid"
  )
    items.push(home.exhaust ? "cookHood" : "cookNoHood");
  for (const id of ["mould", "dust", "products", "traffic"] as const)
    if (selected.includes(id)) items.push(id);
  items.push(aqi !== null && Math.round(aqi) >= 101 ? "ventHigh" : "ventCheck");
  if (home.budget !== "zero") {
    if (home.exhaust) items.push("hoodCare");
    if (selected.includes("coils")) items.push("net");
    if (home.purifier) items.push("filterCare");
    else if (home.budget === "flexible") items.push("filterNew");
  }
  return items.map((id) => actions[id]);
}
