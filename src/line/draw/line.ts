// The line itself: distance ticks, the stroke (sampled so it can flex under the
// figure), and the end cap. Milestone 5 adds the dashed pre-design era and ripple.
import { dip, type Sim } from '../physics.ts';
import type { World } from '../world.ts';
import type { Palette } from '../colors.ts';

export const LINE_WIDTH = 2.5;

export function drawLine(ctx: CanvasRenderingContext2D, sim: Sim, world: World, C: Palette, W: number, by: number): void {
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

  const x0 = Math.max(0, -camX);
  const x1 = Math.min(W, end - camX);
  if (x1 > x0) {
    ctx.save();
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = LINE_WIDTH;
    ctx.beginPath();
    for (let sx = x0; sx <= x1; sx += 4) {
      const wy = by + dip(sim, sx + camX);
      if (sx === x0) ctx.moveTo(sx, wy); else ctx.lineTo(sx, wy);
    }
    ctx.stroke();
    ctx.restore();
  }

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
