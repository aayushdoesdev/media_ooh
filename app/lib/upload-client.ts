// v40: the browser side of uploads. Files up to 4 MB are sent to the route as a form, as before. Larger files, where
// Vercel Blob is connected, are stored directly in Blob (Vercel refuses request bodies over about 4.5 MB) and the route is
// then asked to register them (lib/direct-upload.ts). Returns the request to send to the upload route.
const DIRECT_FROM = 4 * 1024 * 1024;
const PREFIX = { hero: "hero/", file: "inventory/" } as const;
type Direct = { available: boolean; access: "public" | "private"; formLimit: number | null; reason: string | null };
let direct: Promise<Direct> | null = null;

/** Whether this deployment takes large files straight into Blob (asked once; a failed check is asked again next time). */
const directInfo = () => direct ??= fetch("/api/admin/blob-upload", { credentials: "same-origin" })
  .then(async response => {
    if (!response.ok) throw new Error(String(response.status));
    const data = await response.json() as Partial<Direct>;
    return { available: Boolean(data.available), access: data.access === "public" ? "public" as const : "private" as const, formLimit: typeof data.formLimit === "number" ? data.formLimit : null, reason: data.reason ?? null };
  })
  .catch(() => { direct = null; return { available: false, access: "private" as const, formLimit: null, reason: null }; });

const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** v40: the message for an upload the server refused as too large (Vercel's "413 Content Too Large"). */
export const TOO_LARGE = "This file is too large to send to the server directly (the limit here is about 4.5 MB). Larger files need Vercel Blob storage connected to this deployment: in Vercel, open Storage, connect the Blob store for Production and Preview, then redeploy.";

/** v40: the error to show for a failed upload response: the server's own message, or plain words for a 413. */
export function uploadFailure(status: number, message?: unknown) {
  if (typeof message === "string" && message) return message;
  return status === 413 ? TOO_LARGE : "The upload could not be completed. Please try again.";
}

const extension = (name: string) => {
  const value = name.toLowerCase().split(".").pop() || "";
  return value === "jpeg" ? "jpg" : value === "m4v" ? "mp4" : value.replace(/[^a-z0-9]/g, "").slice(0, 5);
};

export async function uploadRequest(file: File, kind: keyof typeof PREFIX): Promise<RequestInit> {
  // v40: an opening video is made "fast start" first (its index moved to the front), so it starts playing sooner.
  if (kind === "hero" && /\.(mp4|m4v)$/i.test(file.name)) {
    const { fastStart } = await import("./faststart");
    const fixed = fastStart(new Uint8Array(await file.arrayBuffer()));
    if (fixed) file = new File([fixed as BlobPart], file.name, { type: file.type || "video/mp4", lastModified: file.lastModified });
  }
  const info = file.size > DIRECT_FROM ? await directInfo() : null;
  // v40: a file Vercel would refuse is explained here, before minutes of uploading end in "413 Content Too Large".
  if (info && !info.available && info.formLimit !== null && file.size > info.formLimit)
    throw new Error(`${file.name} is ${megabytes(file.size)}. ${info.reason ?? TOO_LARGE}`);
  if (info?.available) {
    const key = `${PREFIX[kind]}${crypto.randomUUID()}.${extension(file.name)}`;
    const { upload } = await import("@vercel/blob/client");
    const contentType = file.type || (extension(file.name) === "glb" ? "model/gltf-binary" : "application/octet-stream");
    await upload(key, file, { access: info.access, handleUploadUrl: "/api/admin/blob-upload", clientPayload: kind, contentType, multipart: file.size > 8 * 1024 * 1024 });
    return { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, name: file.name, mimeType: file.type }) };
  }
  const form = new FormData();
  form.append("file", file);
  return { method: "POST", body: form };
}
