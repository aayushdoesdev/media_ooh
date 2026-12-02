// The full render: every frame of every shot as a JPEG. Frames already on disk are kept, so it can be stopped and resumed.
// node render.mjs <WxH> [shots e.g. 0,1,2,3,4,5] [from frame] [to frame]
import puppeteer from 'puppeteer-core';
import { writeFileSync, existsSync, mkdirSync, renameSync } from 'node:fs';
const [size = '1600x900', which = '0,1,2,3,4,5', from = '0', to = '149'] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number), OUT = process.env.FRAMES || new URL('./frames', import.meta.url).pathname;
const t0 = Date.now(); let done = 0;
for (const shot of which.split(',').map(Number)) {
  const dir = `${OUT}/s${shot}`; mkdirSync(dir, {recursive: true});
  const todo = []; for (let f = +from; f <= +to; f++) if (!existsSync(`${dir}/f${String(f).padStart(4, '0')}.jpg`)) todo.push(f);
  if (!todo.length) { console.log('shot', shot, 'complete'); continue; }
  const browser = await puppeteer.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 1800000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  const page = await browser.newPage(); await page.setViewport({width: w, height: h, deviceScaleFactor: 1});
  page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto(`http://localhost:8799/__film/film.html?w=${w}&h=${h}`, {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1', {timeout: 900000, polling: 500});
  await page.waitForNetworkIdle({idleTime: 1500, timeout: 60000}).catch(() => console.log('network not idle'));
  await page.evaluate((s, f) => { window.film.frame(s, f); window.film.grab(.5); }, shot, todo[0]); // warm-up: shaders and textures
  for (const f of todo) {
    const url = await page.evaluate((s, n) => { window.film.frame(s, n); return window.film.grab(.95); }, shot, f);
    const file = `${dir}/f${String(f).padStart(4, '0')}.jpg`; writeFileSync(file + '.part', Buffer.from(url.split(',')[1], 'base64')); renameSync(file + '.part', file);
    done++; if (done % 10 === 0) console.log(`shot ${shot} frame ${f}  ${done} frames  ${((Date.now() - t0) / done / 1000).toFixed(2)} s/frame`);
  }
  await browser.close(); console.log('shot', shot, 'done at', Math.round((Date.now() - t0) / 1000), 's');
}
console.log('ALL DONE', done, 'frames in', Math.round((Date.now() - t0) / 1000), 's');
