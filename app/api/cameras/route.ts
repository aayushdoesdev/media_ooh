import { first, getDb } from "../../../db";
import { cameras } from "../../../db/schema";
import { assertRealSite } from "../../lib/catalogue";
import { cameraInput } from "../../lib/domain";
import { authenticated, body, HttpError, json, route, sameOrigin } from "../../lib/http";
export const dynamic = "force-dynamic";
export async function POST(request: Request) { return route(async () => {
  sameOrigin(request); await authenticated(true);
  const input = await body(request, cameraInput); await assertRealSite(input.siteId);
  const camera = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString(), lastSeenAt: null, lastCapturedAt: null };
  const inserted = await getDb().insert(cameras).values(camera).onConflictDoNothing().returning({ id: cameras.id }).then(first);
  if (!inserted) throw new HttpError(409, "A camera with that external ID is already registered");
  return json({ camera: { ...camera, status: "disconnected" } }, 201);
}); }
