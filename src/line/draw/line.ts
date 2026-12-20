// The line itself: distance ticks, the stroke (sampled so it can flex under the
// figure and ripple at the archway) in three eras, and the end cap.
import { dip, type Sim } from '../physics.ts';
import type { World } from '../world.ts';
import type { Palette } from '../colors.ts';

export const LINE_WIDTH = 2.5;
/** The pre-design stretch, archway → Vietnam. */
const PAST = { width: 1.5, dash: [7, 6], alpha: 0.55 } as const;

/** `strip` (cut paper) lays each solid stretch down as a torn strip of ink, in place of a stroke. */
export function drawLine(
  ctx: CanvasRenderingContext2D, sim: Sim, world: World, C: Palette, W: number, by: number,
  strip?: (col: string, w: number) => void,
): void {
  const { camX } = sim;
  const end = world.maxX + 40;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // ticks every 100 world px
  ctx.strokeStyle = C.ink;
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 1;
  for (let wx = Math.floor(camX / 100) * 100; wx < camX + W + 100; wx += 100) {
    if (wx < 0 || wx > end) continue;
    const sx = wx - camX;
    ctx.beginPath();
    ctx.moveTo(sx, by + 6 + dip(sim, wx));
    ctx.lineTo(sx, by + 10 + dip(sim, wx));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Solid and confident up to the archway; lighter and dashed before design became
  // the craft (archway → Vietnam); solid again for the closing stretch.
  const x0 = Math.max(0, -camX);
  const x1 = Math.min(W, end - camX);
  const g = world.gate - camX;
  const te = world.tlEnd - camX;
  const seg = (a: number, b: number, w: number, dash: readonly number[], alpha: number) => {
    if (b <= a) return;
    ctx.save();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = w;
    ctx.setLineDash([...dash]);
    ctx.lineDashOffset = camX;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    for (let sx = a; sx <= b; sx += 4) {
      const wy = by + dip(sim, sx + camX);
      if (sx === a) ctx.moveTo(sx, wy); else ctx.lineTo(sx, wy);
    }
    if (strip && !dash.length) strip(C.ink, w);
    else ctx.stroke();
    ctx.restore();
  };
  seg(x0, Math.min(x1, g), LINE_WIDTH, [], 1);
  seg(Math.max(x0, g), Math.min(x1, te), PAST.width, PAST.dash, PAST.alpha);
  seg(Math.max(x0, te), x1, LINE_WIDTH, [], 1);

  // end cap
  const cx = end - camX;
  if (cx > -10 && cx < W + 10) {
    ctx.save();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = LINE_WIDTH;
    ctx.beginPath();
    ctx.moveTo(cx, by - 8);
    ctx.lineTo(cx, by + 8);
    ctx.stroke();
    ctx.restore();
  }
}
