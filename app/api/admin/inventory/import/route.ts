import { z } from "zod";
import { authenticated, body, json, route, sameOrigin } from "../../../../lib/http";
import { importInventory, inventoryPreview } from "../../../../lib/inventory-import";
export const dynamic = "force-dynamic";

export async function GET() { return route(async () => {
  await authenticated(true);
  return json(await inventoryPreview());
}); }

export async function POST(request: Request) { return route(async () => {
  sameOrigin(request);
  const { user } = await authenticated(true);
  await body(request, z.object({}).strict(), 1024);
  return json(await importInventory(user.userId));
}); }
