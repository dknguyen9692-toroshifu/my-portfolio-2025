// An office: a simple block with floor lines, not a window grid.
import { near, type Drawer } from './kit.ts';

export const drawOffice: Drawer = ({ sim }, o, p) => {
  p.R(-24, -80, 48, 80);
  p.L([[-24, -60, 24, -60], [-24, -40, 24, -40], [-24, -20, -8, -20], [8, -20, 24, -20], [-8, 0, -8, -20, 8, -20, 8, 0]]);
  p.below(o.title, o.meta);
  p.story(80, near(sim, o, 40), o.story, o.story2);
};
