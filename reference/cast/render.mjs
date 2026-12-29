// Redraws the paper characters: public/line/cast.webp, cast-past.webp, khiem-paper.webp, the share cards (the site's and one per case
// study, public/og/) and src/line/cast-atlas.json. characters.html models each pose and torn.py turns it into torn paper.
// Needs Python 3 with numpy and Pillow, and Chrome started with --headless=new --remote-debugging-port=9944. Then:
// node reference/cast/render.mjs
// (add `cards` to redo only the case studies' cards, after changing their title, line, result or image).
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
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
const poses = join(mkdtempSync(join(tmpdir(), 'cast-')));
const ask = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true });
  if (typeof r.result?.value !== 'string') throw new Error(JSON.stringify(r).slice(0, 500));
  return r.result.value;
};
const names = await ask('names()');
writeFileSync(join(poses, 'names.json'), names);
for (const n of Object.values(JSON.parse(names)).flatMap((sheet) => Object.keys(sheet))) {
  JSON.parse(await ask(`pose('${n}', 12)`)).forEach((png, i) => writeFileSync(join(poses, `${n}-${i}.png`), Buffer.from(png, 'base64')));
}
execFileSync('python3', [fileURLToPath(new URL('torn.py', import.meta.url)), poses], { stdio: 'inherit' });
const keep = (file, to) => copyFileSync(join(poses, file), new URL(to, root));
keep('cast.webp', 'public/line/cast.webp');
keep('cast-past.webp', 'public/line/cast-past.webp');
keep('khiem-paper.webp', 'public/line/khiem-paper.webp');
keep('cast-walk.webp', 'reference/cast/cast-walk.webp');
keep('atlas.json', 'src/line/cast-atlas.json');
if (process.env.KEEP_POSES) console.log(poses);
else rmSync(poses, { recursive: true });
await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: new URL('share-card.html', import.meta.url).href });
await new Promise((r) => setTimeout(r, 1200));
writeFileSync(new URL('public/og/share-card.png', root), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
}
// One card per case study, from its own content: `share` in its frontmatter, and its door's result.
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
  console.log(d.slug, `text ${h}px tall`);
}
await fetch(`http://127.0.0.1:9944/json/close/${tab.id}`);
process.exit(0);
