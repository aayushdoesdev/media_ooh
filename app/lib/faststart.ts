// v40: "fast start" for MP4 files. Many exports put the index (the moov box) after the video data (mdat), so a browser
// must fetch the end of the file before it can show the first frame. This moves moov in front of mdat and shifts every
// chunk offset in it by moov's size: the same as ffmpeg's -movflags +faststart, without re-encoding. Used by the browser
// before an opening video is uploaded (lib/upload-client.ts). Returns null when nothing needs doing or the file is not
// a layout this handles (already fast start, fragmented, offsets that would overflow); the file is then left as it is.

type Box = { type: string; start: number; size: number; header: number };

function boxes(data: Uint8Array, from: number, to: number): Box[] | null {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength), found: Box[] = [];
  for (let at = from; at < to;) {
    if (to - at < 8) return null;
    let size = view.getUint32(at), header = 8;
    const type = String.fromCharCode(data[at + 4], data[at + 5], data[at + 6], data[at + 7]);
    if (size === 1) { if (to - at < 16) return null; size = Number(view.getBigUint64(at + 8)); header = 16; }
    else if (size === 0) size = to - at;
    if (size < header || at + size > to) return null;
    found.push({ type, start: at, size, header });
    at += size;
  }
  return found;
}

const CONTAINERS = new Set(["moov", "trak", "mdia", "minf", "stbl", "edts"]);

/** Adds `delta` to every chunk offset (stco, co64) inside `moov`, in place. False if an offset would overflow. */
function shiftOffsets(moov: Uint8Array, delta: number): boolean {
  const view = new DataView(moov.buffer, moov.byteOffset, moov.byteLength);
  const walk = (from: number, to: number): boolean => {
    const list = boxes(moov, from, to); if (!list) return false;
    for (const box of list) {
      const body = box.start + box.header;
      if (CONTAINERS.has(box.type)) { if (!walk(body, box.start + box.size)) return false; continue; }
      if (box.type !== "stco" && box.type !== "co64") continue;
      const count = view.getUint32(body + 4), wide = box.type === "co64", width = wide ? 8 : 4;
      if (body + 8 + count * width > box.start + box.size) return false;
      for (let index = 0; index < count; index++) {
        const at = body + 8 + index * width;
        if (wide) view.setBigUint64(at, view.getBigUint64(at) + BigInt(delta));
        else { const value = view.getUint32(at) + delta; if (value > 0xffffffff) return false; view.setUint32(at, value); }
      }
    }
    return true;
  };
  return walk(8, moov.byteLength);
}

export function fastStart(data: Uint8Array): Uint8Array | null {
  const top = boxes(data, 0, data.byteLength);
  if (!top || top.some(box => box.type === "moof")) return null;
  const moovAt = top.findIndex(box => box.type === "moov"), mdatAt = top.findIndex(box => box.type === "mdat");
  if (moovAt < 0 || mdatAt < 0 || moovAt < mdatAt) return null;
  const moovBox = top[moovAt];
  if (moovBox.header !== 8) return null;
  const moov = data.slice(moovBox.start, moovBox.start + moovBox.size);
  if (!shiftOffsets(moov, moovBox.size)) return null;
  const out = new Uint8Array(data.byteLength);
  let at = 0;
  const copy = (box: Box) => { out.set(data.subarray(box.start, box.start + box.size), at); at += box.size; };
  top.slice(0, mdatAt).forEach(copy);
  out.set(moov, at); at += moov.byteLength;
  top.slice(mdatAt).forEach((box, index) => { if (mdatAt + index !== moovAt) copy(box); });
  return at === out.byteLength ? out : null;
}
