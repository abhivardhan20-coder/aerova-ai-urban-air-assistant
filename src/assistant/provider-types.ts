import type { Lang, SourceId } from "@/knowledge/base";
import type { WeekAssignment } from "./community";
export interface ProviderInput {
  language: Lang;
  question: string;
  recent: { role: "user" | "assistant"; text: string }[];
  city: string;
  country: string;
  environment: {
    quality: string;
    currentUsAqi: number | null;
    category: string;
    relativeForecast: string | null;
  };
  preferences: Record<string, string | boolean>;
  scenario: Record<string, string | boolean>;
  guidance: {
    id: string;
    source: SourceId;
    action: string;
    evidence: string;
  }[];
  adaptations: { id: string; text: string }[];
  week?: { id: string; task: string }[];
}
export interface AIProvider {
  name: "gemini" | "lmstudio" | "ollama";
  generate: (context: ProviderInput, repair: boolean) => Promise<unknown>;
}
export interface ModelPlan {
  actions: { id: string; source: string; note: string; adaptation?: string }[];
  week?: WeekAssignment[];
}
