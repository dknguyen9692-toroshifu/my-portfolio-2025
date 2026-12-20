// Cut paper: The Line is laid out as torn paper on the page. Scenery and doors are opaque
// paper shapes in tones of the ink (the sun, and a lit door, in the accent) with torn edges,
// each casting a soft shadow, so nearer pieces sit over farther ones; everything stroked in
// the ink or the accent casts the same small shadow, as if cut and laid down. Text stays
// clean. Drawing only, outside the tested physics.

export const PAPER = {
  /** Shadow under every piece: blur and drop (CSS px), and its colour per theme. */
  BLUR: 1.4,
  DROP: 1.6,
  SHADOW: 'rgba(40, 32, 16, 0.28)',
  SHADOW_DARK: 'rgba(0, 0, 0, 0.6)',
  /** Torn edges: a ragged band of paper fibres along each sheet's outline, in the page's
   *  colour: its width (world px), the fibre tile size and how many fibres a tile holds. */
  TEAR_W: 3,
  TILE: 64,
  FIBRES: 260,
} as const;

type Style = 'strokeStyle' | 'fillStyle';

/** Wraps the context's stroke, fill and strokeRect once, so anything in the ink or the accent
 *  casts a paper shadow. Create it before `halation`, so halation (wrapping after) still sees
 *  the accent colour; while halation glows, its own shadow wins. */
export function paper(ctx: CanvasRenderingContext2D, dpr: () => number) {
  const fibres = new Map<string, CanvasPattern>();
  let base = new DOMMatrix();
  let ax = 0;
  const tones = new Map<string, string>();
  let inks = new Set<string>();
  let bg = '#ffffff';
  let shade: string = PAPER.SHADOW;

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
  /** A tile of page-coloured fibres: scattered specks and short strands. */
  const fibre = (col: string): CanvasPattern | null => {
    const had = fibres.get(col);
    if (had) return had;
    const c = document.createElement('canvas');
    c.width = c.height = PAPER.TILE;
    const g = c.getContext('2d')!;
    g.fillStyle = col;
    g.strokeStyle = col;
    g.lineCap = 'round';
    for (let i = 0; i < PAPER.FIBRES; i++) {
      const x = Math.random() * PAPER.TILE;
      const y = Math.random() * PAPER.TILE;
      if (Math.random() < 0.7) {
        g.beginPath();
        g.arc(x, y, 0.6 + Math.random() * 1.4, 0, Math.PI * 2);
        g.fill();
      } else {
        const a = Math.random() * Math.PI;
        const l = 2 + Math.random() * 4;
        g.lineWidth = 0.6 + Math.random() * 0.8;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        g.stroke();
      }
    }
    const p = ctx.createPattern(c, 'repeat');
    if (p) fibres.set(col, p);
    return p;
  };
  /** Pins a pattern to the layer (world space), whatever the current transform is. */
  const pin = (p: CanvasPattern) => {
    p.setTransform(ctx.getTransform().inverse().multiply(base).translate(-ax, 0).scale(0.5));
    return p;
  };
  const cast = (c: CanvasRenderingContext2D) => {
    const d = dpr();
    c.shadowColor = shade;
    c.shadowBlur = PAPER.BLUR * d;
    c.shadowOffsetY = PAPER.DROP * d;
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
      cast(this);
      orig.apply(this, a);
      lift(this);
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
    /** Call after the camera transform: the frame the fibres are pinned to. */
    frame() { base = ctx.getTransform(); },
    /** World-x of the layer about to be drawn (camX, or camX × parallax for scenery). */
    anchor(x: number) { ax = x; },
    /** Fills the current path as a piece of torn paper: `col` at `k` strength on the page,
     *  casting a soft shadow, its outline torn by a band of page-coloured fibres. */
    sheet(col: string, k: number) {
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.fillStyle = tone(col, k);
      cast(ctx);
      ctx.fill();
      lift(ctx);
      const f = fibre(bg);
      if (f) {
        ctx.strokeStyle = pin(f);
        ctx.lineWidth = PAPER.TEAR_W;
        ctx.setLineDash([]);
        ctx.stroke();
      }
      ctx.restore();
    },
  };
}

export type Paper = ReturnType<typeof paper>;
