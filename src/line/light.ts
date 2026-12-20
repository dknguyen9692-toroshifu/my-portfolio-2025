// Late afternoon light, after Japanese street film: a low warm sun to the right of the view,
// fixed to the screen like any far-off light, and long soft shadows the figure and the doors
// throw to the left along the ground. In dark it is dusk: the sun has just set below the line,
// leaving a red-orange glow. Halation: in dark, accent strokes and text get a faint red glow,
// as light bleeds on film. Drawing only, outside the tested physics.
import { dip, type Sim } from './physics.ts';
import type { World } from './world.ts';
import type { Palette } from './colors.ts';

export const LIGHT = {
  /** The sun's place: across the view (0..1) and above the line (px); its radius and glow. */
  SUN_X: 0.8, SUN_Y: 92, R: 30, GLOW: 240,
  /** Shadow lengths (px) for the figure and a door, and how far they fall below the line. */
  FIG: 100, DOOR: 132, DROP: 9,
  /** Halation blur (CSS px) in dark. */
  HALO: 6,
} as const;

/** True when the palette's background is dark. */
export function isDark(C: Palette): boolean {
  const m = /(\d+)[, ]+(\d+)[, ]+(\d+)/.exec(C.bg);
  if (!m) return false;
  return (0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3]) / 255 < 0.4;
}

/** The sun (light) or its afterglow (dark), behind everything; clipped to above the line. */
export function drawSun(ctx: CanvasRenderingContext2D, C: Palette, W: number, by: number): void {
  const dark = isDark(C);
  const x = W * LIGHT.SUN_X;
  const y = dark ? by + LIGHT.R * 0.75 : by - LIGHT.SUN_Y;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-W, by - 4000, W * 3, 4000);
  ctx.clip();
  const g = ctx.createRadialGradient(x, y, 0, x, y, LIGHT.GLOW);
  const warm = dark ? C.acc : 'rgb(242, 166, 90)';
  g.addColorStop(0, warm);
  g.addColorStop(1, 'rgba(242, 166, 90, 0)');
  ctx.globalAlpha = dark ? 0.32 : 0.4;
  ctx.fillStyle = g;
  ctx.fillRect(x - LIGHT.GLOW, y - LIGHT.GLOW, LIGHT.GLOW * 2, LIGHT.GLOW * 2);
  ctx.globalAlpha = dark ? 0.5 : 0.75;
  ctx.fillStyle = dark ? C.acc : 'rgb(246, 201, 138)';
  ctx.beginPath();
  ctx.arc(x, y, LIGHT.R, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A shadow on the ground from x0..x1 (screen px) at ground y, len px long, thrown left. */
function shadow(ctx: CanvasRenderingContext2D, x0: number, x1: number, gy: number, len: number): void {
  ctx.beginPath();
  ctx.moveTo(x1, gy + 1);
  ctx.lineTo(x0, gy);
  ctx.lineTo(x0 - len, gy + LIGHT.DROP * 0.8);
  ctx.lineTo(x0 - len + (x1 - x0) * 0.7, gy + LIGHT.DROP * 1.25);
  ctx.closePath();
  ctx.fill();
}

/** Long shadows from the doors and the figure (shorter and fainter as it leaves the ground). */
export function drawShadows(ctx: CanvasRenderingContext2D, sim: Sim, world: World, C: Palette, W: number, by: number): void {
  const dark = isDark(C);
  ctx.save();
  ctx.fillStyle = dark ? '#000' : C.ink;
  ctx.globalAlpha = dark ? 0.3 : 0.14;
  for (const d of world.doors) {
    const x = d.x - sim.camX;
    if (x < -300 || x > W + 300) continue;
    shadow(ctx, x - 24, x + 24, by + dip(sim, d.x), LIGHT.DOOR);
  }
  const { fig } = sim;
  const k = Math.max(0, 1 - fig.y / 140);
  if (k > 0) {
    ctx.globalAlpha *= k;
    const x = fig.x - sim.camX;
    shadow(ctx, x - 6, x + 6, by + dip(sim, fig.x), LIGHT.FIG * k);
  }
  ctx.restore();
}

/** Halation, in dark only: anything stroked or filled in the accent gets a faint red glow.
 *  Wraps the context's stroke, fill and fillText once; `update` each frame with the palette. */
export function halation(ctx: CanvasRenderingContext2D, dpr: () => number) {
  let on = false;
  let acc = '';
  let accText = '';
  const glow = (style: unknown) => on && typeof style === 'string' && (style === acc || style === accText);
  const wrap = <K extends 'stroke' | 'fill' | 'fillText'>(name: K, style: 'strokeStyle' | 'fillStyle') => {
    const orig = ctx[name] as (...a: unknown[]) => void;
    (ctx as unknown as Record<string, unknown>)[name] = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      if (!glow(this[style]) || this.shadowBlur) return orig.apply(this, a);
      this.shadowColor = acc;
      this.shadowBlur = LIGHT.HALO * dpr();
      orig.apply(this, a);
      this.shadowBlur = 0;
      this.shadowColor = 'transparent';
    };
  };
  wrap('stroke', 'strokeStyle');
  wrap('fill', 'fillStyle');
  wrap('fillText', 'fillStyle');
  return {
    update(C: Palette) {
      on = isDark(C);
      // Compare as the context spells colours.
      const s = ctx.strokeStyle;
      ctx.strokeStyle = C.acc; acc = ctx.strokeStyle as string;
      ctx.strokeStyle = C.accText; accText = ctx.strokeStyle as string;
      ctx.strokeStyle = s;
    },
  };
}
