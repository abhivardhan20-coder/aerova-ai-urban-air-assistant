import { z } from "zod";
import type { SourceId } from "@/knowledge/base";
import type { WeekAssignment } from "./community";

const controls =
  /[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g;
export const clean = (value: string) =>
  value.normalize("NFC").replace(controls, " ").replace(/\s+/g, " ").trim();
const line = (max: number, min = 0) =>
  z.string().max(max).transform(clean).pipe(z.string().min(min));
const optionalLine = line(40).optional();
const clock = z
  .string()
  .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  .optional();
export const focusKinds = ["planner", "travel", "impact", "community"] as const;
export type FocusKind = (typeof focusKinds)[number];
export type ScenarioFacts = Record<string, string | number | boolean>;
export const requestSchema = z.strictObject({
  question: line(1000, 2),
  lang: z.enum(["en", "hi"]).default("en"),
  mode: z.enum(["live", "demo"]).default("live"),
  location: z.object({
    name: line(100, 1),
    region: line(100),
    country: line(100),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    timezone: z
      .string()
      .max(80)
      .regex(/^[A-Za-z0-9_+\-/]+$/)
      .refine((value) => {
        try {
          new Intl.DateTimeFormat("en", { timeZone: value });
          return true;
        } catch {
          return false;
        }
      }),
  }),
  profile: z
    .object({
      household: optionalLine,
      lifestyle: optionalLine,
      transport: optionalLine,
      budget: optionalLine,
      home: optionalLine,
      fuel: optionalLine,
      ventilation: optionalLine,
      exhaust: z.boolean().optional(),
      purifier: z.boolean().optional(),
      transit: z.boolean().optional(),
      sensitive: z.boolean().optional(),
      householdSize: z.number().int().min(1).max(100).optional(),
      workStart: clock,
      workEnd: clock,
      schoolTime: clock,
    })
    .default({}),
  history: z
    .array(
      z.strictObject({
        role: z.enum(["user", "assistant"]),
        text: line(500, 1),
      }),
    )
    .max(6)
    .default([]),
  focus: z
    .strictObject({
      kind: z.enum(focusKinds),
      facts: z
        .record(
          z.string().regex(/^[\p{L}][\p{L}\p{N}_ -]{0,40}$/u),
          z.union([
            line(160),
            z.number().finite().min(-1e10).max(1e10),
            z.boolean(),
          ]),
        )
        .refine((facts) => Object.keys(facts).length <= 20)
        .optional(),
    })
    .optional(),
});
export type AssistantRequest = z.infer<typeof requestSchema>;
export type Origin = "gemini" | "lmstudio" | "ollama" | "urgent" | "guidance";
export type DataQuality = "modelled" | "sample" | "stale" | "unavailable";
export type FallbackReason =
  | "provider-unavailable"
  | "unconfigured"
  | "unverified-output"
  | "medical"
  | "offline";
export interface SourceView {
  id: SourceId;
  title: string;
  organization: string;
  url: string;
}
export interface PresentedAction {
  id: string;
  title: string;
  reason: string;
  note: string;
  source: SourceId;
  cost: string;
}
export interface Answer {
  summary: string;
  environmentalContext: string;
  userConstraints: string[];
  actions: PresentedAction[];
  healthConsiderations: string;
  environmentalImpact: string;
  cost: string;
  alternatives: string[];
  limitations: string[];
  sources: SourceView[];
  quality: DataQuality;
  week?: WeekAssignment[];
}
export interface AssistantResult {
  answer: Answer;
  origin: Origin;
  reason?: FallbackReason;
}
