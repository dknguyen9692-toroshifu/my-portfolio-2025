// The closing flag and message (headline sizes), with the family waiting beside it. The links (LinkedIn, the résumé) are real DOM
// links positioned by hud.ts, so they stay clickable and focusable.
import { TONE, box, near, type Drawer } from './kit.ts';
import { partner } from './home.ts';

/** The partner and baby wait this far past the flag. */
const FAMILY = 82;

export const drawContact: Drawer = (s, o, p) => {
  const { ctx, C, sim } = s;
  p.cut(1, [[0, -82, 32, -71, 0, -60]], { col: C.acc });
  p.cut(TONE.DEEP, [box(-2, -84, 4, 84)]);
  partner(s, o.x + FAMILY, p.gy);
  ctx.globalAlpha = 0.35 + 0.65 * near(sim, o, 60);
  p.text(o.title, 0, -160, 30, C.ink, 600);
  if (o.meta) p.text(o.meta, 0, -128, 17, C.ink, 400);
  ctx.globalAlpha = 1;
};
