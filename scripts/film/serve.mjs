// Static server for film making: the site's public folder at /, the film harness (./web) at /__film/. node serve.mjs [port=8799]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const HERE = path.dirname(new URL(import.meta.url).pathname), PUBLIC = path.resolve(HERE, '../../public'), FILM = path.resolve(HERE, 'web'), PORT = Number(process.argv[2] || 8799);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };
createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x');
  let p = decodeURIComponent(url.pathname), root = PUBLIC;
  if (p.startsWith('/__film/')) { root = FILM; p = p.slice('/__film'.length); }
  const file = path.join(root, p);
  if (!file.startsWith(root)) { response.writeHead(403); response.end(); return; }
  try { const data = await readFile(file); response.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); response.end(data); }
  catch { response.writeHead(404, { 'Content-Type': 'text/plain' }); response.end('not found ' + p); }
}).listen(PORT, () => console.log('film server on', PORT));
