import { z } from "zod";
import { approvedNote } from "./logistics";
import { taskIds, teamIds } from "./community";
import type { ModelPlan, ProviderInput } from "./provider-types";

const planSchema = z.strictObject({
  actions: z
    .array(
      z.strictObject({
        id: z.string().max(40),
        source: z.string().max(40),
        note: z.string().max(400).optional().default(""),
        adaptation: z.string().max(50).optional(),
      }),
    )
    .min(1)
    .max(3),
  week: z
    .array(z.strictObject({ task: z.enum(taskIds), team: z.enum(teamIds) }))
    .length(7)
    .optional(),
});

export function verifyPlan(
  value: unknown,
  input: ProviderInput,
): ModelPlan | null {
  const parsed = planSchema.safeParse(value);
  if (!parsed.success) return null;
  const plan = parsed.data;
  if (new Set(plan.actions.map((a) => a.id)).size !== plan.actions.length)
    return null;
  if (
    plan.actions.some(
      (a) =>
        !input.guidance.some((g) => g.id === a.id && g.source === a.source),
    )
  )
    return null;
  if (input.week) {
    if (
      !plan.week ||
      new Set(plan.week.map((d) => d.task)).size !== 7 ||
      plan.week[0].task !== "brief" ||
      plan.week[6].task !== "review"
    )
      return null;
  } else if (plan.week) return null;
  return {
    ...plan,
    actions: plan.actions.map((a) => ({
      ...a,
      note: approvedNote(a.note, input.language),
      adaptation: input.adaptations.find((item) => item.id === a.adaptation)
        ?.id,
    })),
  };
}
export function outputSchema(input: ProviderInput) {
  const action = {
    type: "object",
    additionalProperties: false,
    required: ["id", "source", "note", "adaptation"],
    properties: {
      id: { type: "string", enum: input.guidance.map((g) => g.id) },
      source: {
        type: "string",
        enum: [...new Set(input.guidance.map((g) => g.source))],
      },
      note: { type: "string" },
      adaptation: {
        type: "string",
        enum: ["none", ...input.adaptations.map((a) => a.id)],
      },
    },
  };
  const properties: Record<string, unknown> = {
    actions: { type: "array", minItems: 1, maxItems: 3, items: action },
  };
  if (input.week)
    properties.week = {
      type: "array",
      minItems: 7,
      maxItems: 7,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["task", "team"],
        properties: {
          task: { type: "string", enum: taskIds },
          team: { type: "string", enum: teamIds },
        },
      },
    };
  return {
    type: "object",
    additionalProperties: false,
    required: Object.keys(properties),
    properties,
  };
}
