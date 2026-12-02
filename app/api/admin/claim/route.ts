import { first, getDb } from "../../../../db";
import { adminOwner } from "../../../../db/schema";
import { claimInput } from "../../../lib/domain";
import { body, HttpError, identity, json, route, sameOrigin, secretMatches } from "../../../lib/http";
import { runtime } from "../../../lib/runtime";
export const dynamic = "force-dynamic";
export async function POST(request: Request) { return route(async () => {
  sameOrigin(request); const user = await identity();
  const { key } = await body(request, claimInput);
  if (!runtime.ADMIN_SETUP_KEY) throw new HttpError(503, "Owner setup is not configured");
  if (!await secretMatches(key, runtime.ADMIN_SETUP_KEY)) throw new HttpError(403, "Invalid owner setup key");
  // A singleton primary key makes concurrent claims atomic. There is no first-visitor grant.
  await getDb().insert(adminOwner).values({ id: 1, userId: user.userId, createdAt: new Date().toISOString() }).onConflictDoNothing();
  const owner = await getDb().select({ userId: adminOwner.userId }).from(adminOwner).then(first);
  if (owner?.userId !== user.userId) throw new HttpError(409, "The administrator has already been assigned");
  return json({ role: "admin" });
}); }
