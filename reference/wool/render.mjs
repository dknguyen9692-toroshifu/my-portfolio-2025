// Redraws the crochet characters: public/line/wool.webp, wool-past.webp, khiem-yarn.webp, the share card and src/line/wool-atlas.json.
// Needs Chrome started with --headless=new --remote-debugging-port=9944. Then: node reference/wool/render.mjs
import { writeFileSync } from 'node:fs';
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
await fetch(`http://127.0.0.1:9944/json/close/${tab.id}`);
process.exit(0);
