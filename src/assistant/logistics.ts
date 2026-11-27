import type { Lang } from "@/knowledge/base";

// A closed planning vocabulary permits new sentences, including participants, schedules,
// backups and coordination. Scientific, medical, financial and measurement terms belong
// to the evidence renderer, never this generated sentence.
const enWords = new Set(
  (
    "a an the this that these those your our their its my you they we it everyone someone who which any each other another all both one together available existing usual optional flexible shared private publicly privately accessible agreed preferred written printed short backup alternate alternative simple next first last same local weekly daily early later nearby " +
    "and or to with for from in on at of by as if when while before after during around ahead then so can could may is are be has have you’re there s " +
    "ask agree arrange assign bring call check choose collect compare confirm coordinate discuss draft find gather identify keep list make mark meet message note pick plan prepare record remind review schedule select set share talk update use verify write down tell decide pick contact reserve " +
    "group groups household households family families parent parents child children adult adults school teacher teachers staff student students driver drivers passenger passengers coordinator coordinators team teams colleague colleagues coworker coworkers volunteer volunteers neighbor neighbors neighbour neighbours building office society campus residents committee caretaker " +
    "activity activities arrangement arrangements availability board budget calendar campaign checklist collection commute commutes contact contacts conversation copy costs day days departure details driver duties duty errand errands evening fallback gate goal group hour hours household journey journeys list location meeting meetings message messages morning notice note notices option options participant participants pickup dropoff drop-off place places point points poster priorities priority reminder reminders resource resources responsibility responsibilities ride rides role roles room rooms roster route routes routine routines run runs schedule schedules school shift shifts sign signs spot spots start step steps stop stops supplies task tasks timing time times timetable trip trips travel turn turns walking week weekday weekend work workday window windows indoor indoors"
  ).split(/\s+/),
);
const hiWords = new Set(
  (
    "अपने अपनी अपना हमारे हमारी आपका आपकी आपके मेरे कोई सभी साथ मिलकर मौजूदा उपलब्ध साझा निजी पसंदीदा सुलभ वैकल्पिक अगली अगला अगले पहले बाद रोज़ रोज दैनिक साप्ताहिक पास आसान एक ही अलग हर अन्य तय तैयारी " +
    "के की का में पर से को और या लिए तक साथ अगर जब फिर तो भी ताकि कर करें लीजिए लें रखें दें भेजें पूछें बताएँ बताएं चुनें चुनिए मिलें लिखें लिख तय कीजिए देखें जाँचें जांचें बाँटें बांटें पक्का साझा चर्चा सहमत समन्वय अनुरोध पुष्टि व्यवस्था तैयार याद समीक्षा योजना बनाएँ बनाएं जोड़ें जोड़ें दर्ज इकट्ठा " +
    "परिवार परिवारों घर समूह समूहों सदस्य सदस्यों अभिभावक अभिभावकों माता पिता बच्चे बच्चों स्कूल शिक्षक शिक्षकों कर्मचारी कर्मचारियों चालक चालकों यात्री यात्रियों समन्वयक टीम दल सहकर्मी सहकर्मियों स्वयंसेवक स्वयंसेवकों पड़ोसी पड़ोसियों सोसाइटी परिसर कार्यालय निवासी निवासियों प्रबंधन गार्ड " +
    "यात्रा यात्राओं सफ़र सफर पिकअप बैठक बैठकों काम कामों समय जगह स्थान वाहन सवारी विकल्प विकल्पों भूमिका भूमिकाएँ भूमिकाएं प्राथमिकता दिन दिनों हफ़्ते हफ्ते सप्ताह सुबह शाम पाली शिफ्ट सूची कार्यसूची काम कार्य संसाधन साधन बजट विवरण रास्ता मार्ग सूचना सूचनापट्ट संदेश संपर्क कार्यक्रम दिनचर्या कागज़ संकेत तारीख जिम्मेदारी ज़िम्मेदारी जिम्मेदारियाँ ज़िम्मेदारियाँ व्यवस्था समयसारणी सुझाव योजना योजनाएँ तैयारी कमरे द्वार गेट प्रतीक्षा गतिविधि गतिविधियाँ घर वापसी वैकल्पिक"
  )
    .normalize("NFC")
    .split(/\s+/),
);
const enAction =
  /\b(?:ask|agree|arrange|assign|bring|call|check|choose|collect|compare|confirm|coordinate|discuss|draft|find|gather|identify|keep|list|make|mark|meet|message|note|pick|plan|prepare|record|remind|review|schedule|select|set|share|talk|update|use|verify|write|tell|decide|contact|reserve)\b/i;
const hiAction =
  /(?:करें|कीजिए|देखें|पूछें|भेजें|लें|रखें|तय|जानें|बताएँ|बताएं|चुनें|जाँचें|जांचें|लिखें|मिलें|बाँटें|बांटें|बनाएँ|बनाएं|दें)/u;
export function approvedNote(note: string, lang: Lang) {
  const checked = note.normalize("NFC").trim();
  if (
    !checked ||
    checked.length > 180 ||
    /[^\p{L}\p{M}\s.,'’!।–-]/u.test(checked)
  )
    return "";
  const tokens =
    checked.toLowerCase().match(/[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu) ?? [];
  if (tokens.length < 3 || tokens.length > 34) return "";
  const words = lang === "hi" ? hiWords : enWords;
  return tokens.every((t) => words.has(t)) &&
    (lang === "hi" ? hiAction : enAction).test(checked)
    ? checked
    : "";
}
