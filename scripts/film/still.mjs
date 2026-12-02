// One still from the film harness: node still.mjs <out.jpg> '<json draw spec>' [WxH] [extra query] [js to run before drawing]
import puppeteer from 'puppeteer-core';
import { writeFileSync } from 'node:fs';
const [out, spec, size = '1280x720', extra = '', pre = ''] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number);
const browser = await puppeteer.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const page = await browser.newPage(); await page.setViewport({width: w, height: h, deviceScaleFactor: 1});
page.on('pageerror', e => console.log('pageerror', e.message)); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.type(), m.text().slice(0, 300)); });
const t0 = Date.now();
await page.goto(`http://localhost:8799/__film/film.html?w=${w}&h=${h}${extra ? '&' + extra : ''}`, {waitUntil: 'domcontentloaded'});
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', {timeout: 900000, polling: 500});
await page.waitForNetworkIdle({idleTime: 1200, timeout: 60000}).catch(() => console.log('network not idle'));
console.log('ready in', Date.now() - t0, 'ms');
if (pre) await page.evaluate(code => (0, eval)(code), pre);
const specs = JSON.parse(spec), list = Array.isArray(specs) ? specs : [specs];
for (let i = 0; i < list.length; i++) {
  const res = await page.evaluate(s => { const a = performance.now(); const go = () => s.frame ? window.film.frame(s.frame[0], s.frame[1]) : window.film.draw(s); go(); window.film.grab(.5); const b = performance.now(); go(); const url = window.film.grab(.93); return {first: Math.round(b - a), second: Math.round(performance.now() - b), url, info: {calls: window.film.renderer.info.render.calls, tris: window.film.renderer.info.render.triangles}}; }, list[i]);
  const name = list.length > 1 ? out.replace(/(\.\w+)$/, `-${i}$1`) : out;
  writeFileSync(name, Buffer.from(res.url.split(',')[1], 'base64')); console.log(name, 'draw ms', res.first, res.second, JSON.stringify(res.info));
}
await browser.close();
