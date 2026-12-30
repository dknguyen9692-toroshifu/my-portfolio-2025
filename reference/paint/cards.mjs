// Photographs the share cards (public/og/: the site's, and one per case study) and the 404 page's picture
// from the site itself. Run it after changing a title, a share line, a result or a painting:
//   npm run dev, and Chrome started with --headless=new --remote-debugging-port=9944, then
//   node reference/paint/cards.mjs            (PORT and SITE override both)
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
const root = new URL('../../', import.meta.url);
const site = process.env.SITE ?? 'http://localhost:4321';
const port = process.env.PORT ?? 9944;
const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const wait = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); wait.get(m.id)?.(m.result); wait.delete(m.id); });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const run = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
};
const size = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
const photo = async (file) => writeFileSync(new URL(file, root), Buffer.from((await send('Page.captureScreenshot', { format: file.endsWith('.jpg') ? 'jpeg' : 'png', ...(file.endsWith('.jpg') && { quality: 90 }) })).data, 'base64'));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** Lays a card's words over whatever the page shows. */
const words = ({ kicker, title, line, result, wide = 470 }) => run(`(async () => {
  document.head.insertAdjacentHTML('beforeend', \`<style>
    .walk > :not(canvas), .deck > :not(.cover), .lamplight { display: none !important }
    .card { position: fixed; z-index: 9; left: 64px; top: 58px; width: ${wide}px; color: #f4efe6; font: 400 27px/1.36 Inter; text-shadow: 0 1px 18px rgb(24 28 50 / .7) }
    .card::before { content: ''; position: fixed; z-index: -1; inset: 0; background: linear-gradient(90deg, rgb(28 32 58 / .62), rgb(28 32 58 / .3) 45%, transparent 66%) }
    .card small { font-size: 21px; color: #d3d6e2 } .card h1 { margin: 10px 0 0; font: 300 76px/1.08 var(--serif); letter-spacing: -.014em; text-wrap: balance }
    .card p { margin: 18px 0 0; max-width: 500px; text-wrap: balance } .card .r { color: #f2c879; font-weight: 500 }
  </style>\`);
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const c = ${JSON.stringify({ kicker, title, line, result })};
  document.body.insertAdjacentHTML('beforeend', '<div class="card"><small>' + esc(c.kicker) + '</small><h1>' + esc(c.title).replace(' · ', '&nbsp;· ') + '</h1>' + (c.line ? '<p>' + esc(c.line) + '</p>' : '') + (c.result ? '<p class="r">' + esc(c.result) + '</p>' : '') + '</div>');
  await document.fonts.load('300 76px "Fraunces Variable"'); await document.fonts.ready;
  const h = document.querySelector('.card h1'); for (let s = 76; h.offsetHeight > 250 && s > 40; s--) h.style.fontSize = s + 'px';
  return document.querySelector('.card').offsetHeight;
})()`);
const open = async (path) => { await send('Page.navigate', { url: site + path }); await pause(2500); };
await send('Page.enable');

const yaml = (f) => parse(readFileSync(new URL(f, root), 'utf8'));
const stops = yaml('src/content/line.yaml');
const me = yaml('src/content/site.yaml')[0];
await size(1200, 630);
await open('/');
for (let i = 0; i < 40 && !await run('!!document.querySelector(".walk.ready")'); i++) await pause(250);
await pause(1200);
console.log('site', await words({ wide: 640, kicker: `${me.name} · ${me.jobTitle}`, title: stops[0].headline.replace(/\*|\. In \*.*$/g, '').replace(/\.?$/, '.') }));
await photo('public/og/share-card.jpg');

for (const f of readdirSync(new URL('src/content/work/', root)).filter((n) => n.endsWith('.mdx'))) {
  const d = parse(readFileSync(new URL(`src/content/work/${f}`, root), 'utf8').split('\n---')[0].replace(/^---/, ''));
  await open(`/work/${d.slug}/`);
  console.log(d.slug, await words({ kicker: 'Khiem Nguyen · Case study', title: d.title, line: d.share.line ?? d.summary, result: stops.find((s) => s.slug === d.slug).story2 }));
  await photo(`public/og/${d.slug}.jpg`);
}

// the end of the line, where the paint runs out
await size(1920, 1080);
await open('/');
for (let i = 0; i < 40 && !await run('!!document.querySelector(".walk.ready")'); i++) await pause(250);
await run('__walk.dissolve(19425)');
await run(`document.head.insertAdjacentHTML('beforeend', '<style>.walk > :not(canvas) { display: none !important }</style>')`);
await pause(2500);
await photo('reference/paint/off.png');
const at = (p) => fileURLToPath(new URL(p, root));
execFileSync('python3', ['-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=82, method=6)', at('reference/paint/off.png'), at('public/walk/off.webp')]);
rmSync(at('reference/paint/off.png'));
await fetch(`http://127.0.0.1:${port}/json/close/${tab.id}`);
process.exit(0);
