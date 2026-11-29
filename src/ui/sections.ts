import { bi } from "@/domain/shared";

export const sectionNames = {
  overview: bi("Overview", "अवलोकन"),
  assistant: bi("AI Assistant", "एआई सहायक"),
  planner: bi("Daily Planner", "दैनिक योजना"),
  indoor: bi("Indoor Air", "घर की हवा"),
  family: bi("Family Care", "परिवार की देखभाल"),
  travel: bi("Sustainable Travel", "टिकाऊ यात्रा"),
  impact: bi("Impact Tracker", "प्रभाव ट्रैकर"),
  community: bi("Community", "समुदाय"),
  settings: bi("Settings", "सेटिंग्स"),
};

export type Section = keyof typeof sectionNames;
export type ToolSection = Exclude<Section, "overview">;

export function isToolSection(value: string): value is ToolSection {
  return value !== "overview" && Object.hasOwn(sectionNames, value);
}

export const toolSections = Object.keys(sectionNames).filter(isToolSection);
