import { z } from "zod";
import { HttpError } from "@/server/http";
import { isTimeZone } from "./types";

const placeCharacters =
  /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}\p{Zs}\p{Pd}.,’'ʻʼ&()/\u200c\u200d]*$/u;
const placeText = z
  .string()
  .trim()
  .normalize()
  .min(1)
  .max(120)
  .regex(placeCharacters);

export const latitudeSchema = z.number().min(-90).max(90);
export const longitudeSchema = z.number().min(-180).max(180);
export const zoneSchema = z.string().refine(isTimeZone);
export const searchSchema = placeText.min(2).max(80);
export const geocodedCitySchema = z.object({
  name: placeText,
  admin1: placeText.optional(),
  country: placeText.optional(),
  country_code: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .optional(),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  timezone: zoneSchema,
});

const numericParam = z
  .string()
  .max(25)
  .regex(/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/)
  .transform(Number);
export const airQuerySchema = z.strictObject({
  lat: numericParam.pipe(latitudeSchema),
  lon: numericParam.pipe(longitudeSchema),
  mode: z.enum(["live", "demo"]).default("live"),
  name: placeText.optional(),
  timezone: zoneSchema.optional(),
});
export const searchQuerySchema = z.strictObject({ q: searchSchema });

export function parseQuery<T>(request: Request, schema: z.ZodType<T>): T {
  const params = new URL(request.url).searchParams;
  const input: Record<string, string> = Object.create(null);
  if (request.url.length > 1800)
    throw new HttpError(400, "The query is too long.");
  for (const [key, value] of params) {
    if (Object.hasOwn(input, key))
      throw new HttpError(400, "Each query parameter may appear once.");
    input[key] = value;
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    throw new HttpError(400, "Check the location or search parameters.");
  return parsed.data;
}

/** Coarsen both the upstream query and the in-memory cache key to about one kilometre. */
export function roundCoordinate(value: number): number {
  return Math.round(value * 100) / 100;
}
