import { getChatGPTUser } from "../chatgpt-auth";
import { first, getDb } from "../../db";
import { adminOwner } from "../../db/schema";
import { roleFor } from "./domain";
import { runtime } from "./runtime";
import { ZodError, type ZodTypeAny, type output } from "zod";

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
export function json(data: unknown, status = 200) { return Response.json(data, { status, headers: { "Cache-Control": "private, no-store", "Vary": "Cookie" } }); }
export async function identity() {
  const user = await getChatGPTUser();
  if (!user) throw new HttpError(401, "Sign in to continue");
  return user;
}
export async function getRole(userId: string) {
  const db = getDb();
  let owner = await db.select({ userId: adminOwner.userId }).from(adminOwner).then(first);
  if (!owner && runtime.ADMIN_OWNER_EMAIL) {
    // The allowlist is set by the site owner. Identity comes only from the signed
    // session cookie (v40, app/chatgpt-auth.ts), never a request payload.
    const trustedUser = await getChatGPTUser();
    const allowed = runtime.ADMIN_OWNER_EMAIL.split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
    if (trustedUser?.userId === userId && allowed.includes(trustedUser.email.trim().toLowerCase())) {
      await db.insert(adminOwner).values({ id: 1, userId, createdAt: new Date().toISOString() }).onConflictDoNothing();
      owner = await db.select({ userId: adminOwner.userId }).from(adminOwner).then(first);
    }
  }
  return roleFor(userId, owner?.userId);
}
export async function authenticated(admin = false) {
  const user = await identity();
  const role = await getRole(user.userId);
  if (admin && role !== "admin") throw new HttpError(403, "Administrator access required");
  return { user, role };
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  // v40: behind a proxy (Vercel, `next start`) request.url can name a different host than the browser used, so the
  // browser's Origin is also accepted when it matches the Host the request was sent to (browsers do not let pages set it).
  if (origin && origin !== new URL(request.url).origin) {
    let originHost = "";
    try { originHost = new URL(origin).host; } catch { /* not a URL */ }
    const hosts = [request.headers.get("x-forwarded-host"), request.headers.get("host")].flatMap(value => value ? value.split(",").map(item => item.trim()) : []);
    if (!originHost || !hosts.includes(originHost)) throw new HttpError(403, "Cross-origin requests are not allowed");
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") throw new HttpError(403, "Cross-site requests are not allowed");
}
export async function body<T extends ZodTypeAny>(request: Request, schema: T, maxBytes = 65536): Promise<output<T>> {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new HttpError(415, "Send application/json");
  if (Number(request.headers.get("content-length")) > maxBytes) throw new HttpError(413, "Request is too large");
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "JSON body required");
  const decoder = new TextDecoder(); let bytes = 0, content = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxBytes) { await reader.cancel(); throw new HttpError(413, "Request is too large"); }
    content += decoder.decode(value, { stream: true });
  }
  content += decoder.decode();
  let value: unknown; try { value = JSON.parse(content); } catch { throw new HttpError(400, "Invalid JSON"); }
  return schema.parse(value);
}
export async function route(run: () => Promise<Response>) {
  try { return await run(); } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message }, error.status);
    if (error instanceof ZodError) return json({ error: "Please check the supplied values", fields: error.flatten() }, 400);
    console.error("AD Media API error", error instanceof Error ? error.message : "Unknown error");
    return json({ error: "The service could not complete this request. Please try again." }, 500);
  }
}
export async function secretMatches(provided: string, expected: string) {
  if (!provided || !expected) return false;
  const digest = async (v: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)));
  const [a, b] = await Promise.all([digest(provided), digest(expected)]);
  let difference = 0; for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}
