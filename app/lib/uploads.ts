export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export type ValidUpload = { mimeType: string; extension: string };
export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
export const DOCUMENT_MIMES = ["application/pdf", XLSX_MIME];

// Check the bounded ZIP directory without extracting or executing workbook contents.
function isWorkbook(bytes: Uint8Array, size: number): boolean {
  if (bytes.length !== size || size < 22) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let offset = size - 22; offset >= Math.max(0, size - 65557); offset--) {
    if (view.getUint32(offset, true) === 0x06054b50 && offset + 22 + view.getUint16(offset + 20, true) === size) { end = offset; break; }
  }
  if (end < 0 || view.getUint16(end + 4, true) || view.getUint16(end + 6, true)) return false;
  const count = view.getUint16(end + 10, true), directorySize = view.getUint32(end + 12, true);
  let offset = view.getUint32(end + 16, true);
  if (count === 0 || count > 10000 || count !== view.getUint16(end + 8, true) || offset + directorySize !== end) return false;
  const names = new Set<string>();
  for (let index = 0; index < count; index++) {
    if (offset + 46 > end || view.getUint32(offset, true) !== 0x02014b50 || (view.getUint16(offset + 8, true) & 1)) return false;
    const length = view.getUint16(offset + 28, true), extra = view.getUint16(offset + 30, true), comment = view.getUint16(offset + 32, true);
    const local = view.getUint32(offset + 42, true), next = offset + 46 + length + extra + comment;
    if (!length || next > end || local + 30 > offset || view.getUint32(local, true) !== 0x04034b50) return false;
    const name = new TextDecoder().decode(bytes.subarray(offset + 46, offset + 46 + length));
    if (name.includes('..') || name.startsWith('/') || name.includes('\\') || names.has(name) || /vbaproject|activex|embeddings/i.test(name)) return false;
    names.add(name); offset = next;
  }
  return offset === end && names.has('[Content_Types].xml') && names.has('xl/workbook.xml');
}

/** Enforce declared type and signature; documents are served as private downloads. */
export function validateUpload(name: string, mime: string, bytes: Uint8Array, size: number): ValidUpload {
  if (!size || size > MAX_FILE_BYTES) throw new Error("Upload a non-empty file no larger than 25 MB");
  const extension = name.toLowerCase().split(".").pop();
  const starts = (...signature: number[]) => signature.every((value, index) => bytes[index] === value);
  if (extension === "pdf" && mime === "application/pdf" && starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return { mimeType: "application/pdf", extension: "pdf" };
  if (extension === "xlsx" && mime === XLSX_MIME && isWorkbook(bytes, size)) return { mimeType: XLSX_MIME, extension: "xlsx" };
  if ((extension === "jpg" || extension === "jpeg") && mime === "image/jpeg" && starts(0xff, 0xd8, 0xff)) return { mimeType: "image/jpeg", extension: "jpg" };
  if (extension === "png" && mime === "image/png" && starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return { mimeType: "image/png", extension: "png" };
  if (extension === "webp" && mime === "image/webp" && starts(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return { mimeType: "image/webp", extension: "webp" };
  if (extension === "glb" && ["model/gltf-binary", "application/octet-stream", ""].includes(mime) && bytes.length >= 20 && starts(0x67, 0x6c, 0x54, 0x46)) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (view.getUint32(4, true) === 2 && view.getUint32(8, true) === size && view.getUint32(16, true) === 0x4e4f534a && view.getUint32(12, true) + 20 <= size) return { mimeType: "model/gltf-binary", extension: "glb" };
  }
  throw new Error("File type does not match its contents. Use JPG, PNG, WebP, PDF, a non-macro XLSX workbook or a binary glTF 2.0 (.glb) model");
}

// v39: the home page's opening can be a video the administrator uploads (MP4 or WebM, no larger than 40 MB).
export const MAX_VIDEO_BYTES = 40 * 1024 * 1024;
/** Enforce a video's declared type and its container signature (MP4: "ftyp" at byte 4; WebM: the EBML header). */
export function validateVideo(name: string, mime: string, bytes: Uint8Array, size: number): ValidUpload {
  if (!size || size > MAX_VIDEO_BYTES) throw new Error("Upload a non-empty video no larger than 40 MB");
  const extension = name.toLowerCase().split(".").pop();
  if ((extension === "mp4" || extension === "m4v") && mime === "video/mp4" && bytes.length >= 8 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) return { mimeType: "video/mp4", extension: "mp4" };
  if (extension === "webm" && mime === "video/webm" && bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return { mimeType: "video/webm", extension: "webm" };
  throw new Error("Video type does not match its contents. Use an MP4 (H.264) or WebM file");
}
