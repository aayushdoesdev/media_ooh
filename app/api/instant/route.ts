import { instantAgent } from "../../lib/instant-agent";
export const dynamic = "force-dynamic";

// Instant's AI agent (docs/v35-instant-agent.md): GET says whether it is switched on; POST answers a conversation with
// listing codes from the catalogue. Same-origin only, size- and rate-limited, about 12 seconds at most; nothing is stored.
export function GET(request: Request) { return instantAgent(request); }
export function POST(request: Request) { return instantAgent(request); }
