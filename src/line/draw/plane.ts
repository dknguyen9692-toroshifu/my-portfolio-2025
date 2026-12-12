// A plane drifting high above, with a dotted flight path down to the line.
import { near, type Drawer } from './kit.ts';

export const drawPlane: Drawer = ({ ctx, sim, t }, o, p) => {
  const { sx, gy } = p;
  const py = -150 + Math.sin(t * 1.1) * 4;
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.setLineDash([3, 6]);
  ctx.beginPath();
  ctx.moveTo(sx + 150, gy - 4);
  ctx.quadraticCurveTo(sx + 90, gy + py - 10, sx + 24, gy + py);
  ctx.stroke();
  ctx.restore();
  p.L([[-22, py, 22, py], [-2, py, 8, py - 16], [-2, py, 8, py + 16], [16, py, 22, py - 8]]);
  p.below(o.title, o.meta);
  p.story(-py + 16, near(sim, o, 40), o.story, o.story2);
};
