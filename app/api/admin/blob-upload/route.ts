// v40: lets the administrator's browser store a large file directly in Vercel Blob (see lib/direct-upload.ts).
// GET says whether direct uploads are available here (only with Blob connected); POST is @vercel/blob's token exchange.
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { DIRECT_UPLOADS, parseDirectKey, type DirectUploadKind } from "../../../lib/direct-upload";
import { authenticated, HttpError, json, route, sameOrigin } from "../../../lib/http";
import { blobAccess, storageUnavailable } from "../../../lib/storage";
const FORM_LIMIT = 4.5 * 1024 * 1024;
export const dynamic = "force-dynamic";

export async function GET() { return route(async () => {
  await authenticated(true);
  // v40: formLimit, on Vercel, is the largest request body it accepts (about 4.5 MB), so the browser can explain a larger
  // file instead of sending it and getting "413 Content Too Large".
  return json({ available: Boolean(process.env.BLOB_READ_WRITE_TOKEN), access: blobAccess(), formLimit: process.env.VERCEL ? FORM_LIMIT : null, reason: process.env.BLOB_READ_WRITE_TOKEN ? null : storageUnavailable() });
}); }

export async function POST(request: Request) { return route(async () => {
  sameOrigin(request);
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) throw new HttpError(503, "Direct uploads need Vercel Blob storage");
  let payload: HandleUploadBody;
  try { payload = await request.json() as HandleUploadBody; } catch { throw new HttpError(400, "JSON body required"); }
  // Only token requests are answered; upload-completed callbacks are not used (the browser registers the file).
  if (payload?.type !== "blob.generate-client-token") throw new HttpError(400, "Unsupported upload event");
  await authenticated(true);
  const result = await handleUpload({
    body: payload, request, token,
    onBeforeGenerateToken: async (pathname, clientPayload) => {
      const kind = clientPayload as DirectUploadKind;
      if (!(kind in DIRECT_UPLOADS) || !parseDirectKey(kind, pathname)) throw new HttpError(400, "Unknown upload");
      const rule = DIRECT_UPLOADS[kind];
      return { allowedContentTypes: [...rule.types], maximumSizeInBytes: rule.maxBytes, addRandomSuffix: false, allowOverwrite: false, validUntil: Date.now() + 10 * 60000 };
    },
  });
  return json(result);
}); }
