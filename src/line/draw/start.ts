// The opening signpost and greeting (headline sizes, the one exception to the text system).
import { near, type Drawer } from './kit.ts';

export const drawStart: Drawer = ({ ctx, C, sim }, o, p) => {
  p.L([[0, 0, 0, -44]]);
  p.R(-11, -60, 22, 16);
  p.text(o.title, 0, -144, 28, C.ink, 600);
  if (o.tagline) p.text(o.tagline, 0, -114, 15, C.ink, 400);
  ctx.globalAlpha = 0.4 + 0.6 * near(sim, o, 60);
  if (o.prompt) p.text(o.prompt, 0, -84, 14, C.mute);
  ctx.globalAlpha = 1;
};
