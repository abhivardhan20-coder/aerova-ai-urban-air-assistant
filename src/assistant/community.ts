import {
  bi,
  references,
  type Bilingual,
  type Lang,
  type SourceId,
} from "@/knowledge/base";

export const groups = {
  apartment: bi("Apartment society", "अपार्टमेंट सोसाइटी"),
  association: bi("Residents’ association", "निवासी संघ"),
  school: bi("School", "स्कूल"),
  campus: bi("College campus", "कॉलेज परिसर"),
  office: bi("Office", "कार्यालय"),
  neighborhood: bi("Neighborhood group", "मोहल्ला समूह"),
};
export const priorities = {
  idling: bi("Engine-off pickup", "पिकअप पर इंजन बंद"),
  rides: bi("Shared travel", "साझा यात्रा"),
  waste: bi("Waste collection", "कचरा संग्रह"),
  awareness: bi("Pollution awareness", "प्रदूषण जागरूकता"),
};
export const budgets = {
  zero: bi("No purchases", "बिना खरीद"),
  low: bi("Small budget", "सीमित बजट"),
  flexible: bi("Flexible budget", "लचीला बजट"),
};
export interface CommunityInputs {
  group: keyof typeof groups;
  focus: keyof typeof priorities;
  budget: keyof typeof budgets;
  members: number;
  drivers: number;
  occupancy: number;
  distance: number;
  days: number;
}
export const initialCommunity: CommunityInputs = {
  group: "apartment",
  focus: "idling",
  budget: "low",
  members: 100,
  drivers: 20,
  occupancy: 2,
  distance: 5,
  days: 3,
};
export function projectCarpool({
  members,
  drivers,
  occupancy,
  distance,
  days,
}: CommunityInputs) {
  if (
    ![members, drivers, occupancy, days].every(Number.isInteger) ||
    members < 1 ||
    members > 10000 ||
    drivers < 0 ||
    drivers > members ||
    occupancy < 2 ||
    occupancy > 8 ||
    days < 1 ||
    days > 7 ||
    !Number.isFinite(distance) ||
    distance <= 0 ||
    distance > 300
  )
    return null;
  const cars = Math.ceil(drivers / occupancy);
  const carsAvoided = drivers - cars;
  const tripsAvoided = carsAvoided * 2 * days;
  return {
    cars,
    carsAvoided,
    tripsAvoided,
    kmAvoided: Math.round(tripsAvoided * distance * 100) / 100,
  };
}

export const taskIds = [
  "brief",
  "map",
  "idling",
  "rides",
  "waste",
  "room",
  "review",
] as const;
export type TaskId = (typeof taskIds)[number];
export const teamIds = [
  "coordinator",
  "volunteers",
  "travel",
  "facilities",
] as const;
export type TeamId = (typeof teamIds)[number];
export interface WeekAssignment {
  task: TaskId;
  team: TeamId;
}
interface Task {
  title: Bilingual;
  activity: Bilingual;
  resources: Bilingual;
  benefit: Bilingual;
  source: SourceId;
  team: TeamId;
}
const tasks: Record<TaskId, Task> = {
  brief: {
    title: bi(
      "Open with a local air briefing",
      "स्थानीय हवा की जानकारी साझा करें",
    ),
    activity: bi(
      "Share the latest local advisory, its AQI standard and the time it was issued. Invite participants to choose an indoor backup.",
      "ताज़ा स्थानीय परामर्श, उसका AQI मानक और जारी होने का समय साझा करें। अंदर का वैकल्पिक स्थान तय करें।",
    ),
    resources: bi(
      "Existing noticeboard or message group",
      "मौजूदा सूचनापट्ट या संदेश समूह",
    ),
    benefit: bi(
      "Everyone can plan from the same dated advice.",
      "सभी एक ही समयांकित परामर्श से योजना बना सकते हैं।",
    ),
    source: "airnow-aqi",
    team: "coordinator",
  },
  map: {
    title: bi(
      "Walk through the pickup area",
      "पिकअप क्षेत्र की व्यवस्था देखें",
    ),
    activity: bi(
      "Check where people queue and where engines run. Agree on an accessible waiting point away from exhaust where practical.",
      "देखें लोग कहाँ इंतज़ार करते हैं और इंजन कहाँ चालू रहते हैं। जहाँ संभव हो, धुएँ से दूर सुलभ प्रतीक्षा स्थान तय करें।",
    ),
    resources: bi(
      "Site sketch and volunteer time",
      "स्थान का खाका और स्वयंसेवक समय",
    ),
    benefit: bi(
      "A better waiting point can reduce time spent close to exhaust.",
      "बेहतर प्रतीक्षा स्थान से निकास धुएँ के पास बिताया समय घट सकता है।",
    ),
    source: "who-mobility",
    team: "facilities",
  },
  idling: {
    title: bi("Try an engine-off pickup", "पिकअप पर इंजन बंद रखने की पहल करें"),
    activity: bi(
      "Brief drivers to turn off parked engines when safe and permitted. Keep loading and accessibility needs in the plan.",
      "सुरक्षित और अनुमत होने पर खड़े वाहन का इंजन बंद करने की जानकारी दें। चढ़ने-उतरने और सुगम्यता की ज़रूरतें ध्यान में रखें।",
    ),
    resources: bi(
      "Reusable sign and a gate volunteer",
      "दोबारा इस्तेमाल योग्य संकेत और गेट स्वयंसेवक",
    ),
    benefit: bi(
      "Less unnecessary idling means less exhaust while drivers wait.",
      "बेवजह चालू इंजन घटने पर प्रतीक्षा के समय का धुआँ घटता है।",
    ),
    source: "epa-idling",
    team: "travel",
  },
  rides: {
    title: bi("Pilot a shared journey", "साझा यात्रा का परीक्षण करें"),
    activity: bi(
      "Invite volunteers with matching schedules to coordinate privately. Count separate drives replaced and record extra detours.",
      "मिलते समय वाले इच्छुक लोगों को निजी रूप से समन्वय करने दें। टली अलग कार यात्राएँ और अतिरिक्त चक्कर दर्ज करें।",
    ),
    resources: bi(
      "An opt-in coordinator and a trip tally",
      "इच्छुक समन्वयक और यात्रा गणना",
    ),
    benefit: bi(
      "Replacing a car trip can reduce vehicle distance and fuel use.",
      "कार यात्रा बदलने से वाहन दूरी और ईंधन उपयोग घट सकते हैं।",
    ),
    source: "epa-travel",
    team: "travel",
  },
  waste: {
    title: bi(
      "Confirm the waste collection route",
      "कचरा संग्रह की व्यवस्था पक्की करें",
    ),
    activity: bi(
      "Confirm leaf and rubbish pickup with the local service. Tell participants where missed collections can be reported.",
      "स्थानीय सेवा से पत्तियों और कचरे का संग्रह तय करें। बताएँ कि छूटा हुआ संग्रह कहाँ दर्ज किया जा सकता है।",
    ),
    resources: bi(
      "Verified collection schedule and contact",
      "सत्यापित संग्रह समय और संपर्क",
    ),
    benefit: bi(
      "Reliable collection helps prevent open burning and its smoke.",
      "भरोसेमंद संग्रह खुले में जलाना और उससे निकलता धुआँ रोकने में मदद करता है।",
    ),
    source: "who-waste",
    team: "facilities",
  },
  room: {
    title: bi(
      "Prepare an indoor meeting option",
      "अंदर की वैकल्पिक बैठक तैयार करें",
    ),
    activity: bi(
      "Check an accessible indoor space for smoke sources and required ventilation. Use it for flexible gatherings on poor-air days.",
      "सुलभ अंदरूनी जगह में धुएँ के स्रोत और ज़रूरी हवादारी जाँचें। ख़राब हवा वाले दिन लचीली बैठक वहाँ रखें।",
    ),
    resources: bi(
      "An available room and facilities contact",
      "उपलब्ध कमरा और रखरखाव संपर्क",
    ),
    benefit: bi(
      "An indoor alternative gives participants a way to shorten outdoor time.",
      "अंदर का विकल्प प्रतिभागियों का बाहर का समय घटाने में मदद करता है।",
    ),
    source: "epa-indoor",
    team: "facilities",
  },
  review: {
    title: bi("Report what actually changed", "देखें कि वास्तव में क्या बदला"),
    activity: bi(
      "Tally completed tasks, replaced trips and reported obstacles. Share the totals without personal details and agree on next week’s changes.",
      "पूरे काम, टली यात्राएँ और बताई कठिनाइयाँ गिनें। व्यक्तिगत जानकारी के बिना कुल साझा करें और अगला बदलाव तय करें।",
    ),
    resources: bi(
      "Anonymous tally and the checklist",
      "बिना नाम की गणना और सूची",
    ),
    benefit: bi(
      "The group can distinguish recorded behavior from projected benefits.",
      "समूह दर्ज व्यवहार और अनुमानित लाभ अलग समझ सकता है।",
    ),
    source: "epa-travel",
    team: "coordinator",
  },
};
function owners(group: CommunityInputs["group"]): Record<TeamId, Bilingual> {
  const school = group === "school" || group === "campus";
  return {
    coordinator: school
      ? bi("School or campus coordinator", "स्कूल या परिसर समन्वयक")
      : group === "office"
        ? bi("Office coordinator", "कार्यालय समन्वयक")
        : bi("Residents’ coordinator", "निवासी समन्वयक"),
    volunteers: school
      ? bi("Staff and family volunteers", "कर्मचारी और परिवार स्वयंसेवक")
      : bi("Community volunteers", "सामुदायिक स्वयंसेवक"),
    travel: school
      ? bi("Transport lead and drivers", "परिवहन प्रभारी और चालक")
      : bi("Volunteer trip coordinator", "स्वयंसेवक यात्रा समन्वयक"),
    facilities: bi("Facilities or site team", "रखरखाव या स्थल दल"),
  };
}
export const weekCatalog = taskIds.map((id) => ({
  id,
  task: tasks[id].title.en,
}));
export function defaultWeek(focus: CommunityInputs["focus"]): WeekAssignment[] {
  const first: TaskId = focus === "awareness" ? "map" : focus;
  return (
    [
      "brief",
      first,
      ...taskIds.filter(
        (id) => id !== "brief" && id !== "review" && id !== first,
      ),
      "review",
    ] as TaskId[]
  ).map((task) => ({ task, team: tasks[task].team }));
}
export function createCommunityWeek(
  inputs: CommunityInputs,
  lang: Lang,
  assignments = defaultWeek(inputs.focus),
) {
  const team = owners(inputs.group);
  return assignments.map(({ task, team: responsible }, index) => {
    const entry = tasks[task];
    const cost =
      inputs.budget !== "zero" && task === "idling"
        ? bi("Optional sign printing", "संकेत छपाई वैकल्पिक")
        : bi("Existing resources", "मौजूदा साधन");
    return {
      id: task,
      day: index + 1,
      title: entry.title[lang],
      activity: entry.activity[lang],
      owner: team[responsible][lang],
      resources: entry.resources[lang],
      cost: cost[lang],
      benefit: entry.benefit[lang],
      source: entry.source,
    };
  });
}
export const projectionAssumption = bi(
  "Each driver currently drives alone on the same return route. Carpool occupancy includes the driver. Extra detours, other trips and changes in local AQI are outside this estimate.",
  "हर चालक अभी एक ही आने-जाने के रास्ते पर अकेले गाड़ी चलाता है। साझा सीटों में चालक शामिल है। अतिरिक्त चक्कर, अन्य यात्राएँ और स्थानीय AQI में बदलाव इस अनुमान में शामिल नहीं हैं।",
);
export function formatCommunityPlan(
  inputs: CommunityInputs,
  week: ReturnType<typeof createCommunityWeek>,
  lang: Lang,
  done: Set<string>,
  city: string,
  briefing?: string,
) {
  const hi = lang === "hi";
  const p = projectCarpool(inputs);
  const lines = [
    hi
      ? "एरोवा • सात दिन की सामुदायिक योजना"
      : "AEROVA • Seven-day community action plan",
    [
      city,
      groups[inputs.group][lang],
      priorities[inputs.focus][lang],
      budgets[inputs.budget][lang],
    ].join(" · "),
    hi
      ? `समूह की इकाइयाँ ${inputs.members}। स्वेच्छा से जुड़े चालक ${inputs.drivers}।`
      : `Group units ${inputs.members}. Participating drivers ${inputs.drivers}.`,
    briefing ?? "",
    ...week.flatMap((d) => [
      "",
      `[${done.has(d.id) ? "✓" : " "}] ${hi ? "दिन" : "Day"} ${d.day} · ${d.title}`,
      d.activity,
      [d.owner, d.resources, d.cost].join(" · "),
      d.benefit,
    ]),
    "",
    p
      ? hi
        ? `साप्ताहिक अनुमान · ${p.tripsAvoided} एकतरफ़ा वाहन यात्राएँ और ${p.kmAvoided} वाहन-किमी टल सकते हैं।`
        : `Weekly projection · ${p.tripsAvoided} one-way car journeys and ${p.kmAvoided} vehicle-km could be avoided.`
      : "",
    hi
      ? `मान्यताएँ · ${inputs.distance} किमी एक तरफ़, हफ़्ते में ${inputs.days} दिन, प्रति साझा वाहन ${inputs.occupancy} लोग।`
      : `Inputs · ${inputs.distance} km one way, ${inputs.days} days each week, ${inputs.occupancy} people per pooled vehicle.`,
    projectionAssumption[lang],
    "",
    hi ? "स्रोत" : "Sources",
    ...Array.from(new Set(week.map((d) => d.source))).map(
      (id) => `${references[id].organization} · ${references[id].url}`,
    ),
  ];
  return lines.join("\n");
}
