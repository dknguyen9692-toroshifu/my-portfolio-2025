// Salesforce scroll story (BUILD_BRIEF.md §10e). The network drawing, its choreography
// and copy are ported from reference/salesforce-network-prototype.html.
//
// Story progress u = sum of each step's local progress L (0 → 1 as it passes the reading
// line), so u runs 0 → 5 across Before + four moves.
//   Before      the tangle fills the large frame; from L 0.4–0.7 it docks into the map
//               slot (above the step text) and the first product screen comes in.
//   Moves 1–4   the map plays the move's diagram transition over L 0–0.5 (prototype
//               progress P) and never leaves; the move’s screens take turns in the
//               large frame at the points the page gives each one (data-at, in u).
// Each screen is wiped up over the previous one (no see-through crossfade). Scrolling up
// reverses everything. Reduced motion: no jitter, pulses or wipes; screens switch instantly.

/** Where a step's local progress is measured: this fraction down the viewport. */
const LINE = 0.6;
/** Share of a move's step over which its diagram transition plays. */
const DIAGRAM = 0.5;
/** Before step: the tangle docks into the map over this part of the step. */
const DOCK = [0.4, 0.7] as const;
/** A screen is revealed (wiped up, over the previous one) over this much story progress (a step = 1). */
const FADE = 0.12;
/** Callout labels stay at least this far inside their screenshot's edge (px). */
const LABEL_INSET = 6;
/** Diagram text and glyphs scale down in a small map, but not below this. */
const MIN_FONT = 0.62;
/** Width (px) at which the diagram draws at full text size. */
const FULL_W = 420;
/** Below this width (a phone's docked map) the canvas drops its text labels. */
const LABELS_MIN_W = 220;
/** The query pill and trace bars (HTML) may shrink further than the canvas text. */
const MIN_HTML = 0.42;

const SYS = ['Orders', 'Payments', 'Inventory', 'Customers', 'Shipping'];
const PER = 6;
const PATH_NAMES = ['orders-api', 'payments-gateway', 'payments-service', 'ledger-db'];
const QUERY = 'system: <i>payments</i> · status: <i>degraded</i>';
const QTEXT = 'system: payments · status: degraded';

type Status = 'ok' | 'warn' | 'fail';
interface Node { c: number; j: number; tx: number; ty: number; ph: number; status: Status; x: number; y: number; a: number }

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The prototype's network: same seed, so the tangle is the same every visit. */
function buildNetwork() {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const nodes: Node[] = [];
  SYS.forEach((_, c) => {
    for (let j = 0; j < PER; j++) nodes.push({ c, j, tx: 0.08 + rnd() * 0.84, ty: 0.14 + rnd() * 0.72, ph: rnd() * 6.28, status: 'ok', x: 0, y: 0, a: 1 });
  });
  const N = (c: number, j: number) => nodes[c * PER + j];
  N(1, 1).status = 'fail';
  N(1, 4).status = 'warn';
  N(2, 4).status = 'warn';
  N(0, 1).status = 'warn';
  const edges: [Node, Node, 'in' | 'x'][] = [];
  SYS.forEach((_, c) => { for (let j = 0; j < PER; j++) edges.push([N(c, j), N(c, (j + 1) % PER), 'in']); });
  for (const [a, b, c, d] of [[0, 1, 1, 0], [1, 1, 2, 4], [2, 0, 3, 3], [3, 1, 4, 5], [0, 4, 3, 0], [1, 4, 4, 2], [4, 0, 2, 2]]) edges.push([N(a, b), N(c, d), 'x']);
  const noise: [Node, Node][] = [];
  for (let i = 0; i < 46; i++) {
    const a = nodes[Math.floor(rnd() * nodes.length)];
    const b = nodes[Math.floor(rnd() * nodes.length)];
    if (a !== b) noise.push([a, b]);
  }
  const path = [N(0, 1), N(1, 0), N(1, 1), N(2, 4)];
  return { nodes, edges, noise, path, N };
}

export function mountNetworkStory(root: HTMLElement): void {
  const stage = root.querySelector<HTMLElement>('[data-stage]');
  const slotBig = root.querySelector<HTMLElement>('[data-slot="big"]');
  const slotMap = root.querySelector<HTMLElement>('[data-slot="map"]');
  const dg = root.querySelector<HTMLElement>('[data-dg]');
  const cv = dg?.querySelector('canvas');
  const ctx = cv?.getContext('2d');
  const pill = root.querySelector<HTMLElement>('[data-pill]');
  const spans = root.querySelector<HTMLElement>('[data-spans]');
  if (!stage || !slotBig || !slotMap || !dg || !cv || !ctx || !pill || !spans) return;
  root.dataset.live = '';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const steps = [...root.querySelectorAll<HTMLElement>('[data-step]')];
  const shots = [...root.querySelectorAll<HTMLElement>('[data-shot]')];
  const at = shots.map((el) => Number(el.dataset.at));
  const { nodes, edges, noise, path, N } = buildNetwork();
  const match = (n: Node) => n.c === 1 || path.includes(n);

  // Colours from the theme (re-read when the light/dark switch or the system changes).
  const C = { ink: '', bg: '', mute: '', acc: '' };
  const probe = (k: string) => getComputedStyle(root.querySelector(`[data-probe="${k}"]`)!).color;
  const colors = () => { C.ink = probe('ink'); C.bg = probe('bg'); C.mute = probe('mute'); C.acc = probe('acc'); };
  new MutationObserver(colors).observe(document.documentElement, { attributes: true });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', colors);

  let W = 0;
  let H = 0;
  const resize = () => {
    const d = devicePixelRatio || 1;
    W = dg.clientWidth;
    H = dg.clientHeight;
    cv.width = Math.round(W * d);
    cv.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    colors();
  };

  // Keep each callout label inside its screenshot (they are long next to a phone-sized image).
  const labels = [...root.querySelectorAll<HTMLElement>('[data-shot] .label')];
  const fitLabels = () => {
    for (const el of labels) {
      el.style.marginLeft = '';
      const box = el.parentElement!.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const over = Math.max(0, r.right - (box.right - LABEL_INSET)) - Math.max(0, box.left + LABEL_INSET - r.left);
      if (over) el.style.marginLeft = `${-over}px`;
    }
  };
  new ResizeObserver(fitLabels).observe(stage);

  // The diagram moves between the large slot and the map slot (both laid out by CSS).
  let big = { x: 0, y: 0, w: 0, h: 0 };
  let map = big;
  const slots = () => {
    const o = stage.getBoundingClientRect();
    const rect = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; };
    big = rect(slotBig);
    map = rect(slotMap);
  };
  new ResizeObserver(slots).observe(stage);

  // Scroll → prototype progress P (0 = tangle … 4 = trace), dock amount and story progress u.
  let P = 0;
  let dock = 0;
  let u = 0;
  const progress = () => {
    const line = innerHeight * LINE;
    let p = 0;
    let sum = 0;
    let cur = 0;
    steps.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      const L = clamp((line - r.top) / r.height);
      sum += L;
      if (i > 0) p += clamp(L / DIAGRAM);
      else dock = reduce ? (L >= (DOCK[0] + DOCK[1]) / 2 ? 1 : 0) : ease(clamp((L - DOCK[0]) / (DOCK[1] - DOCK[0])));
      if (r.top < line) cur = i;
    });
    P = p;
    u = sum;
    steps.forEach((s, i) => s.classList.toggle('on', i === cur));
  };

  // Stage: place the diagram between its two slots; crossfade the screens.
  const frame = () => {
    if (!big.w) slots();
    const box = { x: lerp(big.x, map.x, dock), y: lerp(big.y, map.y, dock), w: lerp(big.w, map.w, dock), h: lerp(big.h, map.h, dock) };
    dg.style.left = `${box.x}px`;
    dg.style.top = `${box.y}px`;
    dg.style.width = `${box.w}px`;
    dg.style.height = `${box.h}px`;
    dg.style.setProperty('--k', String(dock));
    root.toggleAttribute('data-docked', dock >= 1);
    if (Math.round(box.w) !== Math.round(W) || Math.round(box.h) !== Math.round(H)) resize();
    dg.style.setProperty('--f', String(Math.max(MIN_HTML, Math.min(1, W / FULL_W))));
    shots.forEach((el, i) => {
      const fin = reduce ? (u >= at[i] ? 1 : 0) : ease(clamp((u - at[i]) / FADE));
      // An outgoing screen stays until the next one is fully in (it sits beneath it).
      const next = at[i + 1];
      const gone = next !== undefined && (reduce ? u >= next : u >= next + FADE);
      const v = gone ? 0 : fin;
      el.style.visibility = v > 0 ? 'visible' : 'hidden';
      el.style.opacity = v > 0 ? '1' : '0';
      // Revealed bottom-up at full opacity, so two screens never show through each other.
      el.style.clipPath = fin < 1 ? `inset(${((1 - fin) * 100).toFixed(2)}% 0 0 0)` : '';
      // The callout draws itself once the screen is mostly in.
      el.style.setProperty('--draw', String(reduce ? 0 : 1 - clamp((fin - 0.5) / 0.5)));
    });
  };
  const fontScale = () => Math.max(MIN_FONT, Math.min(1, W / FULL_W));

  const layout = (n: Node) => {
    const ox = W * (0.15 + n.c * 0.175);
    const oy = H * (n.c % 2 ? 0.56 : 0.36);
    const r = Math.min(W * 0.075, H * 0.1);
    const a = (n.j / PER) * Math.PI * 2 - Math.PI / 2;
    return [ox + Math.cos(a) * r, oy + Math.sin(a) * r, ox, oy];
  };

  // HTML overlays: the query and the trace spans
  const overlays = (t2: number, t4: number) => {
    pill.style.opacity = String(Math.min(t2, 1 - clamp(t4 * 2.5)));
    const typed = Math.round(QTEXT.length * clamp(t2 * 1.3));
    const html = typed >= QTEXT.length ? QUERY : (QTEXT.slice(0, typed) || ' ') + (t2 > 0 && t2 < 1 && !reduce ? '|' : '');
    if (html !== pill.innerHTML) pill.innerHTML = html;
    // The trace bars need the large frame; in the docked map the trace preview screen shows them.
    spans.style.opacity = String(clamp((t4 - 0.55) * 2.5) * (1 - dock));
  };

  const draw = (now: number) => {
    const t = now / 1000;
    /** Glyph/text scale: smaller in the docked map. */
    const g = fontScale();
    const t1 = ease(clamp(P));
    const t2 = ease(clamp(P - 1));
    const t3 = ease(clamp(P - 2));
    const t4 = ease(clamp(P - 3));
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    // camera: drill into the Payments system on the last step
    const pts = path.map(layout);
    const pcx = pts.reduce((a, q) => a + q[0], 0) / pts.length;
    const pcy = pts.reduce((a, q) => a + q[1], 0) / pts.length;
    const s = 1 + 0.45 * t4;
    const cx = lerp(W / 2, pcx, t4);
    const cy = lerp(H / 2, pcy, t4);
    ctx.translate(W / 2, H * (0.48 - 0.04 * t4));
    ctx.scale(s, s);
    ctx.translate(-cx, -cy);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const n of nodes) {
      const [ox, oy] = layout(n);
      const jit = reduce ? 0 : (1 - t1) * 2.2;
      n.x = lerp(n.tx * W + Math.sin(t * 1.3 + n.ph) * jit, ox, t1);
      n.y = lerp(n.ty * H + Math.cos(t * 1.1 + n.ph) * jit, oy, t1);
      n.a = 1 - 0.85 * t2 * (match(n) ? 0 : 1);
    }

    // the tangle's noise edges dissolve as the network organizes
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1 / s;
    if (t1 < 1) {
      ctx.globalAlpha = 0.28 * (1 - t1);
      ctx.beginPath();
      for (const [a, b] of noise) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      ctx.stroke();
    }
    // real connections
    for (const [a, b, k] of edges) {
      ctx.globalAlpha = (k === 'in' ? 0.55 : 0.3) * Math.min(a.a, b.a) * (0.45 + 0.55 * t1);
      ctx.lineWidth = (k === 'in' ? 1.5 : 1.2) / s;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // trace path lights up segment by segment
    if (t4 > 0) {
      const seg = t4 * (path.length - 1);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = C.acc;
      ctx.lineWidth = 2.5 / s;
      ctx.beginPath();
      for (let i = 0; i < path.length - 1; i++) {
        const k = clamp(seg - i);
        if (k <= 0) break;
        const a = path[i];
        const b = path[i + 1];
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(lerp(a.x, b.x, k), lerp(a.y, b.y, k));
      }
      ctx.stroke();
      if (!reduce && t4 > 0.98) {
        const k = (t * 0.6) % 1;
        const i = Math.floor(k * 3);
        const f = k * 3 - i;
        const a = path[i];
        const b = path[i + 1];
        ctx.fillStyle = C.acc;
        ctx.beginPath();
        ctx.arc(lerp(a.x, b.x, f), lerp(a.y, b.y, f), 3.5 / s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // nodes and their health
    for (const n of nodes) {
      ctx.globalAlpha = n.a;
      const fail = n.status === 'fail';
      const warn = n.status === 'warn';
      // node: small ring, filled with page colour so edges don't run through it
      ctx.fillStyle = C.bg;
      ctx.strokeStyle = fail && t1 > 0.05 ? C.acc : C.ink;
      ctx.lineWidth = 2 / s;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 5 * g, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (fail && t1 > 0.05) {
        ctx.fillStyle = C.acc;
        ctx.globalAlpha = n.a * t1;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 2.4 * g, 0, Math.PI * 2);
        ctx.fill();
      }
      // health glyphs (step 3): healthy = thin ring, degraded = dashed ring, failing = orange ring that pulses
      if (t3 > 0) {
        ctx.globalAlpha = n.a * t3;
        ctx.lineWidth = 1.4 / s;
        if (fail) {
          const pr = reduce ? 0 : (t * 0.8) % 1;
          ctx.strokeStyle = C.acc;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 11 * g, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = n.a * t3 * (1 - pr);
          ctx.beginPath();
          ctx.arc(n.x, n.y, (11 + pr * 12) * g, 0, Math.PI * 2);
          ctx.stroke();
        } else if (warn) {
          ctx.strokeStyle = C.ink;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(n.x, n.y, 11 * g, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = C.ink;
          ctx.globalAlpha = n.a * t3 * 0.35;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 10 * g, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      // surfaced anomaly on step 1: a single slow pulse so the eye finds it
      if (fail && t1 > 0.5 && t3 < 0.05 && !reduce) {
        const pr = (t * 0.7) % 1;
        ctx.strokeStyle = C.acc;
        ctx.lineWidth = 1.4 / s;
        ctx.globalAlpha = (1 - pr) * t1;
        ctx.beginPath();
        ctx.arc(n.x, n.y, (7 + pr * 16) * g, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // labels (skipped in a phone-sized map, where they can't be read)
    if (W < LABELS_MIN_W) { ctx.restore(); overlays(t2, t4); return; }
    ctx.textAlign = 'center';
    SYS.forEach((name, c) => {
      const [, , ox, oy] = layout(N(c, 0));
      const r = Math.min(W * 0.075, H * 0.1);
      ctx.globalAlpha = t1 * (c === 1 ? 1 : 1 - 0.8 * t2) * (1 - t4 * (c === 1 ? 0 : 0.6));
      ctx.font = `600 ${(13 * g) / s}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = c === 1 && t2 > 0.5 ? C.acc : C.ink;
      ctx.fillText(name, ox, oy + r + (24 * g) / s);
    });
    if (t4 > 0.3) {
      ctx.font = `500 ${(12 * g) / s}px Inter, system-ui, sans-serif`;
      path.forEach((n, i) => {
        ctx.globalAlpha = clamp((t4 - 0.3 - i * 0.12) * 3);
        const f = n.status === 'fail';
        ctx.fillStyle = f ? C.acc : C.ink;
        ctx.textAlign = f ? 'left' : 'center';
        ctx.fillText(PATH_NAMES[i], f ? n.x + (16 * g) / s : n.x, f ? n.y + (4 * g) / s : n.y - (18 * g) / s);
      });
    }
    ctx.restore();

    overlays(t2, t4);
  };

  // Run only while the story is on screen.
  let raf = 0;
  const loop = (now: number) => {
    progress();
    frame();
    if (W) draw(now);
    raf = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    raf = e.isIntersecting ? requestAnimationFrame(loop) : 0;
  }).observe(root);
  resize();
  progress();
  frame();
}
