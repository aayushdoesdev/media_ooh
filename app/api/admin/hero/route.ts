import { authenticated, body, HttpError, json, route, sameOrigin } from "../../../lib/http";
import { deleteHeroVideo, getHeroSettings, heroAdminState, heroChoiceInput, saveHeroSettings } from "../../../lib/hero";
export const dynamic = "force-dynamic";

// v39: the home page's opening (film, one of the uploaded videos, or none). Videos are uploaded to ./video; uploading
// adds one to the library without changing the opening, and PUT here is what makes a choice live.

export async function GET() { return route(async () => {
  await authenticated(true);
  return json(heroAdminState(await getHeroSettings()));
}); }

/** Saves what the home page opens with: { mode: "film" | "none" } or { mode: "video", videoId }. */
export async function PUT(request: Request) { return route(async () => {
  sameOrigin(request);
  const { user } = await authenticated(true);
  const { mode, videoId } = await body(request, heroChoiceInput, 1024);
  const current = await getHeroSettings();
  if (mode === "video" && !current.videos.some(item => item.id === videoId)) throw new HttpError(400, "Choose one of the uploaded videos");
  const next = { ...current, mode, current: mode === "video" ? videoId! : current.current };
  return json(heroAdminState(await saveHeroSettings(next, user.userId)));
}); }

/** Removes one uploaded video (?id=); if it was the opening, the film plays again. */
export async function DELETE(request: Request) { return route(async () => {
  sameOrigin(request);
  const { user } = await authenticated(true);
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const current = await getHeroSettings(), gone = current.videos.find(item => item.id === id);
  if (!gone) throw new HttpError(404, "Video not found");
  const live = current.mode === "video" && current.current === id;
  const saved = await saveHeroSettings({ mode: live ? "film" : current.mode, current: current.current === id ? null : current.current, videos: current.videos.filter(item => item.id !== id) }, user.userId);
  await deleteHeroVideo(gone);
  return json(heroAdminState(saved));
}); }
