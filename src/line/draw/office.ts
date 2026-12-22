// An office: a simple paper block with a band of windows cut out per floor, not a window grid.
import { TONE, box, near, type Drawer } from './kit.ts';

export const drawOffice: Drawer = ({ sim }, o, p) => {
  p.cut(TONE.MID, [box(-25, -80, 50, 80)]);
  p.cut(TONE.DEEP, [box(-28, -84, 56, 6)]);
  p.cut(TONE.HOLE, [box(-18, -70, 36, 8), box(-18, -53, 36, 8), box(-18, -36, 36, 8), box(-7, -18, 14, 18)]);
  p.below(o.title, o.meta);
  p.story(80, near(sim, o, 40), o.story, o.story2);
};
