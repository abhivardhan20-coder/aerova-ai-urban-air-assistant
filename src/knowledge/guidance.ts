import {
  bi,
  references,
  type Bilingual,
  type Lang,
  type SourceId,
} from "./base";

export type Topic =
  | "indoor"
  | "ventilation"
  | "school"
  | "exercise"
  | "travel"
  | "impact"
  | "community"
  | "winter"
  | "routine"
  | "general";
export type Cost = "free" | "variable" | "purchase";
export const costs: Record<Cost, Bilingual> = {
  free: bi("No purchase needed", "खरीद की ज़रूरत नहीं"),
  variable: bi("Depends on local arrangements", "स्थानीय व्यवस्था पर निर्भर"),
  purchase: bi("Equipment and maintenance", "उपकरण और रखरखाव"),
};

interface Guidance {
  id: string;
  source: SourceId;
  topics: Topic[];
  title: Bilingual;
  alternative: Bilingual;
  impact: Bilingual;
  cost: Cost;
}

export const guidance: Guidance[] = [
  {
    id: "ventilation",
    source: "epa-indoor",
    topics: ["ventilation", "indoor"],
    cost: "free",
    title: bi(
      "Compare outdoor conditions before airing the room",
      "कमरे की खिड़की खोलने से पहले बाहरी हवा देखें",
    ),
    alternative: bi(
      "If outdoor air is poor, reduce avoidable smoke inside and keep required combustion ventilation open.",
      "बाहरी हवा ख़राब हो तो अंदर का टाला जा सकने वाला धुआँ घटाएँ और ईंधन वाले उपकरणों की ज़रूरी हवादारी खुली रखें।",
    ),
    impact: bi(
      "Timing ventilation can help limit the entry of outdoor pollution.",
      "हवा बदलने का समय चुनने से बाहर का प्रदूषण अंदर आने को सीमित करने में मदद मिल सकती है।",
    ),
  },
  {
    id: "cooking",
    source: "epa-indoor",
    topics: ["indoor", "ventilation", "routine"],
    cost: "free",
    title: bi(
      "Use an outdoor-vented kitchen exhaust while cooking, if fitted",
      "उपलब्ध हो तो पकाते समय बाहर निकासी वाला एग्जॉस्ट चलाएँ",
    ),
    alternative: bi(
      "If there is no exhaust, use lower-smoke cooking methods and maintain the ventilation required for the appliance.",
      "एग्जॉस्ट न हो तो कम धुएँ वाले तरीके चुनें और उपकरण की ज़रूरी हवादारी बनाए रखें।",
    ),
    impact: bi(
      "Outdoor exhaust captures some cooking pollutants at their source.",
      "बाहर निकासी वाला एग्जॉस्ट खाना पकाने के कुछ प्रदूषकों को स्रोत पर निकालता है।",
    ),
  },
  {
    id: "smoke",
    source: "ncdc-india",
    topics: ["indoor", "routine", "community"],
    cost: "free",
    title: bi(
      "Skip incense, mosquito coils and other avoidable burning indoors",
      "घर में अगरबत्ती, मच्छर कॉइल और अनावश्यक जलाना टालें",
    ),
    alternative: bi(
      "Choose a smoke-free practice for the shared room and tell everyone using it.",
      "साझा कमरे के लिए धुएँ से मुक्त तरीका चुनें और उपयोग करने वालों को बताएँ।",
    ),
    impact: bi(
      "Removing a source avoids the smoke it would release indoors.",
      "स्रोत हटाने से उसका धुआँ घर में निकलने से बचता है।",
    ),
  },
  {
    id: "filter",
    source: "epa-filter",
    topics: ["indoor"],
    cost: "purchase",
    title: bi(
      "Check the particle cleaner’s room-size rating and filter condition",
      "कण फ़िल्टर की उपयुक्त कमरे की क्षमता और फ़िल्टर की हालत देखें",
    ),
    alternative: bi(
      "Start with removing smoke sources if equipment is outside the household budget.",
      "उपकरण बजट से बाहर हो तो पहले धुएँ के स्रोत हटाएँ।",
    ),
    impact: bi(
      "Appropriately sized filtration can reduce airborne particles in the room it serves.",
      "उपयुक्त क्षमता का फ़िल्टर उस कमरे की हवा में कण घटा सकता है।",
    ),
  },
  {
    id: "activity",
    source: "airnow-aqi",
    topics: ["exercise", "routine", "general", "winter"],
    cost: "free",
    title: bi(
      "Match outdoor exertion to the latest local air advisory",
      "बाहरी मेहनत को ताज़ा स्थानीय वायु परामर्श के अनुरूप रखें",
    ),
    alternative: bi(
      "On heavily polluted days, move strenuous exercise inside to a cleaner space or postpone it.",
      "बहुत प्रदूषण वाले दिन कठिन व्यायाम किसी साफ़ अंदरूनी जगह करें या टालें।",
    ),
    impact: bi(
      "Shorter or less intense outdoor activity can reduce the amount of polluted air inhaled.",
      "कम समय या हल्की बाहरी गतिविधि से साँस में जाने वाली प्रदूषित हवा घट सकती है।",
    ),
  },
  {
    id: "school",
    source: "airnow-school",
    topics: ["school", "exercise", "routine"],
    cost: "free",
    title: bi(
      "Agree on an indoor backup for school sport or play",
      "स्कूल के खेल के लिए अंदर की वैकल्पिक जगह तय करें",
    ),
    alternative: bi(
      "When outdoor activity continues, ask staff about shorter sessions, breaks and the school advisory.",
      "यदि गतिविधि बाहर हो तो छोटे सत्र, विराम और स्कूल के परामर्श के बारे में पूछें।",
    ),
    impact: bi(
      "An adapted session changes the time and effort spent in polluted outdoor air.",
      "बदली हुई गतिविधि प्रदूषित बाहरी हवा में बिताया समय और मेहनत बदलती है।",
    ),
  },
  {
    id: "route",
    source: "who-mobility",
    topics: ["travel", "school", "exercise", "routine"],
    cost: "free",
    title: bi(
      "Choose a feasible route or waiting point away from heavy traffic",
      "भारी ट्रैफ़िक से दूर संभव रास्ता या प्रतीक्षा की जगह चुनें",
    ),
    alternative: bi(
      "If the route is fixed, reduce waiting near running engines and consider a shorter outdoor leg.",
      "रास्ता तय हो तो चालू इंजनों के पास प्रतीक्षा घटाएँ और बाहर का हिस्सा छोटा रखने की संभावना देखें।",
    ),
    impact: bi(
      "Distance from traffic can change exposure along a journey. No personal dose is measured.",
      "ट्रैफ़िक से दूरी यात्रा में प्रदूषण से संपर्क बदल सकती है। व्यक्तिगत खुराक का मापन नहीं हुआ है।",
    ),
  },
  {
    id: "pool",
    source: "epa-travel",
    topics: ["travel", "impact", "community", "routine"],
    cost: "variable",
    title: bi(
      "Share an existing car journey when it replaces a separate drive",
      "अलग कार यात्रा सचमुच टलती हो तो मौजूदा सफ़र साझा करें",
    ),
    alternative: bi(
      "If schedules do not align, combine errands or use accessible transit when practical.",
      "समय न मिले तो कामों को एक सफ़र में जोड़ें या सुविधाजनक होने पर सुलभ सार्वजनिक परिवहन चुनें।",
    ),
    impact: bi(
      "An avoided vehicle trip can reduce fuel use and emissions. Detours and occupancy affect the result.",
      "एक वाहन यात्रा टलने पर ईंधन उपयोग और उत्सर्जन घट सकते हैं। अतिरिक्त रास्ता और यात्री संख्या असर बदलते हैं।",
    ),
  },
  {
    id: "trips",
    source: "epa-travel",
    topics: ["impact", "travel", "routine"],
    cost: "free",
    title: bi(
      "Group errands around a trip you already need to make",
      "ज़रूरी यात्रा के साथ आसपास के काम जोड़ें",
    ),
    alternative: bi(
      "If the trip cannot change, compare a shared option for the next flexible journey.",
      "यह यात्रा बदलना संभव न हो तो अगली लचीली यात्रा के लिए साझा विकल्प देखें।",
    ),
    impact: bi(
      "Vehicle distance changes only when the new arrangement removes driving after extra detours.",
      "अतिरिक्त चक्कर जोड़ने के बाद सचमुच कम गाड़ी चली हो तभी वाहन दूरी घटती है।",
    ),
  },
  {
    id: "idling",
    source: "epa-idling",
    topics: ["community", "school", "travel"],
    cost: "free",
    title: bi(
      "Ask parked drivers at the gate to switch off when safe",
      "गेट पर खड़े चालकों से सुरक्षित होने पर इंजन बंद करने को कहें",
    ),
    alternative: bi(
      "Where an engine must stay on for safety, move the waiting point away from people and air intakes if permitted.",
      "जहाँ सुरक्षा के लिए इंजन चालू रखना ज़रूरी हो, अनुमति मिलने पर प्रतीक्षा की जगह लोगों और वायु प्रवेश से दूर रखें।",
    ),
    impact: bi(
      "Less unnecessary idling reduces exhaust during the waiting period.",
      "बेवजह इंजन चालू रहने का समय घटने से प्रतीक्षा के दौरान निकास धुआँ घटता है।",
    ),
  },
  {
    id: "waste",
    source: "who-waste",
    topics: ["community", "winter"],
    cost: "variable",
    title: bi(
      "Arrange collection for leaves and rubbish before they accumulate",
      "पत्तियाँ और कचरा जमा होने से पहले संग्रह की व्यवस्था करें",
    ),
    alternative: bi(
      "Ask the municipal service about a missed pickup and share its verified contact locally.",
      "संग्रह छूटने पर नगर सेवा से पूछें और स्थानीय रूप से उसका सत्यापित संपर्क साझा करें।",
    ),
    impact: bi(
      "Avoiding open burning prevents the smoke that burn would produce.",
      "खुले में जलाना टालने से उस जलने का धुआँ उत्पन्न नहीं होता।",
    ),
  },
  {
    id: "inversion",
    source: "delhi-winter",
    topics: ["winter"],
    cost: "free",
    title: bi(
      "Look at wind and mixing conditions alongside winter emissions",
      "सर्दियों के उत्सर्जन के साथ हवा और मिश्रण की स्थिति समझें",
    ),
    alternative: bi(
      "For a particular episode, check a local agency’s analysis and the latest advisory.",
      "किसी ख़ास घटना के लिए स्थानीय एजेंसी का विश्लेषण और ताज़ा परामर्श देखें।",
    ),
    impact: bi(
      "Calm conditions can allow emissions from multiple sources to linger. A single source cannot be assigned from AQI.",
      "शांत हवा में कई स्रोतों का उत्सर्जन ठहर सकता है। केवल AQI से किसी एक स्रोत की पहचान नहीं होती।",
    ),
  },
  {
    id: "forecast",
    source: "cams-air",
    topics: ["general", "exercise", "ventilation", "winter", "routine"],
    cost: "free",
    title: bi(
      "Recheck the forecast before a flexible outdoor task",
      "लचीले बाहरी काम से पहले पूर्वानुमान फिर देखें",
    ),
    alternative: bi(
      "When hourly estimates are missing, check local advisories and keep an indoor backup.",
      "घंटों के अनुमान उपलब्ध न हों तो स्थानीय परामर्श देखें और अंदर का विकल्प रखें।",
    ),
    impact: bi(
      "Comparing forecast hours helps with timing. It cannot establish a universally safe window.",
      "अनुमानित घंटों की तुलना समय चुनने में मदद करती है। इससे सभी के लिए सुरक्षित समय तय नहीं होता।",
    ),
  },
];

const vocabulary: Record<Topic, RegExp> = {
  indoor:
    /indoors?|purif|filter|cook|incense|kitchen|smoke at home|धुआँ|धुआं|प्यूरी|रसोई|अगरबत्ती|घर की हवा|फ़िल्टर|फिल्टर/iu,
  ventilation: /ventilat|air out|window|airing|हवादार|खिड़की|खिडकी|हवा बदल/iu,
  school: /school|child|kids|playground|बच्च|स्कूल|विद्यालय/iu,
  exercise:
    /exercis|walk|jog|sport|outdoor work|run outside|work outside|सैर|टहल|व्यायाम|बाहर काम|दौड़/iu,
  travel:
    /commut|travel|bik|cycl|bus|metro|drive|ride|transport|सफ़र|सफर|परिवहन|साइकिल|मेट्रो|बस से|गाड़ी/iu,
  impact:
    /impact|saving|carpool|emission|footprint|what difference|असर|बचत|उत्सर्जन|कारपूल|फ़र्क|फर्क/iu,
  community:
    /communit|societ|apartment building|campus|neighbou?rhood|resident.+association|समुदाय|सोसाइटी|मोहल्ल|परिसर|सामुदायिक/iu,
  winter:
    /winter|inversion|why.+smog|smog.+worse|सर्दि|सर्दी|स्मॉग क्यों|धुंध क्यों/iu,
  routine: /routine|daily plan|schedule|दिनचर्या|दैनिक|समयसारणी|दिन की योजना/iu,
  general: /air quality|pollution|aqi|air today|प्रदूषण|हवा/iu,
};
export function topicsFor(text: string): Topic[] {
  return (Object.keys(vocabulary) as Topic[]).filter((key) =>
    vocabulary[key].test(text),
  );
}
export function availableGuidance(
  topics: Topic[],
  profile: {
    budget?: string;
    purifier?: boolean;
    household?: string;
    transit?: boolean;
  },
  country: string,
) {
  const weighted = guidance.flatMap((guide, index) => {
    if (
      guide.id === "filter" &&
      (profile.budget === "zero" || profile.budget === "low") &&
      !profile.purifier
    )
      return [];
    if (guide.source === "ncdc-india" && !/^(india|भारत|in)$/i.test(country))
      return [];
    let score = topics.reduce(
      (sum, topic, i) =>
        sum + (guide.topics.includes(topic) ? Math.max(1, 6 - i) : 0),
      0,
    );
    if (!score) return [];
    if (guide.topics[0] === topics[0]) score += 2;
    if (
      guide.id === "school" &&
      ["children", "multigenerational"].includes(profile.household ?? "")
    )
      score++;
    return [{ guide, score, index }];
  });
  return weighted
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, 6)
    .map((item) => item.guide);
}
export const evidenceFor = (item: Guidance, lang: Lang) =>
  references[item.source].guidance[lang];
