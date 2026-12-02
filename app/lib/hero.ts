import { eq } from "drizzle-orm";
import { z } from "zod";
import { first, getDb } from "../../db";
import { appSettings, files } from "../../db/schema";
import { runtime } from "./runtime";

// v39: what the home page opens with, chosen by the administrator (Network admin -> Home opening):
//  * "film":  the built-in illustrative film (public/instant), the default;
//  * "video": one of the videos the administrator uploaded (MP4 or WebM, kept in file storage);
//  * "none":  no opening, the clean hero at once.
// Uploaded videos are kept in a small library (MAX_HERO_VIDEOS), so the administrator can try a new one and go back to
// the film or an earlier video. Uploading does not change the opening: only saving a choice does.
// Whatever is chosen, a repeat visit, reduced motion, Save-Data, a slow connection or a link to a section still get the
// clean hero at once (InstantHero.tsx).

export const HERO_MODES = ["film", "video", "none"] as const;
export const MAX_HERO_VIDEOS = 6;
export type HeroMode = (typeof HERO_MODES)[number];
export type HeroVideo = { id: string; name: string; size: number; mimeType: string; uploadedAt: string };
/** `current` is the uploaded video the opening plays when mode is "video". */
export type HeroSettings = { mode: HeroMode; current: string | null; videos: HeroVideo[] };
/** What the home page needs to know. */
export type HeroOpening = { mode: HeroMode; videoUrl: string | null };
/** What the admin panel gets: the settings, with each video's address. */
export type HeroAdminState = { settings: HeroSettings; videos: (HeroVideo & { url: string })[] };

const KEY = "hero";
const video = z.object({ id: z.string().regex(/^[a-zA-Z0-9-]{1,100}$/), name: z.string().max(200), size: z.number().int().nonnegative(), mimeType: z.enum(["video/mp4", "video/webm"]), uploadedAt: z.string() });
const stored = z.object({ mode: z.enum(HERO_MODES), current: z.string().nullable(), videos: z.array(video).max(MAX_HERO_VIDEOS) }).strict();
// The first v39 shape held a single video; it is read as a library of one.
const single = z.object({ mode: z.enum(HERO_MODES), video: video.nullable() }).strict();
export const heroChoiceInput = z.object({ mode: z.enum(HERO_MODES), videoId: z.string().max(100).nullable().optional() }).strict();
const DEFAULT: HeroSettings = { mode: "film", current: null, videos: [] };

/** A choice that points at a missing video is the film. */
const tidy = (settings: HeroSettings): HeroSettings => {
  const current = settings.videos.some(item => item.id === settings.current) ? settings.current : null;
  return { ...settings, current, mode: settings.mode === "video" && !current ? "film" : settings.mode };
};

export async function getHeroSettings(): Promise<HeroSettings> {
  const row = await getDb().select({ value: appSettings.value }).from(appSettings).where(eq(appSettings.key, KEY)).then(first);
  const value = row?.value ?? DEFAULT, parsed = stored.safeParse(value);
  if (parsed.success) return tidy(parsed.data);
  const old = single.safeParse(value);
  if (old.success) return tidy({ mode: old.data.mode, current: old.data.video?.id ?? null, videos: old.data.video ? [old.data.video] : [] });
  return DEFAULT;
}

export async function saveHeroSettings(next: HeroSettings, userId: string): Promise<HeroSettings> {
  const value = tidy(next), now = new Date().toISOString();
  await getDb().insert(appSettings).values({ key: KEY, value, updatedBy: userId, updatedAt: now })
    .onConflictDoUpdate({ target: appSettings.key, set: { value, updatedBy: userId, updatedAt: now } });
  return value;
}

export const heroVideoUrl = (item: Pick<HeroVideo, "id">) => `/api/hero/video/${item.id}`;
export const heroAdminState = (settings: HeroSettings): HeroAdminState => ({ settings, videos: settings.videos.map(item => ({ ...item, url: heroVideoUrl(item) })) });

/** For the home page: the opening to play, and where its video is. Falls back to the film if anything is missing. */
export async function heroOpening(): Promise<HeroOpening> {
  const settings = await getHeroSettings();
  const playing = settings.mode === "video" ? settings.videos.find(item => item.id === settings.current) : undefined;
  if (settings.mode === "video") return playing ? { mode: "video", videoUrl: heroVideoUrl(playing) } : { mode: "film", videoUrl: null };
  return { mode: settings.mode, videoUrl: null };
}

/** Removes an uploaded opening video from file storage and the file list. */
export async function deleteHeroVideo(item: Pick<HeroVideo, "id"> | null | undefined): Promise<void> {
  if (!item) return;
  const db = getDb(), row = await db.select().from(files).where(eq(files.id, item.id)).then(first);
  if (row) { await runtime.BUCKET?.delete(row.objectKey); await db.delete(files).where(eq(files.id, item.id)); }
}
