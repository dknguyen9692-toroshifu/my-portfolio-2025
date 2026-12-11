// Running and landing dust: small circles that drift, grow and fade.
import type { Sim } from '../physics.ts';
import type { Palette } from '../colors.ts';

export function drawDust(ctx: CanvasRenderingContext2D, sim: Sim, C: Palette, by: number): void {
  if (!sim.dust.length) return;
  ctx.save();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.5;
  for (const d of sim.dust) {
    const k = d.t / d.life;
    ctx.globalAlpha = (1 - k) * 0.6;
    ctx.beginPath();
    ctx.arc(d.x + d.vx * d.t - sim.camX, by - 2 - k * 6, d.r + k * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
