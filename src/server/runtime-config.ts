const settings = [
  "AEROVA_AI_PROVIDER",
  "GEMINI_API_KEY",
  "GEMINI_MODEL",
  "LM_STUDIO_MODEL",
  "OLLAMA_MODEL",
  "OPEN_METEO_API_KEY",
  "AEROVA_FORECAST_ORIGIN",
] as const;

type Setting = (typeof settings)[number];
export type RuntimeConfig = Readonly<Partial<Record<Setting, string>>>;

export function readRuntimeConfig(
  bindings?: Readonly<Record<string, unknown>>,
): RuntimeConfig {
  const source =
    bindings ?? (typeof process === "undefined" ? {} : process.env);
  const config: Partial<Record<Setting, string>> = {};
  for (const key of settings) {
    const value = source[key];
    if (typeof value === "string") config[key] = value;
  }
  return config;
}
