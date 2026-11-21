import { route } from "../../../lib/http";
import { listPublicSites } from "../../../lib/marketplace";
export const dynamic = "force-dynamic";

// Public marketplace catalogue: every listed site, with nothing a visitor should not see.
export async function GET() { return route(async () => {
  const sites = await listPublicSites();
  return Response.json({ sites, total: sites.length, generatedAt: new Date().toISOString() }, {
    headers: { "Cache-Control": "public, max-age=60", "X-Content-Type-Options": "nosniff" },
  });
}); }
