// v40: file storage for uploads (photos, documents, the home opening video), with the shape of Cloudflare R2 that the
// routes were written against, so they did not change:
//   put(key, body, { httpMetadata: { contentType } }), get(key, { range: { offset, length } }) -> { body } | null,
//   delete(key).
// On Vercel it is Vercel Blob (BLOB_READ_WRITE_TOKEN, set when Blob storage is connected to the project). On this
// computer without that token, files go to .data/uploads (gitignored), so the admin works offline.
// The Blob objects are stored under unguessable names (a random id) and the site reads them here, server-side, in the
// routes that check who may see them. A file the administrator uploads directly (lib/direct-upload.ts) is the only
// case where a Blob address reaches a browser: the administrator's own, during that upload.
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

export type BucketBody = Blob | ArrayBuffer | Uint8Array | ReadableStream | string;
export type BucketObject = { body: ReadableStream<Uint8Array> };
export interface Bucket {
  put(key: string, body: BucketBody, options?: { httpMetadata?: { contentType?: string } }): Promise<void>;
  get(key: string, options?: { range?: { offset: number; length: number } }): Promise<BucketObject | null>;
  delete(key: string): Promise<void>;
  /** v40: the stored size, or null when there is no such object (used to check direct uploads). */
  head(key: string): Promise<{ size: number } | null>;
  /** v40: a short-lived address the browser can fetch the object from directly (Blob's CDN), when the bucket has one. */
  signedUrl?(key: string): Promise<string | null>;
}

const SAFE_KEY = /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,300}$/;
function checkKey(key: string) {
  if (!SAFE_KEY.test(key) || key.includes("..")) throw new Error("Invalid storage key");
  return key;
}
const toBlob = async (body: BucketBody, type?: string) => body instanceof Blob ? body : new Blob([body instanceof ReadableStream ? await new Response(body).arrayBuffer() : body as BlobPart], { type });
const stream = (bytes: Uint8Array): ReadableStream<Uint8Array> => new Blob([bytes as BlobPart]).stream();

/** This computer, without a Blob token: .data/uploads. */
function diskBucket(): Bucket {
  const root = path.join(process.cwd(), ".data", "uploads");
  const at = (key: string) => path.join(root, ...checkKey(key).split("/"));
  return {
    async put(key, body) {
      const file = at(key); await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, new Uint8Array(await (await toBlob(body)).arrayBuffer()));
    },
    async get(key, options) {
      let bytes: Uint8Array;
      try { bytes = new Uint8Array(await readFile(at(key))); } catch { return null; }
      const range = options?.range;
      return { body: stream(range ? bytes.subarray(range.offset, range.offset + range.length) : bytes) };
    },
    async delete(key) { await rm(at(key), { force: true }); },
    async head(key) { try { return { size: (await stat(at(key))).size }; } catch { return null; } },
  };
}

/** v40: the Blob store's access. New Vercel Blob stores are private (AD Media's is), and every file is served through
 *  this site's own routes, so private is the default; set BLOB_ACCESS=public for a store created as public. */
export const blobAccess = (): "public" | "private" => process.env.BLOB_ACCESS === "public" ? "public" : "private";

const SIGNED_HOURS = 6;
const signed = new Map<string, { url: string; reuseUntil: number }>();

/** Vercel Blob. Objects are stored under their key (no random suffix); head() finds an object's address. */
function blobBucket(token: string): Bucket {
  const sdk = () => import("@vercel/blob");
  const find = async (key: string) => {
    const { head } = await sdk();
    try { return await head(checkKey(key), { token }); } catch { return null; }
  };
  return {
    async put(key, body, options) {
      const { put } = await sdk(), contentType = options?.httpMetadata?.contentType;
      await put(checkKey(key), await toBlob(body, contentType), { access: blobAccess(), token, contentType, addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 });
    },
    async get(key, options) {
      const found = await find(key); if (!found) return null;
      const range = options?.range;
      // v40: a private blob is read with the store's token (the SDK's get() does the same); a public one ignores it.
      const headers: Record<string, string> = { authorization: `Bearer ${token}` };
      if (range) headers.range = `bytes=${range.offset}-${range.offset + range.length - 1}`;
      const response = await fetch(found.url, { headers });
      if (!response.ok || !response.body) return null;
      return { body: response.body };
    },
    async delete(key) {
      const found = await find(key); if (!found) return;
      const { del } = await sdk(); await del(found.url, { token });
    },
    async head(key) { const found = await find(key); return found ? { size: found.size } : null; },
    // v40: the opening video is fetched by the browser straight from Blob's CDN (byte ranges and all) instead of every
    // byte passing through a function, which was slow enough on a cold start for the opening to give up. A private
    // object gets a signed address valid for SIGNED_HOURS; it is reused for half that time.
    async signedUrl(key) {
      const access = blobAccess();
      if (access === "public") return (await find(key))?.url ?? null;
      const now = Date.now(), cachedUrl = signed.get(key);
      if (cachedUrl && cachedUrl.reuseUntil > now) return cachedUrl.url;
      try {
        const { issueSignedToken, presignUrl } = await sdk(), validUntil = now + SIGNED_HOURS * 3600_000;
        const grant = await issueSignedToken({ token, pathname: checkKey(key), operations: ["get"], validUntil });
        const { presignedUrl } = await presignUrl(grant, { operation: "get", pathname: checkKey(key), access, validUntil });
        signed.set(key, { url: presignedUrl, reuseUntil: now + SIGNED_HOURS * 1800_000 });
        return presignedUrl;
      } catch { return null; }
    },
  };
}

let cached: { token: string | undefined; bucket: Bucket } | null = null;
let testBucket: Bucket | null = null;
/** For the tests only: use this bucket (null: back to normal). */
export function setTestBucket(bucket: Bucket | null) { testBucket = bucket; }
/** The bucket for this environment (Vercel Blob when its token is set, else this computer's disk). */
/** On Vercel without Blob connected there is no storage (the routes then answer 503 "File storage is not available"). */
/** v40: nor on a computer that uses the shared Neon database without Blob: the file would be saved on that computer only,
 *  while the shared database pointed every other copy of the site at it (an opening video that plays nowhere else). */
export function storage(): Bucket | undefined {
  if (testBucket) return testBucket;
  const token = process.env.BLOB_READ_WRITE_TOKEN || undefined;
  if (!token && (process.env.VERCEL || process.env.DATABASE_URL)) return undefined;
  if (!cached || cached.token !== token) cached = { token, bucket: token ? blobBucket(token) : diskBucket() };
  return cached.bucket;
}

/** v40: why uploads are refused here, in words the administrator can act on (the upload routes answer 503 with it). */
export function storageUnavailable(): string {
  if (process.env.VERCEL) return "Uploads are not available: Vercel Blob storage is not connected to this deployment. In Vercel, open Storage, connect the Blob store to this project for Production and Preview, then redeploy.";
  return "Uploads are switched off on this computer: it uses the shared Neon database but not Vercel Blob, so the file would be saved on this computer only. Upload on the Vercel site, or add BLOB_READ_WRITE_TOKEN to .env.local.";
}
