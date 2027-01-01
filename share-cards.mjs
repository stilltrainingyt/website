// Draws the share cards (step 32): run `npm run build`, then `npm run cards`, then build again.
// It reads each built page's own title, summary and address, draws the cards that are missing with
// version 2's styles, fonts and logo, and deletes the ones no page uses any more.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { CARD, CARDS, cardName } from './src/components/cards.ts';

const dist = process.argv[2] ?? 'dist';
const tag = (html, pattern) => (pattern.exec(html)?.[1] ?? '').replace(/&(#\d+|\w+);/g, (whole, code) => (
  code[0] === '#' ? String.fromCodePoint(Number(code.slice(1))) : { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[code] ?? whole));
const escaped = (words) => words.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

const wanted = new Map();
for (const entry of fs.readdirSync(dist, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.html')) continue;
  const html = fs.readFileSync(path.join(entry.parentPath, entry.name), 'utf8');
  const address = tag(html, /<meta property="og:url" content="([^"]*)"/);
  if (!address) continue;
  const title = tag(html, /<meta property="og:title" content="([^"]*)"/), description = tag(html, /<meta name="description" content="([^"]*)"/);
  wanted.set(cardName(new URL(address).pathname, title, description), { address: address.replace(/^https:\/\/|\/$/g, ''), title, description, site: tag(html, /<meta property="og:site_name" content="([^"]*)"/) });
}
if (wanted.size === 0) throw new Error(`${dist} holds no pages: run npm run build first`);

fs.mkdirSync(CARDS, { recursive: true });
const there = new Set(fs.readdirSync(CARDS));
const missing = [...wanted].filter(([name]) => !there.has(name));
for (const name of there) if (/\.[0-9a-f]{8}\.png$/.test(name) && !wanted.has(name)) fs.rmSync(path.join(CARDS, name));

const TYPES = { '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
// The logo as the header has it: its letters are drawn once on the page and used by name.
const front = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const logo = [/<svg width="0" height="0"[\s\S]*?<\/svg>/, /<a id="brand"[\s\S]*?<\/a>/].map((pattern) => pattern.exec(front)?.[0] ?? '');
if (!logo.every(Boolean)) throw new Error(`${dist}/index.html has no logo: the cards are version 2's`);
const page = ({ address, title, description, site }) => `<!doctype html><html lang="en" data-theme="light"><meta charset="utf-8">
<link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/v2.css">
<style>body{width:${CARD.width}px;height:${CARD.height}px;overflow:hidden}
.card{position:absolute;left:44px;top:40px;width:1100px;height:474px;padding:40px 52px 34px;display:flex;flex-direction:column;gap:20px;background:var(--leaf);border:4px solid var(--ink);box-shadow:12px 12px 0 var(--hard)}
.card>*{flex:none;margin:0} #brand{zoom:1.7;pointer-events:none;display:flex} h2{font-size:70px;line-height:1.08} .lede{max-width:860px;font-size:27px;line-height:1.4;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
.at{margin-top:auto;font-size:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .border{position:absolute;left:0;right:0;bottom:0;height:66px;background-size:auto 56px}</style>
<div class="card">${logo.join('')}<h2>${escaped(title)}</h2><p class="lede">${escaped(description)}</p><p class="meta at" aria-label="${escaped(site)}">${escaped(address)}</p></div><div class="border"></div></html>`;
const server = http.createServer((ask, answer) => {
  const address = new URL(ask.url, 'http://card');
  if (address.pathname === '/card') { answer.writeHead(200, { 'content-type': 'text/html' }); return answer.end(page(wanted.get(address.searchParams.get('name')))); }
  const file = [`.${address.pathname}`, `public${address.pathname}`].find((f) => TYPES[path.extname(f)] && !f.includes('..') && fs.existsSync(f));
  if (!file) { answer.writeHead(404); return answer.end(); }
  answer.writeHead(200, { 'content-type': TYPES[path.extname(file)] }); return answer.end(fs.readFileSync(file));
});
await new Promise((ready) => { server.listen(0, '127.0.0.1', ready); });
const browser = missing.length > 0 && await chromium.launch();
try {
  if (browser) {
    const tab = await browser.newPage({ viewport: CARD });
    for (const [name] of missing) {
      await tab.goto(`http://127.0.0.1:${server.address().port}/card?name=${encodeURIComponent(name)}`, { waitUntil: 'load' });
      // A long title is set smaller until the summary under it has room above the page's address.
      const fits = await tab.evaluate(async () => {
        await document.fonts.ready;
        const title = document.querySelector('h2'), card = document.querySelector('.card');
        const over = () => card.scrollHeight > card.clientHeight;
        for (let size = 70; over() && size > 40; size -= 4) title.style.fontSize = `${size}px`;
        return !over();
      });
      if (!fits) throw new Error(`the words of ${name} do not fit its card`);
      await tab.screenshot({ path: path.join(CARDS, name), scale: 'css' });
    }
  }
} finally { if (browser) await browser.close(); server.close(); }
console.log(`${missing.length} drawn, ${wanted.size} in all`);
