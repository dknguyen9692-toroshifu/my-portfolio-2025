// Where it started: an open dot at the end of the timeline.
import type { Drawer } from './kit.ts';

export const drawEnd: Drawer = ({ ctx, C }, o, p) => {
  ctx.beginPath();
  ctx.arc(p.sx, p.gy, 5, 0, Math.PI * 2);
  ctx.fillStyle = C.bg; // masks the line inside the dot; not a visible fill
  ctx.fill();
  ctx.stroke();
  p.below(o.title, o.meta);
};
