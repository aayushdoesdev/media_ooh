// v40: uploads larger than Vercel's request limit (about 4.5 MB) go straight from the administrator's browser to Vercel
// Blob, under a name the server allowed (api/admin/blob-upload), and the browser then asks the usual upload route to
// register the stored file: { key, name, mimeType } instead of multipart form data. The route checks the stored bytes
// exactly as it checks a form upload, and removes the object if they do not pass. Smaller files still go as forms.
import { z } from "zod";
import { HttpError } from "./http";
import type { Bucket } from "./storage";
import type { ValidUpload } from "./uploads";

/** Where each kind of direct upload may be stored, and how large it may be. */
export const DIRECT_UPLOADS = {
  hero: { prefix: "hero/", maxBytes: 40 * 1024 * 1024, types: ["video/mp4", "video/webm"] },
  file: { prefix: "inventory/", maxBytes: 25 * 1024 * 1024, types: ["image/jpeg", "image/png", "image/webp", "application/pdf", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "model/gltf-binary", "application/octet-stream"] },
} as const;
export type DirectUploadKind = keyof typeof DIRECT_UPLOADS;

const keyPattern = (prefix: string) => new RegExp(`^${prefix}([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\\.([a-z0-9]{2,5})$`);
/** The file id and extension in an allowed key, or null. */
export function parseDirectKey(kind: DirectUploadKind, key: string) {
  const match = keyPattern(DIRECT_UPLOADS[kind].prefix).exec(key);
  return match ? { id: match[1], extension: match[2] } : null;
}

export const stagedInput = z.object({ key: z.string().max(200), name: z.string().min(1).max(300), mimeType: z.string().max(120) }).strict();

/** Checks a file the browser stored directly; on any failure the object is removed and the request refused. */
export async function registerDirectUpload(bucket: Bucket, kind: DirectUploadKind, input: z.infer<typeof stagedInput>,
  validate: (name: string, mime: string, bytes: Uint8Array, size: number) => ValidUpload, wholeFile = false) {
  const parsed = parseDirectKey(kind, input.key);
  if (!parsed) throw new HttpError(400, "Unknown upload");
  const info = await bucket.head(input.key);
  if (!info) throw new HttpError(400, "The uploaded file was not found. Please upload it again.");
  const refuse = async (status: number, message: string): Promise<never> => { await bucket.delete(input.key); throw new HttpError(status, message); };
  if (info.size > DIRECT_UPLOADS[kind].maxBytes) return refuse(413, `The file is larger than ${DIRECT_UPLOADS[kind].maxBytes / 1048576} MB`);
  const object = await bucket.get(input.key, wholeFile ? undefined : { range: { offset: 0, length: Math.min(info.size, 65536) } });
  if (!object) return refuse(400, "The uploaded file could not be read. Please upload it again.");
  const bytes = new Uint8Array(await new Response(object.body).arrayBuffer());
  let validated: ValidUpload;
  try { validated = validate(input.name, input.mimeType, bytes, info.size); }
  catch (error) { return refuse(400, error instanceof Error ? error.message : "Unsupported file"); }
  if (validated.extension !== parsed.extension) return refuse(400, "The file name does not match its contents");
  return { id: parsed.id, objectKey: input.key, size: info.size, validated, name: input.name.replace(/[^a-zA-Z0-9._ -]/g, "_").slice(0, 160) };
}
