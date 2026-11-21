import { getChatGPTUser } from "../../chatgpt-auth";
import { getRole, json, route } from "../../lib/http";
export const dynamic = "force-dynamic";
export async function GET() { return route(async () => {
  const user = await getChatGPTUser();
  return json({ user, role: user ? await getRole(user.userId) : null });
}); }
