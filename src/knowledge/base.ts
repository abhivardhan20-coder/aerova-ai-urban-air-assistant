export type Lang = "en" | "hi";
export type Bilingual = Readonly<Record<Lang, string>>;
export const bi = (en: string, hi: string): Bilingual => ({ en, hi });

interface Reference {
  topic: string;
  organization: string;
  title: Bilingual;
  url: string;
  published: string | null;
  geography: string;
  guidance: Bilingual;
  limitation: Bilingual;
}

export const retrieved = "2026-11-26";
export const references = {
  "airnow-aqi": {
    topic: "activity",
    organization: "AirNow / US EPA",
    title: bi("Understanding US AQI", "अमेरिकी AQI को समझें"),
    url: "https://www.airnow.gov/aqi/aqi-basics/",
    published: null,
    geography: "United States AQI scale",
    guidance: bi(
      "Higher US AQI categories call for more caution with outdoor activity, especially for sensitive groups.",
      "अमेरिकी AQI की श्रेणी बढ़ने पर बाहर की गतिविधियों में अधिक सावधानी ज़रूरी है, विशेषकर संवेदनशील लोगों के लिए।",
    ),
    limitation: bi(
      "Categories describe area-wide outdoor air. Personal exposure can differ.",
      "श्रेणी क्षेत्र की बाहरी हवा बताती है। व्यक्तिगत संपर्क अलग हो सकता है।",
    ),
  },
  "airnow-school": {
    topic: "school",
    organization: "AirNow / US EPA",
    title: bi(
      "Outdoor activity guidance for schools",
      "स्कूल में बाहरी गतिविधि का मार्गदर्शन",
    ),
    url: "https://document.airnow.gov/air-quality-and-outdoor-guidance-for-schools.pdf",
    published: "2014-08",
    geography: "United States AQI scale",
    guidance: bi(
      "Adjust duration, intensity and location of school activities as pollution worsens. Take more breaks and follow school guidance.",
      "प्रदूषण बढ़ने पर स्कूल की गतिविधि का समय, तीव्रता और स्थान बदलें। अधिक विराम लें और स्कूल के निर्देश देखें।",
    ),
    limitation: bi(
      "Families should check current school arrangements and local advisories.",
      "परिवार स्कूल की मौजूदा व्यवस्था और स्थानीय सूचना की पुष्टि करें।",
    ),
  },
  "epa-indoor": {
    topic: "indoor",
    organization: "US EPA",
    title: bi("Improving indoor air quality", "घर के अंदर हवा की गुणवत्ता"),
    url: "https://www.epa.gov/indoor-air-quality-iaq/improving-indoor-air-quality",
    published: null,
    geography: "General household guidance, United States",
    guidance: bi(
      "Remove indoor pollution sources when possible. Kitchen exhaust vented outdoors removes pollutants near their source. Consider outdoor pollution when choosing when to ventilate.",
      "जहाँ संभव हो, घर के अंदर प्रदूषण के स्रोत घटाएँ। बाहर निकलने वाला रसोई एग्जॉस्ट स्रोत के पास से प्रदूषक निकालता है। हवा बदलते समय बाहरी प्रदूषण देखें।",
    ),
    limitation: bi(
      "Preserve required combustion ventilation. An outdoor estimate does not measure indoor air.",
      "ईंधन वाले उपकरणों के लिए ज़रूरी हवादारी बनाए रखें। बाहरी अनुमान से कमरे की हवा नहीं मापी जाती।",
    ),
  },
  "epa-filter": {
    topic: "filtration",
    organization: "US EPA",
    title: bi(
      "Air cleaners and air filters in the home",
      "घर के एयर क्लीनर और फ़िल्टर",
    ),
    url: "https://www.epa.gov/indoor-air-quality-iaq/air-cleaners-and-air-filters-home",
    published: "2018-08",
    geography: "General household guidance, United States",
    guidance: bi(
      "Room-sized particle filtration can supplement source control and ventilation. A particle filter does not remove all gases.",
      "कमरे के आकार का कण फ़िल्टर स्रोत नियंत्रण और हवादारी में मदद कर सकता है। कण फ़िल्टर सभी गैसें नहीं हटाता।",
    ),
    limitation: bi(
      "Performance depends on airflow, room size and maintenance. No personal risk reduction can be inferred.",
      "असर हवा के प्रवाह, कमरे के आकार और रखरखाव पर निर्भर है। इससे किसी व्यक्ति के जोखिम में कमी नहीं निकाली जा सकती।",
    ),
  },
  "ncdc-india": {
    topic: "smog",
    organization: "NCDC India",
    title: bi(
      "Public health advisory on air pollution",
      "वायु प्रदूषण पर जनस्वास्थ्य परामर्श",
    ),
    url: "https://ncdc.mohfw.gov.in/wp-content/uploads/2024/05/2-Public-Health-Advisory-on-Air-Pollution-and-Health-2021-Revised.pdf",
    published: "2021",
    geography: "India",
    guidance: bi(
      "Avoid smoke from burning waste, leaves, incense and mosquito coils. On polluted days, limit strenuous activity and avoid busy roadside areas where possible.",
      "कचरा, पत्तियाँ, अगरबत्ती और मच्छर कॉइल जलाने के धुएँ से बचें। अधिक प्रदूषण में कठिन गतिविधि घटाएँ और संभव हो तो व्यस्त सड़क से दूरी रखें।",
    ),
    limitation: bi(
      "The Indian advisory uses its own AQI. Only its qualitative guidance is used here.",
      "भारतीय परामर्श में अलग AQI है। यहाँ केवल सामान्य व्यावहारिक सलाह ली गई है।",
    ),
  },
  "who-mobility": {
    topic: "travel",
    organization: "WHO Europe",
    title: bi(
      "Personal actions to reduce air pollution exposure",
      "वायु प्रदूषण से संपर्क घटाने के व्यक्तिगत उपाय",
    ),
    url: "https://www.who.int/europe/publications/i/item/WHO-EURO-2024-9115-48887-72806",
    published: "2024-02-02",
    geography: "WHO European Region, with context-dependent transfer",
    guidance: bi(
      "The location and timing of physical activity, a route away from heavy traffic and the duration of exposure can matter for inhaled pollution.",
      "शारीरिक गतिविधि का स्थान और समय, भारी ट्रैफ़िक से दूर रास्ता और संपर्क की अवधि, साँस में जाने वाले प्रदूषण को प्रभावित कर सकते हैं।",
    ),
    limitation: bi(
      "Feasibility, exertion and local conditions vary. A route or cabin cannot be assigned a personal exposure level from city AQI.",
      "व्यवहार्यता, मेहनत और स्थानीय स्थिति बदलती है। शहर के AQI से यात्रा के व्यक्तिगत संपर्क का स्तर नहीं निकलता।",
    ),
  },
  "epa-travel": {
    topic: "transport",
    organization: "US EPA",
    title: bi("Reducing vehicle pollution", "वाहनों से प्रदूषण घटाना"),
    url: "https://www.epa.gov/transportation-air-pollution-and-climate-change/what-you-can-do-reduce-pollution-vehicles-and",
    published: null,
    geography: "Transport principles, United States",
    guidance: bi(
      "Combining trips, sharing rides and using suitable transit can reduce vehicle use and fuel consumption.",
      "कामों को एक यात्रा में जोड़ने, साथ सफ़र करने और उपलब्ध सार्वजनिक परिवहन से वाहन और ईंधन का उपयोग घट सकता है।",
    ),
    limitation: bi(
      "Benefits depend on replacing an actual vehicle trip, occupancy and detours. Local air quality depends on many sources.",
      "लाभ इस पर निर्भर है कि सचमुच वाहन यात्रा टली या नहीं, कितने यात्री थे और कितना अतिरिक्त रास्ता था। स्थानीय हवा के कई स्रोत हैं।",
    ),
  },
  "desnz-travel": {
    topic: "transport",
    organization: "UK DESNZ",
    title: bi(
      "UK greenhouse gas reporting factors, 2026",
      "यूके ग्रीनहाउस गैस रिपोर्टिंग गुणक, 2026",
    ),
    url: "https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026",
    published: "2026",
    geography: "United Kingdom fleet and grid",
    guidance: bi(
      "Operational transport comparisons need distance, occupancy and mode-specific factors with consistent boundaries.",
      "यात्रा के परिचालन उत्सर्जन की तुलना के लिए दूरी, सवारियाँ और समान दायरे के साधन-विशिष्ट गुणक चाहिए।",
    ),
    limitation: bi(
      "UK fleet and electricity factors may differ from local vehicles and generation.",
      "यूके के वाहन और बिजली गुणक स्थानीय वाहनों और बिजली उत्पादन से अलग हो सकते हैं।",
    ),
  },
  "epa-idling": {
    topic: "community",
    organization: "US EPA",
    title: bi(
      "Reducing idling at school gates",
      "स्कूल के गेट पर बेवजह इंजन चालू रखना घटाएँ",
    ),
    url: "https://www.epa.gov/dera/school-bus-idle-reduction",
    published: "2026-08-28",
    geography: "School transport, United States",
    guidance: bi(
      "Vehicles idling beside pickup areas and air intakes emit exhaust nearby. Ask parked drivers to switch off when safe and allowed.",
      "पिकअप और हवा खींचने वाली जगह के पास खड़े चालू वाहनों से वहीं धुआँ निकलता है। सुरक्षित और अनुमत होने पर खड़े वाहन का इंजन बंद करने को कहें।",
    ),
    limitation: bi(
      "Drivers must follow operating, safety, accessibility and local requirements.",
      "चालक संचालन, सुरक्षा, सुगम्यता और स्थानीय नियमों का पालन करें।",
    ),
  },
  "who-waste": {
    topic: "community",
    organization: "WHO",
    title: bi(
      "Open waste burning and health",
      "खुले में कचरा जलाना और स्वास्थ्य",
    ),
    url: "https://www.who.int/publications/i/item/B09367",
    published: "2025-07-17",
    geography: "Global",
    guidance: bi(
      "Open waste burning releases harmful air pollutants. Organize collection and locally available disposal options.",
      "खुले में कचरा जलाने से हानिकारक प्रदूषक निकलते हैं। स्थानीय संग्रह और निपटान की व्यवस्था करें।",
    ),
    limitation: bi(
      "Collection services and municipal reporting channels vary.",
      "संग्रह सेवाएँ और नगर निकाय की शिकायत व्यवस्था अलग-अलग हो सकती हैं।",
    ),
  },
  "delhi-winter": {
    topic: "winter",
    organization: "India Meteorological Department / MAUSAM",
    title: bi(
      "Winter inversions and mixing depth in Delhi",
      "दिल्ली में सर्दियों की प्रतिलोम परत और मिश्रण की ऊँचाई",
    ),
    url: "https://mausamjournal.imd.gov.in/index.php/MAUSAM/article/view/3091",
    published: "1979-10-01",
    geography: "Delhi, India",
    guidance: bi(
      "A shallow mixing layer and weak winds during winter can allow emissions to accumulate near the ground.",
      "सर्दियों में हवा के मिश्रण की उथली परत और धीमी हवा उत्सर्जन को ज़मीन के पास जमा होने दे सकती हैं।",
    ),
    limitation: bi(
      "This is a seasonal mechanism. The present episode needs local weather and emissions analysis.",
      "यह मौसमी प्रक्रिया है। आज के कारण तय करने के लिए स्थानीय मौसम और उत्सर्जन का विश्लेषण चाहिए।",
    ),
  },
  "nhs-urgent": {
    topic: "urgent",
    organization: "NHS",
    title: bi(
      "When breathing problems need emergency care",
      "कब साँस की परेशानी में आपात सहायता लें",
    ),
    url: "https://www.nhs.uk/symptoms/shortness-of-breath/",
    published: "2024-01-30",
    geography: "General warning signs, United Kingdom",
    guidance: bi(
      "Severe breathing difficulty or chest pain can need emergency assessment. Call local emergency services promptly.",
      "साँस लेने में गंभीर कठिनाई या सीने में दर्द के लिए तुरंत आपात जाँच की ज़रूरत हो सकती है। स्थानीय आपात सेवा से संपर्क करें।",
    ),
    limitation: bi(
      "Use the emergency service for your actual location.",
      "अपनी वास्तविक जगह की आपात सेवा से संपर्क करें।",
    ),
  },
  "cams-air": {
    topic: "forecast",
    organization: "Open-Meteo / CAMS",
    title: bi(
      "Air quality model and forecast",
      "वायु गुणवत्ता मॉडल और पूर्वानुमान",
    ),
    url: "https://open-meteo.com/en/docs/air-quality-api",
    published: null,
    geography: "Model coverage varies by region",
    guidance: bi(
      "Modelled outdoor fields and hourly forecasts describe an area and have uncertainty.",
      "मॉडल-आधारित बाहरी आँकड़े और प्रति घंटे पूर्वानुमान एक क्षेत्र का अनुमान हैं। इनमें अनिश्चितता रहती है।",
    ),
    limitation: bi(
      "Street conditions and indoor air can differ from a model grid cell.",
      "सड़क और घर के अंदर की हवा मॉडल के क्षेत्र से अलग हो सकती है।",
    ),
  },
} satisfies Record<string, Reference>;

export type SourceId = keyof typeof references;
export function sourceView(id: SourceId, lang: Lang) {
  const ref = references[id];
  return {
    id,
    title: ref.title[lang],
    organization: ref.organization,
    url: ref.url,
  };
}
