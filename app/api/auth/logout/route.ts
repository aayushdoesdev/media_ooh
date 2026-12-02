// v40: signing out clears the ad_session cookie and returns to a page on this site.
import { clearedSessionCookie, safeRelativeReturnPath } from "../../../chatgpt-auth";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const secure = url.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  return new Response(null, { status: 303, headers: {
    Location: safeRelativeReturnPath(url.searchParams.get("return_to") || "/"),
    "Set-Cookie": clearedSessionCookie(secure), "Cache-Control": "no-store",
  } });
}
