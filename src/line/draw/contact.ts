// The closing flag and message (headline sizes). The LinkedIn link is a real DOM
// link positioned by hud.ts, so it stays clickable and focusable.
import { near, type Drawer } from './kit.ts';

export const drawContact: Drawer = ({ ctx, C, sim }, o, p) => {
  p.L([[0, 0, 0, -80]]);
  ctx.strokeStyle = C.acc;
  p.L([[0, -80, 30, -70, 0, -60]]);
  ctx.strokeStyle = C.ink;
  ctx.globalAlpha = 0.35 + 0.65 * near(sim, o, 60);
  p.text(o.title, 0, -160, 30, C.ink, 600);
  if (o.meta) p.text(o.meta, 0, -128, 17, C.ink, 400);
  ctx.globalAlpha = 1;
};
