import { route } from "../../../lib/http";
import { stationOverview } from "../../../lib/marketplace";
export const dynamic = "force-dynamic";

// Station badges for the Stations and trains page (the home page shows the totals): stations with listed media, the administrator's
// "enquiry only" stations, and catalogue totals. Nothing here is private.
export async function GET() { return route(async () => Response.json({ ...(await stationOverview()), generatedAt: new Date().toISOString() }, {
  headers: { "Cache-Control": "public, max-age=60", "X-Content-Type-Options": "nosniff" },
})); }
