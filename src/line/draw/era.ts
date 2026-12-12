// A chapter marker: one short tick.
import type { Drawer } from './kit.ts';

export const drawEra: Drawer = (_s, o, p) => {
  p.L([[0, -14, 0, 0]]);
  p.below(o.title, o.meta);
};
