// v40: the administrator signs in with ADMIN_PASSWORD; the answer sets the signed ad_session cookie (app/chatgpt-auth.ts).
import { z } from "zod";
import { getDb } from "../../../../db";
import { adminOwner } from "../../../../db/schema";
import { administrator, passwordMatches, sessionCookie, sessionToken, signInConfigured } from "../../../chatgpt-auth";
import { body, HttpError, json, route, sameOrigin } from "../../../lib/http";
export const dynamic = "force-dynamic";

const loginInput = z.object({ password: z.string().min(1).max(200) }).strict();
const secureRequest = (request: Request) => new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";

export async function POST(request: Request) { return route(async () => {
  sameOrigin(request);
  if (!signInConfigured()) throw new HttpError(503, "Sign-in is not set up on this server yet: ADMIN_PASSWORD and SESSION_SECRET are needed.");
  const { password } = await body(request, loginInput, 1024);
  if (!(await passwordMatches(password))) {
    await new Promise(resolve => setTimeout(resolve, 600)); // slows guessing a little
    throw new HttpError(401, "That password is not right.");
  }
  const user = administrator();
  // The administrator owns the workspace. On a new database this records them as its owner.
  await getDb().insert(adminOwner).values({ id: 1, userId: user.userId, createdAt: new Date().toISOString() }).onConflictDoNothing();
  const response = json({ user });
  response.headers.append("Set-Cookie", sessionCookie(await sessionToken(user), secureRequest(request)));
  return response;
}); }
