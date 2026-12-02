// v40 (Vercel + Neon port, docs/v40-vercel-neon.md): sign-in is a password login with a signed session cookie.
// Before v40 the user came from the oai-authenticated-user-* headers that the hosted ChatGPT Sites platform added.
// Off that platform anyone can send those headers, so they are no longer read at all. The function names are kept so
// the routes did not change.
//   * /login takes ADMIN_PASSWORD and sets the ad_session cookie: HttpOnly, SameSite=Lax, 7 days, signed with
//     SESSION_SECRET (HMAC-SHA256). Without both settings nobody can sign in.
//   * The signed-in user is the administrator: id "admin", email the first ADMIN_OWNER_EMAIL (or admin@admedia.local).
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export type ChatGPTUser = {
  userId: string;
  displayName: string;
  email: string;
  fullName: string | null;
};

export const SESSION_COOKIE = "ad_session";
export const SESSION_DAYS = 7;
const SIGN_IN_PATH = "/login";
const SIGN_OUT_PATH = "/api/auth/logout";

const encoder = new TextEncoder();
const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromBase64url = (text: string) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), char => char.charCodeAt(0));

function sessionSecret(): string | null {
  const secret = process.env.SESSION_SECRET || "";
  return secret.length >= 16 ? secret : null;
}
async function hmac(secret: string, text: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(text)));
}
function sameBytes(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index++) difference |= a[index] ^ b[index];
  return difference === 0;
}

/** Whether sign-in is set up on this server (both settings present). */
export function signInConfigured() { return Boolean(process.env.ADMIN_PASSWORD && sessionSecret()); }

/** Compares a typed password with ADMIN_PASSWORD in constant time. */
export async function passwordMatches(password: string): Promise<boolean> {
  const expected = process.env.ADMIN_PASSWORD || "", secret = sessionSecret();
  if (!expected || !secret || !password) return false;
  return sameBytes(await hmac(secret, `password:${password}`), await hmac(secret, `password:${expected}`));
}

/** The administrator's identity, as carried in the session. */
export function administrator(): ChatGPTUser {
  const email = (process.env.ADMIN_OWNER_EMAIL || "").split(",").map(value => value.trim()).find(Boolean) || "admin@admedia.local";
  return { userId: "admin", displayName: "Administrator", email, fullName: null };
}

/** A signed session value for this user, valid for SESSION_DAYS. */
export async function sessionToken(user: { userId: string; email: string }, now = Date.now()): Promise<string> {
  const secret = sessionSecret();
  if (!secret) throw new Error("SESSION_SECRET is not set (16 characters or more)");
  const payload = base64url(encoder.encode(JSON.stringify({ u: user.userId, e: user.email, x: now + SESSION_DAYS * 86400000 })));
  return `${payload}.${base64url(await hmac(secret, payload))}`;
}

async function readSession(token: string): Promise<ChatGPTUser | null> {
  const secret = sessionSecret(), [payload, signature, extra] = token.split(".");
  if (!secret || !payload || !signature || extra !== undefined) return null;
  try {
    if (!sameBytes(fromBase64url(signature), await hmac(secret, payload))) return null;
    const data = JSON.parse(new TextDecoder().decode(fromBase64url(payload))) as { u?: unknown; e?: unknown; x?: unknown };
    if (typeof data.u !== "string" || typeof data.e !== "string" || typeof data.x !== "number" || data.x < Date.now()) return null;
    return { userId: data.u, displayName: data.u === "admin" ? "Administrator" : data.e, email: data.e, fullName: null };
  } catch { return null; }
}

export function sessionCookie(token: string, secure: boolean) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure ? "; Secure" : ""}`;
}
export function clearedSessionCookie(secure: boolean) {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}`;
}

export async function getChatGPTUser(): Promise<ChatGPTUser | null> {
  const cookie = (await headers()).get("cookie") || "";
  const token = cookie.split(";").map(part => part.trim()).find(part => part.startsWith(`${SESSION_COOKIE}=`))?.slice(SESSION_COOKIE.length + 1);
  return token ? readSession(token) : null;
}

export async function requireChatGPTUser(returnTo: string): Promise<ChatGPTUser> {
  const user = await getChatGPTUser();
  if (user) return user;
  redirect(chatGPTSignInPath(returnTo));
}

export function chatGPTSignInPath(returnTo: string): string {
  return `${SIGN_IN_PATH}?next=${encodeURIComponent(safeRelativeReturnPath(returnTo))}`;
}

export function chatGPTSignOutPath(returnTo = "/"): string {
  return `${SIGN_OUT_PATH}?return_to=${encodeURIComponent(safeRelativeReturnPath(returnTo))}`;
}

export function safeRelativeReturnPath(value: string): string {
  if (!value.startsWith("/") || value.startsWith("//") || /[\r\n\\]/.test(value)) return "/";
  let url: URL;
  try { url = new URL(value, "https://app.local"); } catch { return "/"; }
  if (url.origin !== "https://app.local") return "/";
  if (url.pathname === SIGN_IN_PATH || url.pathname === SIGN_OUT_PATH) return "/";
  return `${url.pathname}${url.search}${url.hash}`;
}
