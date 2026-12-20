// Risograph print: The Line is drawn as if printed in two inks, the ink and the accent.
// Every stroke and fill in either ink is laid down with a fine grain (speckles where the
// ink didn't take), scenery is filled with halftone dots, and the accent plate sits a
// touch out of register. Text stays clean. Drawing only, outside the tested physics.

export const RISO = {
  /** Grain tile size (pattern px) and its scale: each speckle is 0.5 world px. */
  TILE: 96,
  SCALE: 0.5,
  /** Share of the tile left without ink, and how much ink a speckle keeps. */
  HOLES: 0.22,
  SPECK: 0.35,
  /** Halftone: dot spacing and radius (world px), screen angle (rad). */
  DOT_GAP: 4.5,
  DOT_R: 1.15,
  DOT_ANGLE: Math.PI / 6,
  /** The accent plate's offset from the ink plate (world px). */
  MIS: [1.6, 1.1] as const,
};

type Style = 'strokeStyle' | 'fillStyle';

/** Wraps the context's stroke, fill and strokeRect once, so anything in the ink or the accent
 *  prints with grain. Call `frame` once per frame after the camera transform is set, and
 *  `anchor` with the world-x of the layer about to be drawn, so the grain moves with it. */
export function riso(ctx: CanvasRenderingContext2D) {
  const grains = new Map<string, CanvasPattern>();
  const dotTiles = new Map<string, CanvasPattern>();
  let base = new DOMMatrix();
  let ax = 0;
  let inks = new Set<string>();

  const tile = (n: number) => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    return c;
  };
  /** A tile of `col` with speckled holes. */
  const grain = (col: string): CanvasPattern | null => {
    const had = grains.get(col);
    if (had) return had;
    const c = tile(RISO.TILE);
    const g = c.getContext('2d')!;
    g.fillStyle = col;
    g.fillRect(0, 0, c.width, c.height);
    const img = g.getImageData(0, 0, c.width, c.height);
    for (let i = 3; i < img.data.length; i += 4) {
      const r = Math.random();
      if (r < RISO.HOLES) img.data[i] = Math.round(255 * RISO.SPECK * (r / RISO.HOLES));
    }
    g.putImageData(img, 0, 0);
    const p = ctx.createPattern(c, 'repeat');
    if (p) grains.set(col, p);
    return p;
  };
  /** A halftone tile: one dot of `col` per cell, at the pattern's own scale (1 px = 1 world px × 4). */
  const dots = (col: string): CanvasPattern | null => {
    const had = dotTiles.get(col);
    if (had) return had;
    const k = 4; // drawn at 4× so the dots stay round when zoomed
    const n = Math.round(RISO.DOT_GAP * k);
    const c = tile(n);
    const g = c.getContext('2d')!;
    g.fillStyle = col;
    g.beginPath();
    g.arc(n / 2, n / 2, RISO.DOT_R * k, 0, Math.PI * 2);
    g.fill();
    const p = ctx.createPattern(c, 'repeat');
    if (p) dotTiles.set(col, p);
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

  const wrap = <K extends 'stroke' | 'fill' | 'strokeRect'>(name: K, style: Style) => {
    const orig = ctx[name] as (...a: unknown[]) => void;
    (ctx as unknown as Record<string, unknown>)[name] = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      const col = this[style];
      const p = typeof col === 'string' && inks.has(col) ? grain(col) : null;
      if (!p) return orig.apply(this, a);
      this[style] = pin(p, RISO.SCALE);
      orig.apply(this, a);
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
    /** A halftone fill in `col`, pinned like the grain. */
    dots(col: string): CanvasPattern | string {
      const p = dots(col);
      return p ? pin(p, 1 / 4, RISO.DOT_ANGLE) : col;
    },
  };
}

export type Riso = ReturnType<typeof riso>;
