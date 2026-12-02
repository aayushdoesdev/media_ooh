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
      await put(checkKey(key), await toBlob(body, contentType), { access: "public", token, contentType, addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 });
    },
    async get(key, options) {
      const found = await find(key); if (!found) return null;
      const range = options?.range;
      const response = await fetch(found.url, range ? { headers: { range: `bytes=${range.offset}-${range.offset + range.length - 1}` } } : {});
      if (!response.ok || !response.body) return null;
      return { body: response.body };
    },
    async delete(key) {
      const found = await find(key); if (!found) return;
      const { del } = await sdk(); await del(found.url, { token });
    },
    async head(key) { const found = await find(key); return found ? { size: found.size } : null; },
  };
}

let cached: { token: string | undefined; bucket: Bucket } | null = null;
let testBucket: Bucket | null = null;
/** For the tests only: use this bucket (null: back to normal). */
export function setTestBucket(bucket: Bucket | null) { testBucket = bucket; }
/** The bucket for this environment (Vercel Blob when its token is set, else this computer's disk). */
/** On Vercel without Blob connected there is no storage (the routes then answer 503 "File storage is not available"). */
export function storage(): Bucket | undefined {
  if (testBucket) return testBucket;
  const token = process.env.BLOB_READ_WRITE_TOKEN || undefined;
  if (!token && process.env.VERCEL) return undefined;
  if (!cached || cached.token !== token) cached = { token, bucket: token ? blobBucket(token) : diskBucket() };
  return cached.bucket;
}
