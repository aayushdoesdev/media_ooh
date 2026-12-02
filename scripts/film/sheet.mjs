// Many small stills on one sheet, for choosing cameras: node sheet.mjs <out.jpg> <specs.json> [WxH each=640x360] [cols=3] [query]
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const [out, specFile, size = '640x360', cols = '3', extra = ''] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number), specs = JSON.parse(readFileSync(specFile, 'utf8'));
const browser = await puppeteer.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const page = await browser.newPage(); await page.setViewport({width: w, height: h, deviceScaleFactor: 1});
page.on('pageerror', e => console.log('pageerror', e.message));
await page.goto(`http://localhost:8799/__film/film.html?w=${w}&h=${h}${extra ? '&' + extra : ''}`, {waitUntil: 'domcontentloaded'});
await page.waitForFunction(() => document.documentElement.dataset.ready === '1', {timeout: 900000, polling: 500});
await page.waitForNetworkIdle({idleTime: 1200, timeout: 60000}).catch(() => {});
const dir = out.replace(/\.\w+$/, '') + '-parts'; mkdirSync(dir, {recursive: true}); const files = [];
const t0 = Date.now();
for (let i = 0; i < specs.length; i++) {
  const url = await page.evaluate(s => { if (s.frame) window.film.frame(s.frame[0], s.frame[1]); else window.film.draw(s); return window.film.grab(.9); }, specs[i]);
  const f = `${dir}/${String(i).padStart(2, '0')}.jpg`; writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); files.push(f);
}
console.log(specs.length, 'stills in', Date.now() - t0, 'ms');
await browser.close();
const rows = Math.ceil(specs.length / +cols);
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', '1', '-i', `${dir}/%02d.jpg`, '-vf', `drawtext=text='%{n}':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6,tile=${cols}x${rows}:padding=4`, '-frames:v', '1', '-q:v', '3', out]);
console.log(out);
