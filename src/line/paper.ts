// Cut paper: The Line is laid out as torn paper on the page. Scenery and doors are opaque
// paper sheets in tones of the ink (the sun, and a lit door, in the accent) with no outline
// and torn edges, each casting a soft shadow, so nearer pieces sit over farther ones; the line
// is a torn strip of ink; other strokes in the ink or the accent are cut bolder and cast the
// same small shadow. Text stays clean. Drawing only, outside the tested physics.
//
// Edges are torn in the geometry, not with a filter (an SVG displacement filter on the
// canvas cost half the frame rate): the context's path calls are recorded as points, and a
// sheet is filled from those points pushed about by noise pinned to the world, so an edge
// keeps its shape as the camera moves.

export const PAPER = {
  /** Shadow under every piece: blur and drop (CSS px), and its colour per theme. */
  BLUR: 1.4,
  DROP: 1.6,
  SHADOW: 'rgba(40, 32, 16, 0.3)',
  SHADOW_DARK: 'rgba(0, 0, 0, 0.6)',
  /** Torn edges (world px): point spacing, and a slow wander plus a fine tear. */
  STEP: 2.5,
  WANDER: 1.4,
  WANDER_FREQ: 0.06,
  TEAR: 0.9,
  TEAR_FREQ: 0.5,
  /** The line's strip: how much wider than the line's stroke, and how much its edges tear. */
  STRIP: 2,
  STRIP_TEAR: 0.8,
  /** Every stroke in the ink or the accent is cut this much bolder. */
  BOLD: 1.5,
  /** A raised sheet (a door you hover): its shadow drops and softens this much more at full lift. */
  RAISE_DROP: 6,
  RAISE_BLUR: 7,
} as const;

type Pt = [number, number];
type Style = 'strokeStyle' | 'fillStyle';

/** Smooth value noise in [0, 1]. */
function hash(i: number, j: number): number {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi) + (hash(xi + 1, yi) - hash(xi, yi)) * u;
  const b = hash(xi, yi + 1) + (hash(xi + 1, yi + 1) - hash(xi, yi + 1)) * u;
  return a + (b - a) * v;
}

/** Wraps the context once: path calls are recorded (for tearing), and anything stroked or
 *  filled in the ink or the accent is cut bolder and casts a paper shadow. Create it before
 *  `halation`, so halation (wrapping after) still sees the accent colour; while halation
 *  glows, its own shadow wins. */
export function paper(ctx: CanvasRenderingContext2D, dpr: () => number) {
  const tones = new Map<string, string>();
  let inks = new Set<string>();
  let bg = '#ffffff';
  let shade: string = PAPER.SHADOW;
  let ax = 0;

  // ---- the path, as points ----
  let subs: Pt[][] = [];
  let cur: Pt[] = [];
  const last = (): Pt => cur[cur.length - 1] ?? [0, 0];
  const start = (p: Pt) => { cur = [p]; subs.push(cur); };
  const to = (p: Pt) => { if (!cur.length) start(p); else cur.push(p); };
  const flatten = (n: number, at: (t: number) => Pt) => { for (let i = 1; i <= n; i++) to(at(i / n)); };
  const steps = (len: number) => Math.max(2, Math.ceil(len / PAPER.STEP));
  const rec = <K extends keyof CanvasRenderingContext2D>(name: K, fn: (...a: number[]) => void) => {
    const orig = ctx[name] as unknown as (...a: unknown[]) => void;
    (ctx as unknown as Record<string, unknown>)[name] = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      fn(...(a as number[]));
      return orig.apply(this, a);
    };
  };
  rec('beginPath', () => { subs = []; cur = []; });
  rec('moveTo', (x, y) => start([x, y]));
  rec('lineTo', (x, y) => {
    const [x0, y0] = last();
    if (!cur.length) return start([x, y]);
    flatten(steps(Math.hypot(x - x0, y - y0)), (t) => [x0 + (x - x0) * t, y0 + (y - y0) * t]);
  });
  rec('quadraticCurveTo', (cx, cy, x, y) => {
    const [x0, y0] = last();
    flatten(steps(Math.hypot(cx - x0, cy - y0) + Math.hypot(x - cx, y - cy)), (t) => {
      const u = 1 - t;
      return [u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y];
    });
  });
  rec('bezierCurveTo', (c1x, c1y, c2x, c2y, x, y) => {
    const [x0, y0] = last();
    const len = Math.hypot(c1x - x0, c1y - y0) + Math.hypot(c2x - c1x, c2y - c1y) + Math.hypot(x - c2x, y - c2y);
    flatten(steps(len), (t) => {
      const u = 1 - t;
      return [
        u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x,
        u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y,
      ];
    });
  });
  const oval = (x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw = false) => {
    let sweep = a1 - a0;
    if (!ccw && sweep < 0) sweep = (sweep % (2 * Math.PI)) + 2 * Math.PI;
    if (ccw && sweep > 0) sweep = (sweep % (2 * Math.PI)) - 2 * Math.PI;
    if (Math.abs(a1 - a0) >= 2 * Math.PI) sweep = ccw ? -2 * Math.PI : 2 * Math.PI;
    const n = steps(Math.abs(sweep) * Math.max(rx, ry));
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const at = (t: number): Pt => {
      const a = a0 + sweep * t;
      const px = Math.cos(a) * rx;
      const py = Math.sin(a) * ry;
      return [x + px * c - py * s, y + px * s + py * c];
    };
    to(at(0));
    flatten(n, at);
  };
  rec('arc', (x, y, r, a0, a1, ccw) => oval(x, y, r, r, 0, a0, a1, !!ccw));
  rec('ellipse', (x, y, rx, ry, rot, a0, a1, ccw) => oval(x, y, rx, ry, rot, a0, a1, !!ccw));
  rec('rect', (x, y, w, h) => {
    start([x, y]);
    flatten(steps(w), (t) => [x + w * t, y]);
    flatten(steps(h), (t) => [x + w, y + h * t]);
    flatten(steps(w), (t) => [x + w - w * t, y + h]);
    flatten(steps(h), (t) => [x, y + h - h * t]);
    start([x, y]);
  });
  rec('closePath', () => { if (cur.length) { const [x0, y0] = cur[0]; const [x1, y1] = last(); flatten(steps(Math.hypot(x0 - x1, y0 - y1)), (t) => [x1 + (x0 - x1) * t, y1 + (y0 - y1) * t]); start([x0, y0]); } });

  /** How far a point (in this layer, world-pinned by `anchor`) is pushed by the tear. */
  const tear = (x: number, y: number, k = 1): Pt => {
    const wx = x + ax;
    const w = PAPER.WANDER * k;
    const r = PAPER.TEAR * k;
    return [
      (noise(wx * PAPER.WANDER_FREQ, y * PAPER.WANDER_FREQ) - 0.5) * 2 * w + (noise(wx * PAPER.TEAR_FREQ + 31, y * PAPER.TEAR_FREQ) - 0.5) * 2 * r,
      (noise(wx * PAPER.WANDER_FREQ + 57, y * PAPER.WANDER_FREQ + 11) - 0.5) * 2 * w + (noise(wx * PAPER.TEAR_FREQ, y * PAPER.TEAR_FREQ + 73) - 0.5) * 2 * r,
    ];
  };

  // ---- colours and shadows ----
  const norm = (col: string) => {
    const s = ctx.fillStyle;
    ctx.fillStyle = col;
    const out = ctx.fillStyle as string;
    ctx.fillStyle = s;
    return out;
  };
  const rgb = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  /** `col` laid on the page at `k` strength, as one opaque paper colour. */
  const tone = (col: string, k: number) => {
    const key = `${col}${bg}${k}`;
    let out = tones.get(key);
    if (out) return out;
    const a = rgb(norm(col));
    const b = rgb(bg);
    out = `rgb(${a.map((v, i) => Math.round(b[i] + (v - b[i]) * k)).join(', ')})`;
    tones.set(key, out);
    return out;
  };
  const cast = (c: CanvasRenderingContext2D, raise = 0) => {
    const d = dpr();
    c.shadowColor = shade;
    c.shadowBlur = (PAPER.BLUR + raise * PAPER.RAISE_BLUR) * d;
    c.shadowOffsetY = (PAPER.DROP + raise * PAPER.RAISE_DROP) * d;
  };
  const lift = (c: CanvasRenderingContext2D) => {
    c.shadowColor = 'transparent';
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
  };
  const wrap = <K extends 'stroke' | 'fill' | 'strokeRect'>(name: K, style: Style) => {
    const orig = ctx[name] as (...a: unknown[]) => void;
    (ctx as unknown as Record<string, unknown>)[name] = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      const col = this[style];
      if (typeof col !== 'string' || !inks.has(col) || this.shadowBlur) return orig.apply(this, a);
      const w = this.lineWidth;
      if (name !== 'fill') this.lineWidth = w * PAPER.BOLD;
      cast(this);
      orig.apply(this, a);
      lift(this);
      this.lineWidth = w;
    };
  };
  wrap('stroke', 'strokeStyle');
  wrap('fill', 'fillStyle');
  wrap('strokeRect', 'strokeStyle');

  return {
    /** This frame's palette (it can change with the theme). */
    inks(ink: string, acc: string, paperCol: string, dark: boolean) {
      inks = new Set([norm(ink), norm(acc)]);
      bg = norm(paperCol);
      shade = dark ? PAPER.SHADOW_DARK : PAPER.SHADOW;
    },
    /** World-x of the layer about to be drawn (camX, or camX × parallax for scenery), so the
     *  tears stay put as the camera moves. */
    anchor(x: number) { ax = x; },
    /** Fills the current path as a sheet of torn paper: `col` at `k` strength on the page,
     *  with a soft shadow; `raise` (0–1) lifts it off the page, lengthening the shadow; `rough`
     *  scales the tear (small pieces need less); `alpha` fades the whole piece. */
    sheet(col: string, k: number, raise = 0, rough = 1, alpha = 1) {
      const path = new Path2D();
      for (const s of subs) {
        if (s.length < 2) continue;
        s.forEach(([x, y], i) => {
          const [dx, dy] = tear(x, y, rough);
          if (i) path.lineTo(x + dx, y + dy); else path.moveTo(x + dx, y + dy);
        });
        path.closePath();
      }
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = tone(col, k);
      cast(ctx, raise);
      ctx.fill(path);
      ctx.restore();
    },
    /** Lays the current (open) path down as a torn strip of `col`, `w` wide, in place of a
     *  stroke: each edge torn on its own. */
    strip(col: string, w: number) {
      const path = new Path2D();
      const h = (w * PAPER.STRIP) / 2;
      for (const s of subs) {
        if (s.length < 2) continue;
        const side = (sign: number) => s.map(([x, y], i): Pt => {
          const [x0, y0] = s[Math.max(0, i - 1)];
          const [x1, y1] = s[Math.min(s.length - 1, i + 1)];
          const l = Math.hypot(x1 - x0, y1 - y0) || 1;
          const nx = -(y1 - y0) / l;
          const ny = (x1 - x0) / l;
          const t = tear(x, y + sign * 50, PAPER.STRIP_TEAR)[1];
          return [x + nx * (h + t) * sign, y + ny * (h + t) * sign];
        });
        const top = side(1);
        const bot = side(-1).reverse();
        top.concat(bot).forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
        path.closePath();
      }
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.fillStyle = col;
      ctx.fill(path);
      ctx.restore();
    },
  };
}

export type Paper = ReturnType<typeof paper>;
