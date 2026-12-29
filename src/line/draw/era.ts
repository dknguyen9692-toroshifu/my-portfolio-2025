// A chapter marker: one short tick, its story over the figure's head as he passes.
import { near, type Drawer } from './kit.ts';

export const drawEra: Drawer = ({ sim }, o, p) => {
  p.L([[0, -14, 0, 0]]);
  p.below(o.title, o.meta);
  p.story(92, near(sim, o, 40), o.story, o.story2);
};
