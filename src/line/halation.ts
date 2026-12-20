// Halation, after film: in dark, anything stroked or filled in the accent gets a faint red
// glow, as light bleeds on film. Drawing only, outside the tested physics.
import type { Palette } from './colors.ts';

/** Halation blur (CSS px) in dark. */
export const HALO = 6;

/** True when the palette's background is dark. */
export function isDark(C: Palette): boolean {
  const m = /(\d+)[, ]+(\d+)[, ]+(\d+)/.exec(C.bg);
  if (!m) return false;
  return (0.299 * +m[1] + 0.587 * +m[2] + 0.114 * +m[3]) / 255 < 0.4;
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
      this.shadowBlur = HALO * dpr();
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
