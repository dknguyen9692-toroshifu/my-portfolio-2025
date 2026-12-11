// The UW archway, ~1.15x the figure: the one place the line changes.
// Milestone 5 adds the crossing flash, ring and ripple.
import { near, type Drawer } from './kit.ts';

export const drawGate: Drawer = ({ ctx, sim }, o, p) => {
  const { sx, gy } = p;
  ctx.beginPath();
  ctx.moveTo(sx - 30, gy);
  ctx.lineTo(sx - 30, gy - 50);
  ctx.arc(sx, gy - 50, 30, Math.PI, 0);
  ctx.lineTo(sx + 30, gy);
  ctx.stroke();
  p.below(o.title, o.meta);
  p.story(80, near(sim, o, 50), o.story, o.story2);
};
