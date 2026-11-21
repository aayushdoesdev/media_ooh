import { authenticated, body, json, route, sameOrigin } from "../../../lib/http";
import { DEFAULT_MAP_STYLE, DEFAULT_OVERPASS_ENDPOINT, getSettings, saveSettings, settingsInput } from "../../../lib/marketplace";
import { runtime } from "../../../lib/runtime";
export const dynamic = "force-dynamic";

// Marketplace configuration: map engine key, WhatsApp hand-off number, context source and enquiry-only stations.
async function describe() {
  return {
    settings: await getSettings(),
    defaults: { mapStyleUrl: DEFAULT_MAP_STYLE, overpassEndpoint: DEFAULT_OVERPASS_ENDPOINT },
    // Tells the administrator whether a key was supplied through the host's runtime variables, never the key itself.
    runtimeGoogleKey: Boolean(runtime.GOOGLE_MAPS_BROWSER_KEY),
  };
}
export async function GET() { return route(async () => {
  await authenticated(true);
  return json(await describe());
}); }
export async function PUT(request: Request) { return route(async () => {
  sameOrigin(request);
  const { user } = await authenticated(true);
  await saveSettings(await body(request, settingsInput, 16384), user.userId);
  return json(await describe());
}); }
