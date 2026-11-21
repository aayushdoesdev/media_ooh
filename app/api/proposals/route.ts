import { desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { proposals } from "../../../db/schema";
import { assertSelectable } from "../../lib/catalogue";
import { proposalInput } from "../../lib/domain";
import { authenticated, body, json, route, sameOrigin } from "../../lib/http";
export const dynamic = "force-dynamic";
export async function GET() { return route(async () => {
  const { user } = await authenticated();
  const records = await getDb().select().from(proposals).where(eq(proposals.userId, user.userId)).orderBy(desc(proposals.createdAt)).all();
  return json({ proposals: records.map(({ userId: _owner, ...proposal }) => proposal) });
}); }
export async function POST(request: Request) { return route(async () => {
  sameOrigin(request); const { user } = await authenticated();
  const input = await body(request, proposalInput); await assertSelectable(input.siteIds);
  const proposal = { ...input, budget: input.budget ?? null, status: "submitted", id: crypto.randomUUID(), createdAt: new Date().toISOString() };
  await getDb().insert(proposals).values({ ...proposal, userId: user.userId }).run();
  return json({ proposal }, 201);
}); }
