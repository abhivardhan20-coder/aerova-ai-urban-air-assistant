import type { Language } from "@/domain/shared";
import { aqiCategory } from "@/environment/types";

const appearances = {
  Good: ["अच्छी", "#4b8359", "#e1eedc"],
  Moderate: ["मध्यम", "#765d14", "#fff0b9"],
  "Unhealthy for Sensitive Groups": [
    "संवेदनशील लोगों के लिए अस्वास्थ्यकर",
    "#884e1a",
    "#f7dfb8",
  ],
  Unhealthy: ["अस्वास्थ्यकर", "#8e3f2e", "#f6d8c9"],
  "Very Unhealthy": ["बहुत अस्वास्थ्यकर", "#683e77", "#e9d7eb"],
  Hazardous: ["ख़तरनाक", "#713549", "#f0d4df"],
  Unavailable: ["अनुपलब्ध", "#4b5a54", "#e3e7e2"],
} satisfies Record<
  ReturnType<typeof aqiCategory>,
  [hindi: string, color: string, background: string]
>;

export function aqiDisplay(aqi: number | null, language: Language) {
  const category = aqiCategory(aqi);
  const [hindi, color, background] = appearances[category];
  return { label: language === "hi" ? hindi : category, color, background };
}
