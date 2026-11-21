import { route } from "../../../lib/http";
import { publicConfig } from "../../../lib/marketplace";
export const dynamic = "force-dynamic";

// Browser-visible configuration: which map engine to load and how to reach the team.
export async function GET() { return route(async () => Response.json(await publicConfig(), {
  headers: { "Cache-Control": "public, max-age=60", "X-Content-Type-Options": "nosniff" },
})); }
