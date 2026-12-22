// A paper plane-shape drifting high above, with a dotted flight path down to the line.
import { TONE, limb, near, type Drawer } from './kit.ts';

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
  // far wing and tail, the body, then the near wing on top
  p.cut(TONE.SOFT, [[-6, py, 5, py - 17, 11, py - 17, 6, py], [13, py, 20, py - 11, 25, py - 11, 23, py]]);
  p.cut(TONE.DEEP, [limb(-20, py, 21, py - 0.5, 8, 4.5)]);
  p.cut(TONE.MID, [[-6, py, 5, py + 17, 11, py + 17, 6, py]]);
  p.below(o.title, o.meta);
  p.story(-py + 16, near(sim, o, 40), o.story, o.story2);
};
