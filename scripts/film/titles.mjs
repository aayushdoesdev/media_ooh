// The title cards of the film to share, as transparent 1600x900 PNGs: node titles.mjs
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
const OUT = new URL('./titles', import.meta.url).pathname; mkdirSync(OUT, {recursive: true});
const browser = await puppeteer.launch({executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage']});
const page = await browser.newPage(); await page.setViewport({width: 1600, height: 900, deviceScaleFactor: 1});
for (const card of ['1', '2', '3', '4', '5', '6', 'end']) {
  await page.goto(`http://localhost:8799/__film/titles.html?card=${card}`, {waitUntil: 'networkidle0'});
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  const fonts = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight).join(', '));
  await page.screenshot({path: `${OUT}/card-${card}.png`, omitBackground: card !== 'end'});
  console.log('card', card, '| fonts loaded:', fonts);
}
await browser.close();
