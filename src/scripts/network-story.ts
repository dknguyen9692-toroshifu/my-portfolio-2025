// Salesforce scroll story (BUILD_BRIEF.md §10e). The network drawing, its choreography
// and copy are ported from reference/salesforce-network-prototype.html.
//
// Five text steps beside a sticky figure. Each step's local progress L runs 0 → 1 as it
// passes the reading line; the four moves (steps 1–4) each play their transition over the
// first part of their step, so P runs 0 (the tangle) → 4 (the trace). Scrolling up reverses
// everything. Reduced motion: no jitter or pulses; transitions still follow the scroll.
// The product UI is not here: it has its own section ("In the product", ProductTour).
// Present mode (deck.ts) moves the story into a slide and sets data-present to a step:
// the diagram then animates to that step over STEP_MS instead of following the scroll.

/** Where a step's local progress is measured: this fraction down the viewport. */
const LINE = 0.6;
/** Share of a move's step over which its transition plays. */
const MOVE = 0.6;
/** Present mode: time (ms) to animate from one step to the next. */
const STEP_MS = 1100;
/** Present mode, landing on the first step: time (ms) for the tangle to form. */
const ENTER_MS = 1700;
/** Then alerts flash on a few nodes at a time, one batch every ALERT_S seconds. */
const ALERT_S = 0.75;
/** Width (px) at which the diagram draws at full text size. */
const FULL_W = 420;
/** Diagram text and glyphs scale down on narrow screens, but not below this. */
const MIN_FONT = 0.7;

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
  const fig = root.querySelector<HTMLElement>('[data-fig]');
  const cv = fig?.querySelector('canvas');
  const ctx = cv?.getContext('2d');
  const pill = root.querySelector<HTMLElement>('[data-pill]');
  const spans = root.querySelector<HTMLElement>('[data-spans]');
  if (!fig || !cv || !ctx || !pill || !spans) return;
  root.dataset.live = '';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const steps = [...root.querySelectorAll<HTMLElement>('[data-step]')];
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
    W = fig.clientWidth;
    H = fig.clientHeight;
    cv.width = Math.round(W * d);
    cv.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    colors();
  };

  new ResizeObserver(resize).observe(fig);

  // Scroll → prototype progress P (0 = tangle … 4 = trace) and the current step.
  let P = 0;
  // tween.to is -1 while the scroll drives P (or before anything has).
  let tween = { from: 0, to: -1, t0: 0 };
  // Present mode, first step: when the tangle started forming (-1: not playing, fully formed).
  let enterAt = -1;
  const progress = () => {
    const at = root.dataset.present;
    if (at !== undefined) {
      const goal = Number(at);
      const now = performance.now();
      // Entering present mode starts on the slide's step: P from the hidden article's scroll
      // means nothing. Between story slides it animates.
      if (tween.to === -1) tween = { from: goal, to: goal, t0: now };
      else if (goal !== tween.to) tween = { from: P, to: goal, t0: now };
      if (goal !== 0) enterAt = -1;
      const k = reduce ? 1 : clamp((now - tween.t0) / STEP_MS);
      P = tween.from + (tween.to - tween.from) * (1 - (1 - k) ** 3);
      steps.forEach((s, i) => s.classList.toggle('on', i === goal));
      return;
    }
    tween.to = -1;
    const line = innerHeight * LINE;
    let p = 0;
    let cur = 0;
    steps.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      if (i > 0) p += clamp((line - r.top) / (r.height * MOVE));
      if (r.top < line) cur = i;
    });
    P = p;
    steps.forEach((s, i) => s.classList.toggle('on', i === cur));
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
    spans.style.opacity = String(clamp((t4 - 0.55) * 2.5));
  };

  const draw = (now: number) => {
    const t = now / 1000;
    /** Glyph/text scale: smaller on narrow screens. */
    const g = fontScale();
    const t1 = ease(clamp(P));
    const t2 = ease(clamp(P - 1));
    const t3 = ease(clamp(P - 2));
    const t4 = ease(clamp(P - 3));
    // the tangle forming on landing (present mode, first step): k runs 0 → 1
    const k = enterAt < 0 ? 1 : clamp((now - enterAt) / ENTER_MS);
    /** A node's own entrance, staggered by its phase. */
    const nodeIn = (n: Node) => ease(clamp((k - n.ph / 14) / 0.4));
    /** Connections draw in from one end once the nodes are mostly there. */
    const edgeIn = ease(clamp((k - 0.3) / 0.6));
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    // camera: part of the way into the Payments system to read health, all the way to trace
    const pts = path.map(layout);
    const pcx = pts.reduce((a, q) => a + q[0], 0) / pts.length;
    const pcy = pts.reduce((a, q) => a + q[1], 0) / pts.length;
    const s = 1 + 0.2 * t3 + 0.25 * t4;
    const zoom = 0.4 * t3 + 0.6 * t4;
    const cx = lerp(W / 2, pcx, zoom);
    const cy = lerp(H / 2, pcy, zoom);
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
      if (k < 1) {
        // each node drifts out from the middle into its place
        const e = nodeIn(n);
        n.x = lerp(W / 2 + (n.x - W / 2) * 0.35, n.x, e);
        n.y = lerp(H / 2 + (n.y - H / 2) * 0.35, n.y, e);
        n.a *= e;
      }
    }
    const reach = (a: Node, b: Node) => [lerp(a.x, b.x, edgeIn), lerp(a.y, b.y, edgeIn)] as const;

    // the tangle's noise edges dissolve as the network organizes
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1 / s;
    if (t1 < 1) {
      ctx.globalAlpha = 0.28 * (1 - t1);
      ctx.beginPath();
      for (const [a, b] of noise) { ctx.moveTo(a.x, a.y); ctx.lineTo(...reach(a, b)); }
      ctx.stroke();
    }
    // real connections
    for (const [a, b, k] of edges) {
      ctx.globalAlpha = (k === 'in' ? 0.55 : 0.3) * Math.min(a.a, b.a) * (0.45 + 0.55 * t1);
      ctx.lineWidth = (k === 'in' ? 1.5 : 1.2) / s;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(...reach(a, b));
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
      ctx.arc(n.x, n.y, 5 * g * (k < 1 ? 0.4 + 0.6 * nodeIn(n) : 1), 0, Math.PI * 2);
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
        ctx.lineWidth = 1.8 / s;
        // the glyphs swell in, then settle
        const sw = 1 + 0.6 * Math.sin(Math.PI * t3);
        if (fail) {
          const pr = reduce ? 0 : (t * 0.8) % 1;
          ctx.strokeStyle = C.acc;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 11 * g * sw, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = n.a * t3 * (1 - pr);
          ctx.beginPath();
          ctx.arc(n.x, n.y, (11 + pr * 12) * g, 0, Math.PI * 2);
          ctx.stroke();
        } else if (warn) {
          ctx.strokeStyle = C.ink;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(n.x, n.y, 11 * g * sw, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = C.ink;
          ctx.globalAlpha = n.a * t3 * 0.7;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 10 * g * sw, 0, Math.PI * 2);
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

    // the tangle, once formed: alerts flash on a few nodes at a time, all over, so there is no
    // obvious place to look (present mode, first step only)
    if (root.dataset.present === '0' && k >= 1 && t1 < 0.05 && !reduce) {
      const slot = Math.floor(t / ALERT_S);
      const f = (t / ALERT_S) % 1;
      ctx.strokeStyle = C.acc;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        const n = nodes[(slot * 7 + i * 11) % nodes.length];
        ctx.globalAlpha = (1 - f) * 0.85;
        ctx.beginPath();
        ctx.arc(n.x, n.y, (6 + f * 12) * g, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // labels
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
    if (!root.closest('.paused')) { // the deck's pause button
      progress();
      if (W) draw(now);
    }
    raf = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => {
    // landing on the first step in present mode: the tangle forms (skipped with reduced motion)
    if (e.isIntersecting && root.dataset.present === '0' && !reduce) {
      enterAt = performance.now();
      tween.to = -1; // progress() snaps to the step
    }
    // The steps' stills load on the first story slide, so they're there when you reach them.
    if (e.isIntersecting) root.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
    cancelAnimationFrame(raf);
    raf = e.isIntersecting ? requestAnimationFrame(loop) : 0;
  }).observe(root);
  resize();
  progress();
}
