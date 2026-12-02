// v35: Instant's AI agent on the full site (Cloudflare Workers). The agent itself is netlify/functions/instant.mjs, so the
// static copy's Netlify Function and this route give the same answers to the same requests; here it gets the catalogue
// from the site's database and the key from the Worker's runtime secrets. It is off until ANTHROPIC_API_KEY is set, and
// the page then stays in search mode (docs/v35-instant-agent.md). Nothing a visitor types is logged or stored.
import { handleInstant } from "../../netlify/functions/instant.mjs";
import { listPublicSites, type PublicSite } from "./marketplace";
import { runtime } from "./runtime";

/** Runtime secrets and settings read here. Set them as environment variables (Vercel: Project → Settings → Environment Variables; locally, .env.local). */
type AgentSecrets = { ANTHROPIC_API_KEY?: string; INSTANT_AGENT_MODEL?: string; INSTANT_AGENT_EFFORT?: string };

// The catalogue is read at most once a minute per isolate, not on every message.
let cached: { at: number; sites: Promise<PublicSite[]> } | null = null;
function catalogue(): Promise<PublicSite[]> {
  if (!cached || Date.now() - cached.at > 60_000) {
    const sites = listPublicSites();
    cached = { at: Date.now(), sites };
    sites.catch(() => { if (cached?.sites === sites) cached = null; });
  }
  return cached.sites;
}

/** GET: `{ available }`. POST `{ turns }`: the agent's answer, or a JSON error status the page treats as "use search mode". */
export function instantAgent(request: Request): Promise<Response> {
  const secrets = runtime as unknown as AgentSecrets;
  return handleInstant(request, {
    env: { apiKey: secrets.ANTHROPIC_API_KEY, model: secrets.INSTANT_AGENT_MODEL, effort: secrets.INSTANT_AGENT_EFFORT },
    loadSites: catalogue,
  });
}
