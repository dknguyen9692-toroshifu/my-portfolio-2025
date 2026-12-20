// Pencil sketch: The Line is drawn as if in graphite. Every stroke in the ink or the accent
// is laid down with a grainy texture and gone over a second time, faintly and a touch off;
// scenery and the foot of each door get light hatching. Text stays clean. Drawing only,
// outside the tested physics.

export const PENCIL = {
  /** Grain tile size (pattern px) and its scale: each speck is 0.5 world px. */
  TILE: 96,
  SCALE: 0.5,
  /** Share of the tile the lead skips, and how much a skipped speck keeps. */
  SKIP: 0.38,
  KEEP: 0.3,
  /** The second pass: its offset (CSS px) and strength. */
  AGAIN: [0.9, -0.6] as const,
  AGAIN_ALPHA: 0.4,
  /** Hatching: line spacing and width (world px), angle (rad). */
  HATCH_GAP: 4,
  HATCH_W: 0.7,
  HATCH_ANGLE: -Math.PI / 4,
};

type Style = 'strokeStyle' | 'fillStyle';

/** Wraps the context's stroke, fill and strokeRect once, so anything in the ink or the accent
 *  is drawn in graphite. Call `frame` once per frame after the camera transform is set, and
 *  `anchor` with the world-x of the layer about to be drawn, so the grain moves with it.
 *  Create it before `halation`, so halation (wrapping after) still sees the accent colour. */
export function pencil(ctx: CanvasRenderingContext2D, dpr: () => number) {
  const grains = new Map<string, CanvasPattern>();
  const hatches = new Map<string, CanvasPattern>();
  const faint = new Map<string, string>();
  let base = new DOMMatrix();
  let ax = 0;
  let inks = new Set<string>();

  const tile = (n: number) => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    return c;
  };
  /** A tile of `col` with grainy skips, as graphite on paper. */
  const grain = (col: string): CanvasPattern | null => {
    const had = grains.get(col);
    if (had) return had;
    const c = tile(PENCIL.TILE);
    const g = c.getContext('2d')!;
    g.fillStyle = col;
    g.fillRect(0, 0, c.width, c.height);
    const img = g.getImageData(0, 0, c.width, c.height);
    for (let i = 3; i < img.data.length; i += 4) {
      const r = Math.random();
      if (r < PENCIL.SKIP) img.data[i] = Math.round(255 * PENCIL.KEEP * (r / PENCIL.SKIP));
    }
    g.putImageData(img, 0, 0);
    const p = ctx.createPattern(c, 'repeat');
    if (p) grains.set(col, p);
    return p;
  };
  /** A hatching tile: one line of `col` per cell, drawn at 4× so it stays crisp when zoomed. */
  const hatch = (col: string): CanvasPattern | null => {
    const had = hatches.get(col);
    if (had) return had;
    const k = 4;
    const n = Math.round(PENCIL.HATCH_GAP * k);
    const c = tile(n);
    const g = c.getContext('2d')!;
    g.fillStyle = col;
    g.fillRect(0, (n - PENCIL.HATCH_W * k) / 2, n, PENCIL.HATCH_W * k);
    const p = ctx.createPattern(c, 'repeat');
    if (p) hatches.set(col, p);
    return p;
  };
  /** Pins a pattern to the layer (world space), whatever the current transform is. */
  const pin = (p: CanvasPattern, scale: number, angle = 0) => {
    const m = ctx.getTransform().inverse().multiply(base).translate(-ax, 0).rotate((angle * 180) / Math.PI).scale(scale);
    p.setTransform(m);
    return p;
  };
  const norm = (col: string) => {
    const s = ctx.fillStyle;
    ctx.fillStyle = col;
    const out = ctx.fillStyle as string;
    ctx.fillStyle = s;
    return out;
  };
  /** `col` (as the context spells it, #rrggbb) at the second pass's strength. */
  const faintOf = (col: string) => {
    let f = faint.get(col);
    if (f) return f;
    const n = parseInt(col.slice(1), 16);
    f = `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${PENCIL.AGAIN_ALPHA})`;
    faint.set(col, f);
    return f;
  };

  const wrap = <K extends 'stroke' | 'fill' | 'strokeRect'>(name: K, style: Style) => {
    const orig = ctx[name] as (...a: unknown[]) => void;
    (ctx as unknown as Record<string, unknown>)[name] = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      const col = this[style];
      if (typeof col !== 'string' || !inks.has(col)) return orig.apply(this, a);
      const p = grain(col);
      if (!p) return orig.apply(this, a);
      this[style] = pin(p, PENCIL.SCALE);
      // Gone over twice: a faint copy a touch off (a shadow without blur, so it needs no
      // second path). Not while something else (halation) is using the shadow.
      const again = name !== 'fill' && !this.shadowBlur && col.startsWith('#');
      if (again) {
        const d = dpr();
        this.shadowColor = faintOf(col);
        this.shadowOffsetX = PENCIL.AGAIN[0] * d;
        this.shadowOffsetY = PENCIL.AGAIN[1] * d;
      }
      orig.apply(this, a);
      if (again) {
        this.shadowColor = 'transparent';
        this.shadowOffsetX = 0;
        this.shadowOffsetY = 0;
      }
      this[style] = col;
    };
  };
  wrap('stroke', 'strokeStyle');
  wrap('fill', 'fillStyle');
  wrap('strokeRect', 'strokeStyle');

  return {
    /** The two inks this frame (the palette can change with the theme). */
    inks(ink: string, acc: string) { inks = new Set([norm(ink), norm(acc)]); },
    /** Call after the camera transform: the frame the grain is pinned to. */
    frame() { base = ctx.getTransform(); },
    /** World-x of the layer about to be drawn (camX, or camX × parallax for scenery). */
    anchor(x: number) { ax = x; },
    /** Light hatching in `col`, pinned like the grain. */
    hatch(col: string): CanvasPattern | string {
      const p = hatch(col);
      return p ? pin(p, 1 / 4, PENCIL.HATCH_ANGLE) : col;
    },
  };
}

export type Pencil = ReturnType<typeof pencil>;
