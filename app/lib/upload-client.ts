// v40: the browser side of uploads. Files up to 4 MB are sent to the route as a form, as before. Larger files, where
// Vercel Blob is connected, are stored directly in Blob (Vercel refuses request bodies over about 4.5 MB) and the route is
// then asked to register them (lib/direct-upload.ts). Returns the request to send to the upload route.
const DIRECT_FROM = 4 * 1024 * 1024;
const PREFIX = { hero: "hero/", file: "inventory/" } as const;
let available: Promise<boolean> | null = null;

const directAvailable = () => available ??= fetch("/api/admin/blob-upload", { credentials: "same-origin" })
  .then(async response => response.ok ? await response.json() as { available?: boolean } : {}).then((data: { available?: boolean }) => Boolean(data.available)).catch(() => false);

const extension = (name: string) => {
  const value = name.toLowerCase().split(".").pop() || "";
  return value === "jpeg" ? "jpg" : value === "m4v" ? "mp4" : value.replace(/[^a-z0-9]/g, "").slice(0, 5);
};

export async function uploadRequest(file: File, kind: keyof typeof PREFIX): Promise<RequestInit> {
  if (file.size > DIRECT_FROM && await directAvailable()) {
    const key = `${PREFIX[kind]}${crypto.randomUUID()}.${extension(file.name)}`;
    const { upload } = await import("@vercel/blob/client");
    const contentType = file.type || (extension(file.name) === "glb" ? "model/gltf-binary" : "application/octet-stream");
    await upload(key, file, { access: "public", handleUploadUrl: "/api/admin/blob-upload", clientPayload: kind, contentType, multipart: file.size > 8 * 1024 * 1024 });
    return { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, name: file.name, mimeType: file.type }) };
  }
  const form = new FormData();
  form.append("file", file);
  return { method: "POST", body: form };
}
