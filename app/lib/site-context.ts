import { z } from "zod";

// Road and building context for the 3D tour.
//
// The geometry comes from OpenStreetMap (ODbL) and is stored in a compact local
// frame: metres east (x) and metres north (z) of the site's map pin, flattened
// as [x0, z0, x1, z1, ...]. It is saved only by the administrator, so a visitor
// can never plant geometry in the shared cache.

export const CONTEXT_MAX_BYTES = 600_000;
const metres = z.number().finite().min(-3000).max(3000);
const path = z.array(metres).min(4).max(800).refine(values => values.length % 2 === 0, "Coordinates must be x,z pairs");

export const contextPayload = z.object({
  v: z.literal(1),
  origin: z.object({ lat: z.number().finite().min(-90).max(90), lng: z.number().finite().min(-180).max(180) }).strict(),
  radius: z.number().int().min(50).max(1000),
  fetchedAt: z.string().datetime(),
  source: z.literal("openstreetmap"),
  roads: z.array(z.object({
    k: z.string().max(24), w: z.number().finite().min(1).max(60), p: path,
    n: z.string().max(120).optional(), o: z.boolean().optional(), b: z.boolean().optional(),
  }).strict()).max(900),
  buildings: z.array(z.object({ h: z.number().finite().min(1).max(600), e: z.boolean(), p: path }).strict()).max(2500),
  rails: z.array(z.object({ p: path }).strict()).max(200),
  areas: z.array(z.object({ k: z.enum(["water", "green"]), p: path }).strict()).max(300).optional(),
}).strict();
export type ContextPayload = z.infer<typeof contextPayload>;

export const contextSaveInput = z.object({
  lat: z.number().finite().min(-90).max(90), lng: z.number().finite().min(-180).max(180),
  payload: contextPayload,
}).strict();

/** Sites that share a source pin share one cached context. Five decimals is about one metre. */
export function contextKey(lat: number, lng: number): string {
  return `${lat.toFixed(5)},${lng.toFixed(5)}`;
}
