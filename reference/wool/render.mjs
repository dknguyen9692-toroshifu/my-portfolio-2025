// Redraws the crochet characters: public/line/wool.webp, wool-past.webp, khiem-yarn.webp, the share cards (the site's and one per case
// study, public/og/), the Quick menu's pictures (public/work/<slug>/thumb.webp) and src/line/wool-atlas.json.
// Needs Chrome started with --headless=new --remote-debugging-port=9944. Then: node reference/wool/render.mjs
// (add `cards` to redo only the case studies' cards and pictures, after changing their title, line, result or image).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
const root = new URL('../../', import.meta.url);
const tab = await (await fetch('http://127.0.0.1:9944/json/new?about:blank', { method: 'PUT' })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const wait = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (wait.has(m.id)) { wait.get(m.id)(m.result); wait.delete(m.id); }
  if (m.method === 'Runtime.consoleAPICalled') console.log(...m.params.args.map((a) => a.value));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable');
if (process.argv[2] !== 'cards') {
await send('Page.navigate', { url: new URL('characters.html', import.meta.url).href });
await new Promise((r) => setTimeout(r, 1500));
const atlas = {};
for (const name of ['wool', 'wool-past']) {
  const r = await send('Runtime.evaluate', { expression: `sheet('${name}')`, returnByValue: true });
  if (!r.result?.value) throw new Error(JSON.stringify(r).slice(0, 500));
  const o = JSON.parse(r.result.value);
  const bytes = Buffer.from(o.png.split(',')[1], 'base64');
  writeFileSync(new URL(`public/line/${name}.webp`, root), bytes);
  atlas[name] = o.at;
  console.log(name, `${o.w}x${o.h}`, `${Math.round(bytes.length / 1024)} KB`);
}
for (const [name, dir] of [['khiem-yarn', 'public/line'], ['cast', 'reference/wool']]) {
  const r = await send('Runtime.evaluate', { expression: `still('${name}')`, returnByValue: true });
  const o = JSON.parse(r.result.value);
  const bytes = Buffer.from(o.png.split(',')[1], 'base64');
  writeFileSync(new URL(`${dir}/${name}.webp`, root), bytes);
  console.log(name, `${o.w}x${o.h}`, `${Math.round(bytes.length / 1024)} KB`);
}
writeFileSync(new URL('src/line/wool-atlas.json', root), `${JSON.stringify(atlas)}\n`);
await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: new URL('share-card.html', import.meta.url).href });
await new Promise((r) => setTimeout(r, 1200));
writeFileSync(new URL('public/og/share-card.png', root), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
}
// One card and one small picture per case study, from its own content: `share` in its frontmatter, and its door's result.
const doors = parse(readFileSync(new URL('src/content/line.yaml', root), 'utf8')).filter((s) => s.type === 'door');
const run = async (expression) => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: new URL('case-card.html', import.meta.url).href });
await new Promise((r) => setTimeout(r, 1000));
for (const f of readdirSync(new URL('src/content/work/', root)).filter((n) => n.endsWith('.mdx'))) {
  const d = parse(readFileSync(new URL(`src/content/work/${f}`, root), 'utf8').split('\n---')[0].replace(/^---/, ''));
  const src = new URL(`public${d.share.image}`, root).href;
  const card = { title: d.title, line: d.share.line ?? d.summary, result: doors.find((s) => s.slug === d.slug).story2, src, side: d.share.side };
  const h = await run(`card(${JSON.stringify(card)})`);
  writeFileSync(new URL(`public/og/${d.slug}.png`, root), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await run(`thumb(${JSON.stringify(src)}, ${JSON.stringify(d.share.side ?? 'left')})`);
  const clip = { x: 0, y: 0, width: 320, height: 200, scale: 1 };
  writeFileSync(new URL(`public/work/${d.slug}/thumb.webp`, root), Buffer.from((await send('Page.captureScreenshot', { format: 'webp', quality: 82, clip })).data, 'base64'));
  console.log(d.slug, `text ${h}px tall`);
}
await fetch(`http://127.0.0.1:9944/json/close/${tab.id}`);
process.exit(0);
