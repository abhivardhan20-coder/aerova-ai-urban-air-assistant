export type Language = "en" | "hi";
export type Bilingual = Readonly<Record<Language, string>>;
export const bi = (en: string, hi: string): Bilingual => ({ en, hi });

export const objectLike = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export function within(
  value: unknown,
  minimum: number,
  maximum: number,
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= minimum &&
    value <= maximum
  );
}

export const sources = {
  travel:
    "https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026",
  activity: "https://www.airnow.gov/aqi/aqi-basics/",
  schools:
    "https://www.airnow.gov/publications/air-quality-flag-program-getting-started/air-quality-and-outdoor-activity-guidance-for-schools-flag-program/",
  india:
    "https://ncdc.mohfw.gov.in/uploads/pdf/Enclosure%201.%20DO%20letter%20from%20Secretary%2C%20DoHFW%20to%20CS_AP%20Advisory_2025.pdf",
  cooking:
    "https://www.epa.gov/indoor-air-quality-iaq/strategies-improving-indoor-air-quality-while-cooking-infographic",
  particles:
    "https://www.epa.gov/indoor-air-quality-iaq/sources-indoor-particulate-matter-pm",
  filtration:
    "https://www.epa.gov/indoor-air-quality-iaq/guide-air-cleaners-home",
  mould: "https://www.epa.gov/mold/brief-guide-mold-moisture-and-your-home",
  products:
    "https://www.epa.gov/indoor-air-quality-iaq/volatile-organic-compounds-impact-indoor-air-quality",
};
